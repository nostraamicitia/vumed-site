#!/usr/bin/env node
/* Voegt aan elke vraag in anatomie_vragen/<vak>.js de echte tentamenvorm toe (q[4]), zoals de vraag op de
   tentamenpagina staat: meerkeuze, meerdere antwoorden, keuzelijstjes, slepen of open vraag.
   Gebruik: node tools/anatomie/tentamenvragen.js   (vanuit de repo-map; draai opnieuw na het regenereren) */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), DIR = path.join(ROOT, 'anatomie_vragen');

const clean = h => h
  .replace(/<svg[\s\S]*?<\/svg>/g, '')
  .replace(/\s(on\w+)=("[^"]*"|'[^']*')/g, '')
  .replace(/<span class="q-points"[^>]*><\/span>/g, '')
  .replace(/\s+id="[^"]*"/g, '')
  .replace(/\n\s*/g, '\n').trim();

function spec(file, no) {
  const s = fs.readFileSync(path.join(ROOT, file + '.html'), 'utf8');
  const i = s.indexOf(`<div class="q-block" id="qblock-${no}"`);
  if (i < 0) return null;
  let j = s.indexOf('<div class="q-block"', i + 10); if (j < 0) j = s.length;
  const b = s.slice(i, j);
  const m = b.match(/id="check-\d+"[^>]*onclick=(["'])(\w+)\((\d+)(?:,\s*([\s\S]*?))?\)\1/);
  if (!m) return null;
  const fn = m[2], arg = m[4] ? m[4].trim() : null;
  // vraagtekst: alles na de vraagnummer-regel
  const startQ = b.indexOf('</div>', b.indexOf('class="q-num"')) + 6;
  const cut = (k) => clean(b.slice(startQ, k)).replace(/<p class="multi-hint">[\s\S]*?<\/p>/g, '');
  if (fn === 'checkMCQ' || fn === 'checkMulti') {
    const o = b.indexOf('<div class="options">');
    const opts = [...b.slice(o).matchAll(/<button class="opt-btn"[^>]*data-letter="(\w)"[^>]*>\s*<span class="opt-letter">\w<\/span><span>([\s\S]*?)<\/span>\s*<\/button>/g)].map(x => x[2].trim());
    const ans = fn === 'checkMCQ' ? [arg.replace(/['"]/g, '')] : JSON.parse(arg);
    return { t: fn === 'checkMCQ' ? 'mc' : 'multi', h: cut(o), o: opts, a: ans.map(l => 'abcdefghij'.indexOf(l)) };
  }
  if (fn === 'checkDropdown') {
    const k = b.indexOf('<div class="q-btn-row">');
    const h = cut(k).replace(/<select class="dd-select"[^>]*>/g, '<select class="dd-select">');
    return { t: 'dd', h, a: JSON.parse(arg) };
  }
  if (fn === 'checkMatchingDnD') {
    const p = b.search(/<p style="[^"]*">\s*Sleep een optie/);
    const labels = [...b.matchAll(/<div class="dnd-label" id="dnd-label-\d+-(\w+)">([\s\S]*?)<\/div>/g)].map(x => [x[1], x[2].trim()]);
    const init = b.match(new RegExp(`dndInit\\(${no},\\s*(\\[[\\s\\S]*?\\])\\);`));
    if (!init) return null;
    return { t: 'dnd', h: cut(p < 0 ? b.indexOf('<div class="dnd-pool"') : p), l: labels, o: JSON.parse(init[1]), a: JSON.parse(arg) };
  }
  if (fn === 'checkOpen') {
    const k = b.indexOf('<textarea');
    const model = (b.match(/<div class="open-modelans">([\s\S]*?)<\/div>/) || [])[1] || '';
    const crit = (b.match(/<div class="open-crit">([\s\S]*?)<\/div>/) || [])[1] || '';
    return { t: 'open', h: cut(k), m: model.trim().replace(/\n/g, '<br>'), c: crit.trim() };
  }
  return null;
}

const tally = {};
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  const head = src.slice(0, src.indexOf('window.ANAT_VRAGEN'));
  const sandbox = {}; new Function('window', src)(sandbox);
  const data = sandbox.ANAT_VRAGEN;
  data.q.forEach(q => { const sp = spec(q[1], q[2]); q[4] = sp; const t = sp ? sp.t : 'geen'; tally[t] = (tally[t] || 0) + 1; });
  fs.writeFileSync(path.join(DIR, f), head.replace(/q = \[toets, bestand, vraagnummer, html\]/, 'q = [toets, bestand, vraagnummer, html, tentamenvorm]') + 'window.ANAT_VRAGEN = ' + JSON.stringify(data) + ';\n');
}
console.log(tally);
