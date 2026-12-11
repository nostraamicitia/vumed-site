-- Gebruiksmeting (product analytics, eigen beheer — geen externe partij).
-- Client: vumed_track.js (via ui_boot.js §10) → rpc track_events → app_events.
-- Let op: exam_completions blijft leeg (medeace-runtime upsert gebruikt kolom score_pct
-- die niet bestaat), daarom telt 'Tentamen afgerond' ook exam_finish-events mee.
-- Beheer: admin.html → "Gebruik" → rpc admin_analytics.
-- Events worden na 12 maanden automatisch gewist (pg_cron, zie onderaan).

create table if not exists public.app_events (
  id          bigserial primary key,
  created_at  timestamptz not null default now(),
  client_ts   timestamptz,
  user_id     uuid references auth.users(id) on delete cascade,
  anon_id     text not null,          -- willekeurig id per apparaat (localStorage), geen naam/IP
  session_id  text,                   -- per tabblad-sessie
  name        text not null,          -- page_view, exam_start, exam_finish, exam_quit, hearts_empty, goal_set
  page        text,                   -- bv. 'dashboard', 'homeostase_2019_2020_1e_toetsmoment'
  props       jsonb not null default '{}'::jsonb
);
create index if not exists app_events_created_idx on public.app_events (created_at);
create index if not exists app_events_name_idx    on public.app_events (name, created_at);
create index if not exists app_events_user_idx    on public.app_events (user_id, created_at) where user_id is not null;
create index if not exists app_events_anon_idx    on public.app_events (anon_id, created_at);
alter table public.app_events enable row level security;   -- geen policies: alleen via de functies hieronder

create or replace function public._try_ts(p text) returns timestamptz
language plpgsql stable as $$
begin return p::timestamptz; exception when others then return null; end; $$;

-- ── Schrijven (anon + ingelogd). Max 50 events per aanroep, alles gevalideerd. ──
create or replace function public.track_events(p_events jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_anon text;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) = 0
     or jsonb_array_length(p_events) > 50 then return; end if;
  v_anon := p_events->0->>'a';
  if v_anon is null or v_anon !~ '^[a-z0-9-]{8,40}$' then return; end if;
  -- grove spam-rem: max 600 events per apparaat per uur
  if (select count(*) from app_events where anon_id = v_anon and created_at > now() - interval '1 hour') > 600 then
    return;
  end if;
  insert into app_events (client_ts, user_id, anon_id, session_id, name, page, props)
  select
    case when _try_ts(e->>'t') between now() - interval '7 days' and now() + interval '1 hour'
         then _try_ts(e->>'t') end,
    v_uid,
    v_anon,
    case when e->>'s' ~ '^[a-z0-9-]{4,40}$' then e->>'s' end,
    e->>'n',
    left(e->>'pg', 80),
    case when jsonb_typeof(e->'p') = 'object' and length((e->'p')::text) <= 600 then e->'p' else '{}'::jsonb end
  from jsonb_array_elements(p_events) e
  where e->>'n' ~ '^[a-z_]{2,40}$';
end; $$;
revoke all on function public.track_events(jsonb) from public;
grant execute on function public.track_events(jsonb) to anon, authenticated;

-- ── Lezen: één rapport voor admin.html ──
create or replace function public.admin_analytics(p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_from timestamptz; r jsonb;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  p_days := greatest(1, least(coalesce(p_days, 30), 365));
  v_from := now() - make_interval(days => p_days);

  with
  -- Activiteit van ingelogde gebruikers uit alle bronnen (ook van vóór deze meting)
  act as (
    select user_id, (created_at at time zone 'Europe/Amsterdam')::date as day from activity_events
    union
    select user_id, (updated_at at time zone 'Europe/Amsterdam')::date from exam_progress
    union
    select user_id, (created_at at time zone 'Europe/Amsterdam')::date from app_events where user_id is not null
  ),
  -- ── Funnel nieuwe accounts (serverdata, werkt ook met bestaande historie) ──
  su as (
    select u.id, (u.created_at at time zone 'Europe/Amsterdam')::date as d0
    from auth.users u where u.created_at >= v_from
  ),
  su_stats as (
    select su.id,
      (p.daily_goal is not null)                                                   as goal,
      coalesce((select sum(answered_delta) from activity_events a where a.user_id = su.id), 0) as answered,
      (exists (select 1 from exam_completions c where c.user_id = su.id)
       or exists (select 1 from app_events e where e.user_id = su.id and e.name = 'exam_finish')) as finished,
      exists (select 1 from act where act.user_id = su.id and act.day > su.d0)     as back_d1,
      exists (select 1 from act where act.user_id = su.id and act.day >= su.d0 + 7) as back_d7
    from su left join user_profiles p on p.user_id = su.id
  ),
  signup_funnel as (
    select jsonb_build_array(
      jsonb_build_object('label','Account aangemaakt',          'n', count(*)),
      jsonb_build_object('label','Dagdoel gekozen',              'n', count(*) filter (where goal)),
      jsonb_build_object('label','Eerste vraag beantwoord',      'n', count(*) filter (where answered >= 1)),
      jsonb_build_object('label','10+ vragen beantwoord',        'n', count(*) filter (where answered >= 10)),
      jsonb_build_object('label','Tentamen afgerond',            'n', count(*) filter (where finished)),
      jsonb_build_object('label','Terug op een latere dag',      'n', count(*) filter (where back_d1)),
      jsonb_build_object('label','Nog actief na 7+ dagen',       'n', count(*) filter (where back_d7))
    ) j from su_stats
  ),
  -- ── Funnel nieuwe bezoekers (events; per apparaat) ──
  first_seen as (
    select anon_id, min(created_at) as t0 from app_events group by anon_id
  ),
  nv as (
    select f.anon_id,
      exists (select 1 from app_events e where e.anon_id = f.anon_id and e.name = 'page_view' and e.page = 'login') as login,
      (select max(e.user_id::text) from app_events e where e.anon_id = f.anon_id and e.user_id is not null)::uuid as uid,
      (select count(distinct (e.created_at at time zone 'Europe/Amsterdam')::date) from app_events e where e.anon_id = f.anon_id) as days
    from first_seen f where f.t0 >= v_from
  ),
  visitor_funnel as (
    select jsonb_build_array(
      jsonb_build_object('label','Nieuwe bezoekers',             'n', count(*)),
      jsonb_build_object('label','Inlogpagina geopend',          'n', count(*) filter (where login)),
      jsonb_build_object('label','Ingelogd',                     'n', count(*) filter (where uid is not null)),
      jsonb_build_object('label','Vraag beantwoord',             'n', count(*) filter (where uid is not null
                            and exists (select 1 from activity_events a where a.user_id = nv.uid))),
      jsonb_build_object('label','Teruggekomen (2+ dagen)',      'n', count(*) filter (where days >= 2))
    ) j from nv
  ),
  -- ── Retentie: cohort per aanmeldweek, % actief in week 0..7 ──
  coh as (
    select u.id, date_trunc('week', u.created_at at time zone 'Europe/Amsterdam')::date as wk
    from auth.users u
    where u.created_at >= date_trunc('week', now() at time zone 'Europe/Amsterdam') - interval '7 weeks'
  ),
  coh_act as (
    select c.wk, c.id, ((a.day - c.wk) / 7) as w
    from coh c join act a on a.user_id = c.id and a.day >= c.wk
  ),
  retention as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'week', wk, 'size', size,
      'pct', (select jsonb_agg(
                 case when wk + k * 7 > (now() at time zone 'Europe/Amsterdam')::date then null
                      else round(100.0 * (select count(distinct id) from coh_act ca where ca.wk = s.wk and ca.w = k) / nullif(size, 0)) end
                 order by k)
              from generate_series(0, 7) k)
    ) order by wk desc), '[]'::jsonb) j
    from (select wk, count(*) as size from coh group by wk) s
  ),
  -- ── Tentamens: openen → starten → afronden / afhaken ──
  ex as (select * from app_events where created_at >= v_from and name in ('exam_start','exam_finish','exam_quit')),
  exam_totals as (
    select jsonb_build_object(
      'opened',   (select count(*) from app_events where created_at >= v_from and name = 'page_view'
                     and page ~ '(_toetsmoment|_kans|_herkansing)$|^(oefen|pak)_|^missie$'),
      'started',  count(*) filter (where name = 'exam_start'),
      'finished', count(*) filter (where name = 'exam_finish'),
      'quit',     count(*) filter (where name = 'exam_quit')
    ) j from ex
  ),
  quit_buckets as (
    select coalesce(jsonb_agg(jsonb_build_object('label', b, 'n', n) order by o), '[]'::jsonb) j from (
      select case when pct < 10 then '0–10%' when pct < 25 then '10–25%' when pct < 50 then '25–50%'
                  when pct < 75 then '50–75%' else '75–100%' end as b,
             min(pct) as o, count(*) as n
      from (select 100.0 * (props->>'answered')::int / nullif((props->>'total')::int, 0) as pct
            from ex where name = 'exam_quit' and props->>'answered' ~ '^\d+$' and props->>'total' ~ '^\d+$') q
      where pct is not null group by 1
    ) t
  ),
  quit_top as (
    select coalesce(jsonb_agg(row_to_json(t)::jsonb order by t.quits desc), '[]'::jsonb) j from (
      select page as exam,
             count(*) filter (where name = 'exam_quit')   as quits,
             count(*) filter (where name = 'exam_finish') as finishes,
             round(avg((props->>'answered')::int) filter (where name = 'exam_quit' and props->>'answered' ~ '^\d+$')) as avg_answered,
             max((props->>'total')::int) filter (where props->>'total' ~ '^\d+$') as total
      from ex where page is not null group by page
      having count(*) filter (where name = 'exam_quit') > 0
      order by 2 desc limit 12
    ) t
  ),
  -- ── Gebruik per onderdeel ──
  pv as (
    select anon_id,
      case
        when page ~ '(_toetsmoment|_kans|_herkansing)$' then 'Oude tentamens'
        when page like 'oefen\_%'   then 'Oefenen per onderwerp'
        when page like 'pak\_%'     then 'PAK'
        when page in ('missie')     then 'Missies'
        when page in ('anatomie','flashcards') then 'Anatomie'
        when page in ('index','landing','splash') then 'Landingspagina'
        when page in ('vumed','dashboard') then 'Dashboard'
        when page in ('voortgang')  then 'Voortgang'
        when page in ('trofeeenpad') then 'Trofeeënpad'
        when page in ('shop')       then 'Shop'
        when page in ('profile','gebruiker','avatar_creator') then 'Profiel & avatar'
        when page in ('instellingen') then 'Instellingen'
        when page in ('login')      then 'Inloggen'
        when page in ('helpcentrum','over','privacybeleid','voorwaarden') then 'Info-pagina''s'
        else 'Overig' end as cat
    from app_events where created_at >= v_from and name = 'page_view'
  ),
  features as (
    select coalesce(jsonb_agg(jsonb_build_object('label', cat, 'devices', devices, 'views', views) order by devices desc), '[]'::jsonb) j
    from (select cat, count(distinct anon_id) as devices, count(*) as views from pv group by cat) t
  ),
  misc as (
    select jsonb_build_object(
      'events',        (select count(*) from app_events where created_at >= v_from),
      'devices',       (select count(distinct anon_id) from app_events where created_at >= v_from),
      'users',         (select count(distinct user_id) from app_events where created_at >= v_from),
      'hearts_empty',  (select count(*) from app_events where created_at >= v_from and name = 'hearts_empty'),
      'hearts_users',  (select count(distinct coalesce(user_id::text, anon_id)) from app_events where created_at >= v_from and name = 'hearts_empty'),
      'tracking_since',(select min(created_at) from app_events)
    ) j
  )
  select jsonb_build_object(
    'days',           p_days,
    'signup_funnel',  (select j from signup_funnel),
    'visitor_funnel', (select j from visitor_funnel),
    'retention',      (select j from retention),
    'exams',          (select j from exam_totals),
    'quit_buckets',   (select j from quit_buckets),
    'quit_top',       (select j from quit_top),
    'features',       (select j from features),
    'misc',           (select j from misc)
  ) into r;
  return r;
end; $$;
revoke all on function public.admin_analytics(integer) from public, anon;
grant execute on function public.admin_analytics(integer) to authenticated;

-- ── Bewaartermijn: 12 maanden ──
select cron.schedule('app_events_cleanup', '17 3 * * *',
  $$delete from public.app_events where created_at < now() - interval '12 months'$$);
