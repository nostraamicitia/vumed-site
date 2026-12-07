/* Anatomie-platen gefilterd op de leerdoelen (itemlijsten uit de practicumhandleidingen op Canvas,
   en voor Bouw en Bewegen de vakbrede "Itemlijst anatomie").
   Laad dit NA anatomie_platen.js: het markeert per plaat de structuren die niet in de itemlijst
   van dat vak staan (it.buitenLeerdoel); ze worden alleen weggelaten als 'Alleen leerdoelen' in het menu aan staat. Wel gehouden: de bloedvoorziening, innervatie en lymfedrainage van genoemde
   organen en de porto-cavale/cavo-cavale anastomosen, omdat de itemlijsten die expliciet als leerstof noemen.
   Een plaat die hier niet staat, blijft heel. Een plaat die na filteren leeg is, verdwijnt.
   Bronnen (per vak):
   - Metabole systemen: PR1 Larynx en longen, PR2 Maagdarmkanaal (2024-2025)
   - Circulatie en volumeregulatie: Hart en urinewegen, Vaten en nieren
   - Homeostase: Autonome en endocriene organen
   - Bouw en Bewegen: Itemlijst anatomie + practica week 1-3 */
(function () {
  var NIET_IN_LEERDOELEN = {
    'humerus-scapula-ventraal': ['Fossa coronoidea', 'Angulus inferior scapulae', 'Fossa subscapularis'],
    'venen-romp-ventraal': ['V. subclavia', 'V. axillaris', 'V. thoracica lateralis', 'V. saphena magna', 'V. cephalica',
      'Vv. jugulares (externa, interna, anterior)'],
    'arterien-maag': [],
    'arterien-colon': [],
    'aorta-abdominalis': ['Aa. phrenicae inferiores', 'A. suprarenalis media', 'A. renalis dextra', 'Aa. lumbales',
      'Aa. iliacae communes', 'A. iliaca interna', 'A. iliaca externa', 'A. epigastrica inferior', 'A. sacralis mediana',
      'Aa. testiculares / ovaricae'],
    'bijnieren-nieren': ['Glandula suprarenalis dextra', 'A. suprarenalis media dextra', 'Aa. suprarenales superiores dextrae',
      'V. phrenica inferior sinistra', 'A. phrenica inferior sinistra', 'A. suprarenalis inferior sinistra',
      'V. suprarenalis sinistra', 'A. en v. testicularis / ovarica sinistra', 'A. en v. renalis dextra', 'Ureter dexter'],
    'venen-cava-inferior': ['Vv. phrenicae inferiores', 'V. renalis dextra', 'Vv. lumbales', 'V. iliaca communis',
      'V. sacralis mediana', 'V. iliaca externa', 'V. iliaca interna', 'Vv. ovaricae / testiculares', 'Vv. suprarenales sinistrae'],
    'buikorganen-in-situ': ['Vesica urinaria'],
    'bursa-omentalis': ['Ren dexter', 'Splen', 'Glandula suprarenalis sinistra', 'A. phrenica inferior sinistra'],
    'doorsnede-foramen-omentale': ['Splen', 'Ren sinister'],
    'colon': ['Plicae semilunares coli'],
    'lever': ['Lig. coronarium', 'Lig. coronarium (pars hepatorenalis)', 'Fissura ligamenti venosi'],
    'jejunum-ileum': ['Tela submucosa', 'Tunica mucosa', 'Tunica serosa', 'Stratum longitudinale', 'Stratum circulare'],
    'sagittaal-buik': ['Vesica urinaria', 'Prostata', 'Vesicula seminalis', 'Excavatio rectovesicalis'],
    'transversaal-T12': ['Ren dexter', 'Glandula suprarenalis sinistra', 'Lig. splenorenale', 'Splen', 'M. rectus abdominis'],
    'transversaal-L2': ['Sulcus paracolicus dexter', 'M. psoas major', 'Discus intervertebralis (L2–L3)', 'M. erector spinae',
      'M. quadratus lumborum', 'M. obliquus internus abdominis', 'Linea alba'],
    'nier-doorsnede': ['Corpus adiposum sinus renalis', 'Radii medullares'],
    'longen-in-situ': ['V. jugularis interna', 'Glandula thyroidea'],
    'longprojectie': ['Clavicula', 'Splen'],
    'longen-mediaal': ['Impressio tracheae et oesophagi', 'Sulcus aortae descendentis', 'Sulcus oesophageus',
      'Sulcus a. subclaviae', 'Impressio oesophagea', 'Impressio trachealis', 'Lig. pulmonale'],
    'mediastinum-ventraal': ['V. jugularis interna sinistra'],
    'larynx-voor-achter': ['Membrana thyrohyoidea', 'Cartilago corniculata'],
    'larynx-mediaal': ['Membrana thyrohyoidea', 'Cartilago corniculata', 'Lig. thyroepiglotticum'],
    'schildklier-ventraal': ['A. et v. subclavia', 'Membrana thyrohyoidea', 'Cartilago thyroidea (lamina)', 'M. cricothyroideus',
      'Nodi lymphoidei pretracheales', 'Costa I'],
    'bijschildklieren-lateraal': ['Oesophagus', 'M. constrictor pharyngis inferior'],
  };
  /* Hoe vaak komt de structuur voor in vragen van de oude tentamens van dat vak (vraagtekst + opties,
     zonder uitleg)? Gegenereerd met een woordmatch; alleen gebruikt waar `asked` nog niet met de hand is ingevuld.
     Let op: een orgaannaam (oesophagus, pancreas) telt ook mee in vragen die niet over anatomie gaan. */
  var IN_TENTAMENVRAGEN = {
    "arterien-maag": {
    "Aorta abdominalis": 1,
    "Truncus coeliacus": 2
    },
    "arterien-colon": {
    "A. mesenterica superior": 1,
    "A. colica media": 1,
    "A. mesenterica inferior": 1
    },
    "aorta-abdominalis": {
    "Truncus coeliacus": 2,
    "A. mesenterica inferior": 1,
    "Aorta abdominalis": 1,
    "A. mesenterica superior": 1
    },
    "bijnieren-nieren": {
    "Oesophagus": 47,
    "Truncus coeliacus": 2,
    "A. mesenterica inferior": 1,
    "A. mesenterica superior": 1,
    "Aorta abdominalis": 1,
    "V. cava inferior": 4
    },
    "venen-cava-inferior": {
    "V. cava inferior": 4,
    "Vv. hepaticae": 1
    },
    "vena-portae": {
    "V. gastrica dextra": 1,
    "V. portae hepatis": 2,
    "V. mesenterica superior": 1,
    "V. gastrica sinistra": 1
    },
    "buikorganen-in-situ": {
    "Omentum majus": 4,
    "Colon transversum": 6,
    "Taeniae coli": 1,
    "Flexura coli dextra": 1,
    "Intestinum tenue": 23,
    "Colon ascendens": 9,
    "Caecum": 5,
    "Colon sigmoideum": 14
    },
    "bursa-omentalis": {
    "Vesica biliaris": 8,
    "Caput pancreatis": 1,
    "Flexura coli sinistra": 1
    },
    "doorsnede-foramen-omentale": {
    "V. cava inferior": 4,
    "Colon transversum": 6,
    "Bursa omentalis": 2,
    "Pancreas": 31,
    "Omentum majus": 4,
    "Aorta abdominalis": 1
    },
    "galwegen": {
    "Ductus hepaticus communis": 1,
    "Ductus cysticus": 1,
    "Ductus choledochus": 2,
    "Colon transversum": 6,
    "Ductus hepaticus dexter et sinister": 1,
    "Caput pancreatis": 1
    },
    "lever": {
    "Vesica biliaris": 8,
    "Ductus choledochus": 2,
    "Area nuda": 1,
    "V. cava inferior": 4,
    "Porta hepatis": 3,
    "Lig. teres hepatis": 2,
    "Lig. falciforme": 2
    },
    "jejunum-ileum": {
    "Plicae circulares": 4,
    "Mesenterium": 5
    },
    "colon": {
    "Omentum majus": 4,
    "Colon transversum": 6,
    "Appendices omentales": 2,
    "Colon ascendens": 9,
    "Caecum": 5,
    "Rectum": 14,
    "Colon sigmoideum": 14,
    "Colon descendens": 12
    },
    "sagittaal-buik": {
    "Omentum minus": 3,
    "Bursa omentalis": 2,
    "Colon transversum": 6,
    "Intestinum tenue": 23,
    "Rectum": 14,
    "Aorta abdominalis": 1,
    "Pancreas": 31,
    "Truncus coeliacus": 2,
    "Oesophagus": 47
    },
    "transversaal-T12": {
    "Lig. falciforme": 2,
    "V. portae hepatis": 2,
    "V. cava inferior": 4,
    "Bursa omentalis": 2,
    "Aorta abdominalis": 1,
    "Omentum minus": 3
    },
    "transversaal-L2": {
    "Ileum": 14,
    "Colon ascendens": 9,
    "V. cava inferior": 4,
    "Aorta abdominalis": 1,
    "Colon descendens": 12,
    "Jejunum": 18,
    "Omentum majus": 4,
    "Appendices omentales": 2,
    "Colon transversum": 6
    },
    "nier-doorsnede": {
    "Cortex renalis": 3,
    "Medulla renalis (pyramides renales)": 3,
    "Ureter": 18,
    "Pelvis renalis": 7
    },
    "longen-in-situ": {
    "Pleura parietalis (pars costalis)": 3,
    "Fissura obliqua": 3,
    "Pleura parietalis (pars diaphragmatica)": 3,
    "A. et v. thoracica interna": 1
    },
    "longprojectie": {
    "Trachea": 18,
    "Recessus costodiaphragmaticus": 1,
    "Vesica biliaris": 8,
    "Arcus aortae": 4,
    "Apex pulmonis": 6
    },
    "longen-mediaal": {
    "Hilum pulmonis": 5,
    "Apex pulmonis": 6
    },
    "mediastinum-ventraal": {
    "Thymus": 2,
    "Truncus brachiocephalicus": 2,
    "V. cava superior": 6,
    "Pleura parietalis (pars costalis)": 3,
    "Pleura parietalis (pars diaphragmatica)": 3,
    "Pleura parietalis (pars mediastinalis)": 3,
    "Pericardium": 1,
    "N. laryngeus recurrens sinister": 1,
    "Arcus aortae": 4
    },
    "larynx-voor-achter": {
    "Epiglottis": 7,
    "Os hyoideum": 5,
    "Cartilago arytenoidea": 2,
    "Lig. vocale": 7,
    "Cartilago cricoidea": 5,
    "Trachea": 18
    },
    "larynx-mediaal": {
    "Epiglottis": 7,
    "Os hyoideum": 5,
    "Cartilago arytenoidea": 2,
    "Lig. vocale": 7,
    "Lig. cricothyroideum": 3,
    "Cartilago cricoidea": 5
    },
    "schildklier-ventraal": {
    "A. et v. thyroidea superior": 4,
    "A. carotis communis": 4,
    "A. thyroidea inferior": 4,
    "V. thyroidea inferior": 1,
    "Truncus thyrocervicalis": 3,
    "N. vagus (rechts)": 11,
    "Lobus pyramidalis": 1,
    "Lobus dexter glandulae thyroideae": 1,
    "Lobus sinister glandulae thyroideae": 1,
    "Isthmus glandulae thyroideae": 1,
    "N. vagus (links)": 11
    },
    "bijschildklieren-lateraal": {
    "A. carotis communis": 4,
    "A. thyroidea inferior": 4,
    "A. thyroidea superior": 4,
    "Glandula thyroidea (lobus dexter)": 1,
    "Glandula parathyroidea inferior": 2
    }
    };

  // Automatisch: structuren die niet in de itemlijst van het vak staan en ook niet in oude tentamenvragen voorkwamen (plaat-id: nummers)
  var BUITEN_ITEMLIJST = {"achterste-buikwand":[1,10,11,12,2,3,4,5,6,7,8,9],"aorta-abdominalis":[1,10,11,14,3,4,5,6,7,8,9],"aorta-thoracica":[12,3,5,6],"arm-arterien-2":[1,12,8],"arm-arterien":[1,11,12,13,6,7],"arm-dermatomen":[1],"arm-huidzenuwen-1":[1],"arm-huidzenuwen-2":[1],"arm-spieren-lateraal":[12,5],"arm-venen":[4,5],"arm-zenuwen-1":[8,9],"arm-zenuwen-2":[5,6],"arterien-maag":[11],"atlas-axis":[1,10,11,12,14,15,2,5,6],"atrium-dextrum":[11,8,9],"autonoom-schema-darm":[1,10,11,2,3,4,5,6,7],"azygos-systeem":[10,6],"been-arterien-2":[11,4,7,8],"been-dermatomen":[1,2,9],"been-huidzenuwen-gebieden":[1,2,3],"been-huidzenuwen-voor":[1],"been-venen-achter":[1,2,7,8],"been-venen-voor":[2,3,4,5,6,9],"bijnieren-nieren":[1,10,15,16,2,3,5,6,8,9],"bijschildklieren-lateraal":[1,5,7],"bil-diep-1":[5,6],"bil-diep-3":[10,9],"bil-dij-achter-2":[2],"bil-dij-achter-3":[5],"bil-dij-achter-diep":[10,12,7,8],"borst-pectoralis":[3],"borstwand-arterien":[1,13,3,5,8],"borstwand-binnen-1":[2,3,8],"borstwand-binnen-2":[2,4],"borstwand-ventraal":[4,5,6,9],"borstwervel":[10,11,5,7,8,9],"bovenarm-achter":[2],"bovenarm-voor-diep-2":[5],"bovenarm-voor-diep":[2],"bovenarm-voor-oppervlakkig":[10,3],"buik-achterwand-spieren":[2,3,6],"buikorganen-in-situ":[8],"buikwand-binnenzijde":[1,10,11,12,13,14,2,3,4,5,6,7,8,9],"buikwand-diep":[1,2,3,4,5,6,7,8],"buikwand-laag2":[1,10,2,3,4,5,6,7,8,9],"buikwand-oppervlakkig":[1,2,3,4,5,6,7,8,9],"buikwand-rectus":[1,10,2,3,4,5,6,7,8,9],"bursa-omentalis":[10,11,12,5],"colon":[11,14,5],"craniocervicale-banden":[1,2,3,4,6,9],"diafragma-openingen":[1,2],"dij-achter-1":[5],"dij-achter-2":[3],"dij-achter-oppervlakkig":[5],"dij-achter-zenuwen-1":[1],"dij-adductoren-2":[2,3,5],"dij-adductoren":[8],"dij-doorsneden":[8],"dij-lateraal":[3],"dij-mediaal-2":[3],"dij-voor-1":[3],"dij-voor-2":[3,6],"dij-voor-3":[4,9],"dij-voor-6":[3,7],"dij-voor-vaten":[5],"dij-voor-zenuwen":[10,2],"doorsnede-foramen-omentale":[10,9],"elleboog-banden":[1,2,3,4,7,9],"elleboog-flexie":[10,11,9],"elleboog":[1,10,5,9],"enkel-lateraal":[10,11,2,4,7,9],"enkel-mediaal":[2,3,5],"erector-spinae":[3,4,5,6,7,8],"farynx-dorsaal-choanae":[1,10,11,2,4,6,7,8,9],"farynx-dorsaal-gehemelte":[1,2,3,5,7,8],"farynx-dorsaal-open":[1,11,12,7,8],"farynx-geopend":[2,5,6,8,9],"farynx-lateraal":[2,3,4,5,6,7,8,9],"farynx-vaten-zenuwen":[11,2,3,4,5,7,9],"farynx-zenuwen":[1,11,3,5,7,8],"femur":[10,7,8],"galwegen":[6,7,8],"gehemelte-mondholte":[10,11,12,2,3,5,6,7,8,9],"gerefereerde-pijn":[10,12,3,6],"halswervelkolom-banden-dorsaal":[1,10,11,12,17,2,20,4,5,6],"hand-arterien":[3,4],"hand-botten-spieren":[2],"hand-dorsaal-1":[1],"hand-dorsaal-2":[1,7],"hand-dorsaal-pezen":[4],"hand-palmair-1":[2],"hand-palmair-2":[2],"hand-palmair-3":[1,12,3,4,5],"hand-palmair-5":[1,10,8],"hand-palmair-6":[1,2],"handbanden-palmair":[1,2,3,5,6,7,8],"handskelet":[1,10,2,6],"hart-in-situ":[1,13,5],"hartkleppen-basis":[4,5,6],"heupbanden":[1,3,4,5],"heupbeen-lateraal":[3,4,5,7],"heupbeen-mediaal":[1,10,11,12,2,3,4,6,8],"heupgewricht-geopend":[1,2,7,8],"humerus-scapula-dorsaal":[10,11,2,3,4,6],"humerus-scapula-ventraal":[11,12,9],"jejunum-ileum":[1,10,11,3,4,7,8,9],"knie-banden":[5],"knie-menisci":[12,2,5,8,9],"knie-tibiaplateau":[4,9],"kuit-1":[6],"kuit-2":[7],"kuit-3":[7,8],"kuit-diep-1":[10],"larynx-coronaal":[2,4,6],"larynx-kraakbeen":[3,4,6],"larynx-mediaal":[10,3,4,5,7,8],"larynx-schuin":[2,3,5],"larynx-spieren-lateraal":[1,10,9],"larynx-voor-achter":[10,3,4,5,7,8],"lendenwervelkolom-lateraal":[10,13,6,8],"lendenwervel":[8,9],"lever":[1,10,6],"lieskanaal":[1,10,11,12,13,14,15,2,3,4,5,6,7,8,9],"linker-hart":[3],"longen-in-situ":[11,12,5,8],"longen-mediaal-2":[10,13,14,17,19,2,20,8,9],"longen-mediaal":[10,11,13,14,17,19,2,20,5,8,9],"longen-pleura":[11,12,5,8],"longprojectie-organen":[13,14,2,9],"longprojectie":[11,13,14,3,9],"lumbale-plexus":[2,3,4,5,6,8],"mamma-lymfe":[1,10,12,7,8],"mamma":[1,5,7],"mediastinum-thymus":[11],"mediastinum-ventraal":[11],"n-intercostalis":[11,3,4,5,6,7],"neusholte-bijholten":[1,10,11,12,13,2,3,4,5,6,7,9],"nier-doorsnede":[3,4,5],"oesophagus-spierlagen":[1,2,3,4,5],"onderarm-achter-3":[7],"onderarm-achter-4":[2],"onderarm-achter-diep":[11,7],"onderarm-voor-1":[4,5,9],"onderarm-voor-2":[4,6,9],"onderarm-voor-3":[10,8],"onderarm-voor-4":[4],"onderarm-voor-5":[3],"onderarm-voor-oppervlakkig":[5,8],"onderarm-voor-vaten":[10],"onderbeen-lateraal-1":[5],"onderbeen-lateraal-2":[5,8,9],"onderbeen-voet-zenuwen":[11,12],"onderbeen-voor-1":[5,7],"onderbeen-voor-2":[3],"onderbeen-voor-3":[3,4,5],"onderbeen-voor-diep":[3,4,5,8],"onderbeen-voor-vaten":[3,4,5,6,7,8],"os-sacrum":[1,10,11,12,13,14,15,2,5,6,7,8,9],"plexus-autonoom-buik":[1,10,3,4,5,6,7,9],"plexus-lumbosacralis":[1,10,2,3,7,9],"plexus-retroperitoneaal":[1,10,11,12,13,3,4,5,6,7,8,9],"pols-palmair-1":[2,5],"pols-palmair-2":[1,5],"polsbanden-dorsaal":[10,11,2,7],"polsbanden-palmair":[1,11,2,3,5,7,8,9],"prevertebrale-spieren":[1,2,3],"radius-ulna":[11,12,6,8],"ribgewrichten":[2,3,4,5,6,7,8,9],"romp-skelet-orientatie":[1,10,11,12,2,3,4,5,7,8,9],"rug-oppervlakkig-2":[7],"ruggenmerg-dorsaal":[11,3,4,5,6,9],"rugspieren-1":[13,8,9],"rugspieren-2":[3,8],"rugspieren-3":[10,5,7,8],"rugspieren-diep":[1,11,3,4,5,6,8,9],"sagittaal-buik":[1,10,11,7,8],"scaleni-ventraal":[1],"schildklier-dorsaal":[13,14,16,2,3],"schildklier-ventraal":[11,12,13,18,21,8],"schouder-arterien":[3,7,8,9],"schouder-banden":[2,5,7],"schouder-rug-3":[6],"schouder-rug-5":[3,4,5],"schouder-voor-diep":[2,5],"schoudergewricht-lateraal":[11,5,6,8,9],"septum-links":[8],"serratus-anterior":[1,4,5,6],"speekselklieren":[1,10,11,2,3,4,5,6,7,8,9],"suboccipitaal":[1,10,2,3,4,5,6,7,8,9],"thorax-dwars-hart":[3,5],"thorax-skelet":[3,4,5,6],"thorax-zenuwen-mediastinum":[1,10,12,13,2,4,6,7,8],"thorax-zenuwen-ventraal":[1,4,5,8,9],"tibia-fibula":[10,13,14,9],"transversaal-L2":[12,15,3,4,7,8,9],"transversaal-T12":[1,10,13,6,8,9],"transversospinales":[1,2,3,4,5,6,7],"vena-portae":[1,15,9],"venen-cava-inferior":[1,10,11,12,3,4,5,6,7,8,9],"venen-romp-ventraal":[1,10,11,12,13,14,2,3,6,7,8,9],"ventriculus-dexter":[4,5,7],"vingergewrichten":[2,9],"vingers-doorsnede-1":[2,4,5,7,8,9],"vingers-doorsnede-2":[2,4,5,7,8,9],"voet-banden-plantair":[1,3,7,9],"voet-dorsaal-interossei":[1],"voet-plantair-interossei":[1,4],"voetskelet":[6,9],"voetzool-1":[1,3,5,6,9],"voetzool-2":[1,2,4,5,6,7,8,9],"voetzool-3":[3,4,5,6],"voetzool-4":[1,3,6,7],"voetzool-5":[1,4,5],"voetzool-6":[1,2,3,4],"voetzool-7":[2,4,5],"voetzool-8":[1,2,3],"voetzool-9":[10,2,3,4,9],"wervelkolom-banden":[10,5]};
  // Handmatig nagekeken (dec 2026): staan niet in de itemlijst van het vak (hooguit bij een station of in een vraag)
  var NIET_IN_ITEMLIJST_EXTRA = {
    // Metabole: het benige thoraxskelet (sternum, ribben, clavicula) hoort bij Bouw en Bewegen; larynxkraakbeen en os hyoideum blijven
    'longprojectie-organen': [3, 4],       // clavicula, costa I en ribkraakbeen
    'longprojectie': [4],                  // costa I et cartilago costalis
    'borstwand-ventraal': [7],             // manubrium sterni
    'borstwand-binnen-2': [3],             // processus xiphoideus
    'romp-skelet-orientatie': [6, 13, 14], // arcus pubis, processus xiphoideus, corpus sterni
    'septum-links': [12],                  // lig. arteriosum
    'longen-mediaal-2': [5],               // impressio tracheae et oesophagi
    'borstwand-binnen-1': [4],             // collaterale takken van de intercostale vaatzenuwstreng
    'linker-hart': [11],                   // lig. arteriosum (alleen in een verdiepende vraag)
    'thorax-dwars-hart': [12, 14]          // sternum, cavitas pleuralis: geen itemlijst Hart/Vaten (wel Metabole)
  };
  Object.keys(NIET_IN_ITEMLIJST_EXTRA).forEach(function (id) {
    BUITEN_ITEMLIJST[id] = (BUITEN_ITEMLIJST[id] || []).concat(NIET_IN_ITEMLIJST_EXTRA[id]);
  });
  // Start van het leven en Hersenen en zintuigen: tentamenstof = itemlijst van het anatomiepracticum op Canvas (2026-2027)
  // plus wat in de oude toetsen van het vak (2016-2022) in 3 of meer vragen terugkomt (o.a. oog, oor, a. umbilicalis, testis).
  // Per plaat: nummers die geen tentamenstof zijn, en per nummer in hoeveel oude toetsvragen hij voorkomt.
  var NIET_IN_TOETSEN = {"bekken-banden":[1,2,6,7,8],"bekkenbodem-vrouw-boven":[7,8,9],"perineum-vrouw-zenuwen":[9,7,10,1,2,3,6],"bekken-vrouw-boven":[13,1,2,4,9,12],"perineum-vrouw-spieren":[2,4,6,9,12,13],"perineum-man-spieren":[1,5,6,9,10],"perineum-vrouw-oppervlakkig":[2,9,13,1,11,10,14],"perineum-vrouw-schuin":[1,2,4,5,6,10,11,12],"perineum-man-penis":[6,12,4,1,8,2,3,15],"perineum-vrouw-diep":[10,8,1,2,3,6,7,9],"urethra-man":[13,6,1,2,3,4,5,7,8,9,10,11,12],"perineum-vrouw-arterien":[10,9,6,1,11,12],"bekken-man-sagittaal":[5,7,4,11,1,2,3,10,12,13],"bekken-man-organen":[5,15,12,1,2,4,6,7,8,9,13,16],"rectum-coronaal":[1,2,3,8,9,10,11,12,13],"uterus-in-situ":[6,7,8,9,10],"uterus-dorsaal":[8],"bekken-man-boven":[8,5,6,2,3,4,7,9,10,11,12,14],"rectum-venen":[4,3,1,2,5,8,9,10,11,12],"autonoom-bekken-vrouw":[1,2,3,4,5,6,8,13,16,17],"perineum-man-zenuwen":[3,2,7,8],"bekkenarterien-vrouw":[1,5,7,8,10,11],"bekken-man-vaten":[11,10,1,2,4,5,6,8,12],"testis":[3,4,5,7],"schedel-ventraal":[2,4,6,7,8,9,10],"schedel-lateraal":[4,5,7,11],"neusholte-lateraal":[13,4,1,3,5,8,9,10,11,12],"schedel-mediaal":[4,3,5,7,8,12],"mandibula":[5,1,2,3,4,6,7,8,9,10,11],"kauwspieren-temporalis":[7,3,8,6,1,2,4,5],"suprahyoidaal-lateraal-2":[7,4,5,6,12,13,8,14,9,11,10,2,1,3],"middenoor":[8,3,1,5,10],"schedelbasis-onder":[9,1,5,8,10],"schedelbasis-binnen":[12,7,1,2,3,4,5,6,8,9,10,11,13,14,15],"traanapparaat":[7,1,2,3,4,5,6,8,9,10,11,12,13],"n-glossopharyngeus-schema":[13,6,7,3,2,5,11,1,4,8,9,10,15],"mandibula-mediaal":[1,12,6,7,11,4,10,2,3,5,8,9],"suprahyoidaal-lateraal":[12,11,9,10,5,7,14,1,6,8,4,2,3,13],"kaakgewricht":[1,8,2,3,4,5,6,7],"pterygoidei-dorsaal":[2,1,3,4,5,6],"pterygoidei-lateraal":[3,2,6,7,4,1,5],"gehemelte-gebit":[1,2,3,4,5,6,7,8,9,10,11,12],"mimische-spieren-voor":[1,2,3,4,5,6],"mimische-spieren-diep":[6,5,4,7,8,2,3,1],"kauwspieren-masseter":[5,4,6,7,8,9,3,10,12,2,11],"mimische-spieren-zij":[10,1,2,3,4,5,6,7,8,9,11],"oogspieren-lateraal":[1,4,6,7,8],"oogspieren-boven":[6,1,4,8,2],"parotis-facialis":[3,2,4,5,6,7,8,9],"parotis-lateraal-2":[6,3,1,9,8,5,4],"mondbodem-onder":[1,2,3,4,5,6,7,8,9,10],"hals-oppervlakkig":[3,2,5,4,1,6],"hals-infrahyoidaal":[10,11,12,1,2,3,4,6,7,8,14,13,5],"hals-infrahyoidaal-diep":[5,3,4,6,8,10,13,11,2,14,1,7,9,12],"tongspieren-lateraal":[1,10,2,9,7,3,5,6,4,8,11],"hals-lateraal":[5,4,6,2,3,1,7],"tongspieren-mediaal":[5,2,1,3,4,6,7,8],"mondbodem-boven":[1,2,3,4,5,6,7,8,9,10],"tong-vaten-zenuwen":[7,6,3,11,12,1,2,4,5,9],"gebit-innervatie":[8,9,5,6,7,10,11,12,13,14,15,16],"autonome-ganglia-hoofd":[8,6,5,9,11,10,1,2,3,4,7],"hals-ventraal-vaten":[12,6,8,5,1,9,7,2,3,4,11],"a-carotis-externa-schema":[4,8,1,11,5,2,6,7,9,10],"a-maxillaris":[2,1,5,10,4,3,6,7,8,11],"hals-arterien-lateraal":[3,10,9,5,8,2,4,6],"hals-venen-lateraal":[7,11,1,2,3,4,5,6,9,10,12],"hoofd-huidzenuwen":[1,3,4,5,7,8,9,10,6],"orbita-zenuwen-boven":[11,9,10,12],"hals-lateraal-diep":[14,13,2,3,5,7,8,9,10],"orbita-zenuwen-lateraal":[1,5,12,2,4],"neus-zenuwen":[9,2,3,4,5,6,7,8],"fossa-pterygopalatina":[4,7,1,6,8,9,10,11,12,14,2],"a-subclavia-takken":[2,3,4,5,6,7,8,9],"hersenvliezen-coronaal":[3,1],"oogbol-horizontaal":[1,3,4,5,6,7,10,13,14,15,16],"oog-voorsegment":[1,7,5,13,2,3,8,9,10,12],"oor-overzicht":[2,4,9],"ruggenmerg-vliezen":[9,10,12],"ruggenmerg-doorsnede":[4,2,9,10,11,14],"sympathicus-schema":[4,3,6,7,9,10,12,13,14],"ruggenmerg-arterien":[1,2,8,3,4,5,6,7,9,10],"ruggenmerg-venen":[1,6,2,3,4,5,7,8,9,10]};
  var TOETS_AANTAL = {"bekken-banden":{"4":3,"5":4,"9":4,"11":1,"12":1,"13":1,"16":1},"perineum-vrouw-oppervlakkig":{"3":1,"4":2,"5":4,"6":2,"7":60},"bekkenbodem-boven":{"1":4,"2":4,"3":2,"4":3,"9":1,"10":1},"bekkenbodem-vrouw-boven":{"1":4,"2":3,"3":4,"4":2,"5":3,"6":60,"10":1},"bekken-vrouw-boven":{"3":2,"5":12,"6":9,"8":2,"10":6,"14":1},"perineum-vrouw-spieren":{"3":1,"7":4,"8":1,"11":60},"perineum-man-spieren":{"3":1,"7":4,"8":1},"perineum-vrouw-schuin":{"7":1,"8":2},"perineum-man-penis":{"9":4,"10":1,"11":2,"14":1},"uterus-in-situ":{"1":14,"2":43,"3":3,"4":12,"5":1,"11":9,"12":2,"13":3,"14":2},"bekken-man-boven":{"1":6,"13":2,"15":2},"perineum-vrouw-zenuwen":{"4":2,"8":60},"perineum-vrouw-arterien":{"3":1,"4":1,"7":1},"perineum-vrouw-diep":{"5":2},"perineum-man-zenuwen":{"5":2},"rectum-coronaal":{"4":4,"5":2,"6":1,"7":4},"autonoom-bekken-vrouw":{"7":2,"9":2,"10":33,"11":2,"12":43,"14":3},"bekken-man-organen":{"3":2,"10":4,"14":2},"uterus-dorsaal":{"1":14,"2":7,"4":9,"5":43,"6":1,"7":1},"bekkenarterien-vrouw":{"2":2,"3":19,"6":16,"9":19},"rectum-venen":{"6":1,"7":1},"bekken-man-vaten":{"3":19,"7":4},"bekken-man-sagittaal":{"6":4,"9":5,"14":2,"15":6},"testis":{"1":6,"2":4,"6":3},"schedel-lateraal":{"2":1,"9":1},"schedel-mediaal":{"10":1,"13":1},"oogspieren-lateraal":{"2":9,"3":3,"5":4},"orbita-zenuwen-boven":{"1":15,"3":9,"4":16,"5":22},"oogbol-horizontaal":{"2":9,"8":5,"9":6,"11":4,"12":9},"oogspieren-boven":{"3":3,"5":4,"7":4},"kauwspieren-masseter":{"1":3},"parotis-lateraal-2":{"2":16,"7":3},"tong-vaten-zenuwen":{"8":7},"hoofd-huidzenuwen":{"2":3},"orbita-zenuwen-lateraal":{"3":3,"8":22,"9":15,"10":16},"fossa-pterygopalatina":{"5":3,"13":3},"parotis-facialis":{"1":16},"neus-zenuwen":{"1":3,"11":1},"gebit-innervatie":{"2":13},"a-maxillaris":{"9":3,"12":3},"n-glossopharyngeus-schema":{"12":2,"14":6},"hals-lateraal-diep":{"1":7,"4":2,"11":3},"sympathicus-schema":{"1":2,"2":1,"8":1,"11":2},"a-subclavia-takken":{"1":2},"circulus-willisi":{"1":3,"2":17,"3":7,"4":16,"5":5,"6":19,"8":2,"10":2},"a-carotis-externa-schema":{"3":7},"hals-arterien-lateraal":{"1":3,"7":7},"sinus-durae-sagittaal":{"1":4,"4":2,"5":2,"7":1,"8":4,"9":1,"11":1,"12":3},"hersenvliezen-coronaal":{"2":4,"5":4,"6":3,"7":7,"9":7,"10":10},"oog-voorsegment":{"4":6,"6":4,"11":9},"oor-overzicht":{"1":7,"3":12,"5":3,"6":9,"7":4,"8":3},"middenoor":{"2":7,"4":4,"6":3,"7":12,"9":16},"ruggenmerg-vliezen":{"1":2,"2":1,"5":10,"6":7,"8":7},"ruggenmerg-doorsnede":{"3":1,"7":1,"8":2,"13":10}};
  Object.keys(NIET_IN_TOETSEN).forEach(function (id) { BUITEN_ITEMLIJST[id] = (BUITEN_ITEMLIJST[id] || []).concat(NIET_IN_TOETSEN[id]); });
  var P = window.ANATOMIE_PLATEN || [];
  P.forEach(function (p) {
    var weg = NIET_IN_LEERDOELEN[p.id];
    // niet meer weghalen: alles blijft gevraagd; buiten de itemlijst krijgt een markering (filter is een schakelaar in het menu)
    if (weg && weg.length) p.items.forEach(function (it) { if (weg.indexOf(it.lat) >= 0) it.buitenLeerdoel = true; });
    var nrs = BUITEN_ITEMLIJST[p.id] || [];
    p.items.forEach(function (it) { if (nrs.indexOf(it.no) >= 0) it.buitenLeerdoel = true; });
    var tel = IN_TENTAMENVRAGEN[p.id] || {};
    p.items.forEach(function (it) { if (it.asked == null && tel[it.lat]) it.asked = tel[it.lat]; });
    var ta = TOETS_AANTAL[p.id] || {};
    p.items.forEach(function (it) { if (it.asked == null && ta[it.no]) it.asked = ta[it.no]; });
  });
  // Wel tentamenstof ondanks dat ze niet op de itemlijst staan: komen in 3 of meer oude toetsvragen van het vak voor.
  var WEL_DOOR_TOETSEN = {"sagittaal-buik":[1],"transversaal-T12":[1],"longprojectie":[9],"longprojectie-organen":[9],"gerefereerde-pijn":[3,12],"bijschildklieren-lateraal":[5],"atlas-axis":[11],"halswervelkolom-banden-dorsaal":[6],"borstwervel":[5,11],"os-sacrum":[7],"rugspieren-1":[9],"rugspieren-3":[10],"humerus-scapula-dorsaal":[2],"elleboog-flexie":[10],"elleboog-banden":[2,4,7],"radius-ulna":[8],"handskelet":[1,10],"vingergewrichten":[9],"schouder-rug-3":[6],"schouder-rug-5":[3],"bovenarm-achter":[2],"onderarm-achter-diep":[7],"arm-zenuwen-1":[9],"arm-spieren-lateraal":[5,12],"heupgewricht-geopend":[2],"knie-menisci":[12],"enkel-lateraal":[9],"dij-mediaal-2":[3],"kuit-1":[6],"kuit-2":[7],"been-arterien-2":[11]};
  P.forEach(function (p) {
    var nrs = WEL_DOOR_TOETSEN[p.id] || [];
    p.items.forEach(function (it) { if (nrs.indexOf(it.no) >= 0) it.buitenLeerdoel = false; });
  });
  // Vakken zonder eigen platen: hergebruiken platen van andere vakken (zelfde id, eigen kopie van de items).
  // Per plaat: [id, nummers die niet op de itemlijst (Canvas 2026-2027) staan en niet in 3+ oude toetsvragen voorkomen].
  var EXTRA_VAKKEN = {"leefstijl_en_gezondheidszorg":[["humerus-scapula-ventraal",[5,7,8,9,11,12]],["rugspieren-1",[1,2,4,6,7,8,9,11,13]],["rugspieren-2",[1,2,3,6,8]],["rugspieren-3",[5,7,8,10]],["ruggenmerg-dorsaal",[2,3,4,5,6,9,11]],["thorax-skelet",[3,4,5,6]],["humerus-scapula-dorsaal",[2,3,4,6,9,10,11]],["schouder-banden",[3,4,5,7]],["schoudergewricht-lateraal",[2,4,5,6,7,8]],["elleboog",[1,2,5,7,9,10]],["elleboog-flexie",[1,2,9,10,11,12]],["radius-ulna",[6,8,11,12]],["handskelet",[2]],["polsbanden-palmair",[1,2,3,7,8,9]],["polsbanden-dorsaal",[2,11]],["vingergewrichten",[]],["schouder-rug-spieren",[]],["rug-oppervlakkig-2",[4,7]],["schouder-rug-2",[2]],["schouder-rug-3",[6]],["schouder-rug-4",[]],["schouder-voor-diep",[3,5,6]],["borst-pectoralis",[3]],["bovenarm-voor-oppervlakkig",[11]],["bovenarm-voor-diep",[2,9]],["bovenarm-voor-diep-2",[5]],["bovenarm-achter",[2]],["bovenarm-doorsneden",[]],["onderarm-pronatoren",[]],["onderarm-voor-oppervlakkig",[3,4,5,7]],["onderarm-voor-1",[5,9,10,11]],["onderarm-voor-2",[2,6,7,8,9]],["onderarm-voor-3",[3,8,9,10]],["onderarm-voor-4",[2,3,4]],["onderarm-voor-5",[2,3]],["onderarm-supinator",[6]],["onderarm-voor-vaten",[6]],["onderarm-achter-1",[2,3,8]],["onderarm-achter-2",[3]],["onderarm-achter-3",[4,7]],["onderarm-achter-4",[2,3,7,8]],["onderarm-achter-5",[3,4,5]],["hand-dorsaal-pezen",[3,4,5,6]],["onderarm-achter-diep",[5,7]],["onderarm-achter-6",[3,8]],["onderarm-achter-7",[4,5]],["onderarm-doorsneden",[]],["hand-palmair-1",[]],["hand-palmair-2",[2]],["hand-palmair-3",[1,3,5]],["hand-palmair-4",[]],["pols-palmair-1",[2,7,9]],["pols-palmair-2",[]],["hand-palmair-5",[1,8,10]],["hand-botten-spieren",[2,3,4,5]],["hand-dorsaal-1",[1]],["hand-dorsaal-2",[1,7]],["vingers-doorsnede-1",[2,4,5,7,9]],["vingers-doorsnede-2",[2,4,5,7,9]],["arm-zenuwen-1",[8]],["plexus-brachialis-schema",[]],["arm-spieren-lateraal",[1,2,4,5,8]],["arm-zenuwen-2",[5,6]],["hand-palmair-6",[]],["arm-huidzenuwen-1",[1,2,3,9]],["arm-huidzenuwen-2",[1,2,3,9]],["arm-dermatomen",[3,1]],["arm-venen",[4,5]],["schouder-arterien",[1,3,5,6,8]],["arm-arterien",[3,6,7,9,11,12,13,14,16]],["hand-arterien",[3,4]],["arm-arterien-2",[8,11,12]],["heupbeen-lateraal",[1,2,3,4,5,7,9]],["heupbanden",[1,3,4,5]],["heupgewricht-geopend",[1,2,7,8,11]],["femur",[2,7,8,10]],["tibia-fibula",[2,9,13,14]],["knie-banden",[2,5]],["knie-menisci",[5,8,9,11,12]],["knie-tibiaplateau",[1,4,9]],["voetskelet",[6,9,10]],["enkel-lateraal",[2,4,6,7,11]],["buik-achterwand-spieren",[2,3,6]],["lumbale-plexus",[2,3,4,5,6,8,10]],["dij-lateraal",[]],["dij-voor-1",[6]],["dij-voor-2",[8]],["dij-voor-3",[4,8,12]],["dij-adductoren",[4,6,8]],["dij-adductoren-2",[2,6]],["dij-voor-5",[5,6]],["dij-voor-6",[3,6]],["dij-voor-vaten",[4,5]],["dij-mediaal-1",[8]],["dij-mediaal-2",[2]],["dij-mediaal-3",[4,5]],["dij-achter-1",[6]],["dij-achter-2",[6]],["bil-dij-achter-diep",[10,12]],["bil-dij-achter-2",[2]],["bil-dij-achter-3",[]],["bil-diep-1",[5,6]],["bil-diep-3",[9,10]],["dij-achter-oppervlakkig",[7]],["dij-achter-zenuwen-1",[]],["dij-achter-zenuwen-2",[]],["dij-doorsneden",[]],["onderbeen-lateraal-1",[1]],["onderbeen-lateraal-2",[1,8,9,10]],["onderbeen-voor-1",[5,7]],["onderbeen-voor-2",[]],["onderbeen-voor-3",[3,4,5]],["kuit-1",[]],["kuit-2",[6]],["kuit-3",[4,5,6,7,8]],["kuit-4",[2,5,8]],["kuit-diep-1",[9,10]],["kuit-diep-2",[3,4,5,6]],["kuit-diep-3",[5,6,7,8]],["onderbeen-doorsnede",[]],["voetzool-1",[1,2,3,4,5,8]],["voetzool-3",[3,5]],["voetzool-7",[2,4,5]],["voet-dorsaal-interossei",[1,6,7]],["voet-plantair-interossei",[1,2,3,4]],["plexus-lumbosacralis",[1,2,3,7,9,10]],["dij-voor-zenuwen",[2]],["onderbeen-voor-vaten",[3,4,5,6,7,8]],["onderbeen-voet-zenuwen",[8,10,11,12]],["been-huidzenuwen-voor",[1]],["been-dermatomen",[1,9]],["been-huidzenuwen-gebieden",[1,2,3]],["been-venen-voor",[2,3,4,5,6,9]],["been-venen-achter",[1,2,7,8]],["been-arterien-1",[4,8]],["onderbeen-voor-diep",[1,3,4,5,8,10]],["onderbeen-voor-diep-2",[3,4,9,10]],["been-arterien-2",[3,4,7,8]]],"schade_afweer_en_herstel":[["larynx-voor-achter",[3,4,5,6,7,8,9,10,11]],["schildklier-ventraal",[4,7,11,13,14,15,16,17,18,21]],["bijschildklieren-lateraal",[1,5,7,8,10]],["larynx-kraakbeen",[3,4,5,6,7,8]],["tong-vaten-zenuwen",[1,3,4,5,6,7,9,12]],["gehemelte-mondholte",[4,5,6,7,8,9,10,12]],["farynx-vaten-zenuwen",[1,3,4,5,7]],["farynx-zenuwen",[1,5,9,10,11]],["hals-oppervlakkig",[2,3,4,5]],["hals-infrahyoidaal",[2,3,8,10,11,14]],["hals-infrahyoidaal-diep",[2,3,4,5,6,7,10,12]],["larynx-schuin",[1,2,3,5]],["larynx-coronaal",[2,8,9,10,11,12]],["hals-lateraal-diep",[3,6,7,9,10,13,14]],["hals-ventraal-vaten",[2,4]],["a-carotis-externa-schema",[1,7,8,10,11]],["hals-arterien-lateraal",[1,2,9,10]],["hals-venen-lateraal",[1,4,9,11,12]],["parotis-lateraal-2",[2,5,6,7,9]],["schildklier-dorsaal",[2,3,5,6,9,12,13,14]],["farynx-dorsaal-open",[1,2,3,5,7,12]],["borstwand-ventraal",[1,2,6,7,8,9]],["thorax-zenuwen-ventraal",[1,3,4,5,6,8,9]]],"arts_en_patient_4":[["larynx-voor-achter",[3,4,5,7,8,10,11]],["larynx-mediaal",[3,4,5,7,8,10,11]],["schildklier-ventraal",[1,4,5,6,7,11,13,14,15,16,17,18,21]],["schedel-ventraal",[2,6,8,10]],["schedel-lateraal",[7,11]],["schedel-mediaal",[7,8,12]],["neusholte-lateraal",[3,8,9,10,11]],["schedelbasis-onder",[5,8]],["kaakgewricht",[4,5,7]],["larynx-kraakbeen",[3,4,6,8]],["mimische-spieren-voor",[4]],["mimische-spieren-zij",[2,3,4,5,7]],["mimische-spieren-diep",[2,6,7]],["kauwspieren-temporalis",[2,3,4,7]],["kauwspieren-masseter",[6,8,11,12]],["pterygoidei-dorsaal",[3,4,6]],["pterygoidei-lateraal",[5]],["farynx-vaten-zenuwen",[1,3,4,5,6,7]],["farynx-zenuwen",[1,3,4,5,9,10,11,12]],["hals-oppervlakkig",[2,3,4,5]],["hals-infrahyoidaal",[10,11]],["hals-infrahyoidaal-diep",[3,4,5,6,7,12]],["hals-lateraal",[4,5,7]],["larynx-schuin",[1,2,3,5]],["larynx-coronaal",[8,9,10,11,12]],["parotis-facialis",[4,5,7,8,9]],["orbita-zenuwen-boven",[1,2,3,4,5,6,11,12]],["hals-lateraal-diep",[3,6,7,9,10,13,14,1]],["hals-ventraal-vaten",[2,4,11]],["a-carotis-externa-schema",[1,6,7,8,10]],["a-maxillaris",[3,5,7,8,9,11,12]],["hals-arterien-lateraal",[1,2,4,10]],["hals-venen-lateraal",[1,4,5,11,12]],["parotis-lateraal-2",[5,9]],["traanapparaat",[1,2,3,4,5,10,11,12,13]],["oor-overzicht",[2,8,9]],["middenoor",[5,8,10]],["neusholte-bijholten",[5,6,7,8,9,11,10]],["speekselklieren",[2,4,5,7,11]],["schildklier-dorsaal",[2,3,4,5,6,9,11,12,13,14]],["farynx-dorsaal-open",[5,7,8,10]],["borstwand-ventraal",[1,2,6,7,8,9]],["thorax-zenuwen-ventraal",[1,3,4,5,6,8,9]]],"spijsvertering_en_stofwisseling":[["arterien-maag",[11,12]],["arterien-colon",[10]],["bijnieren-nieren",[1,2,3,5,6,8,9,10,15,16]],["vena-portae",[1,9,13,15]],["buikorganen-in-situ",[8]],["bursa-omentalis",[5,10,11,12]],["doorsnede-foramen-omentale",[9,10,11]],["galwegen",[6,7,8]],["lever",[1,6,10]],["colon",[5,9,11,14]],["sagittaal-buik",[7,8,10,11]],["transversaal-T12",[6,8,9,10,13]],["transversaal-L2",[3,4,7,8,9,12,15]],["azygos-systeem",[1,3,6,8,9,10,11,12]],["diafragma-openingen",[1,2]],["gerefereerde-pijn",[1,6,8,10]]]};
  Object.keys(EXTRA_VAKKEN).forEach(function (vak) {
    EXTRA_VAKKEN[vak].forEach(function (e) {
      var src = P.filter(function (p) { return p.id === e[0]; })[0];
      if (!src) return;
      var kopie = Object.assign({}, src, { vak: vak, items: src.items.map(function (it) {
        return Object.assign({}, it, { buitenLeerdoel: e[1].indexOf(it.no) >= 0 });
      }) });
      P.push(kopie);
    });
  });
  var MET_LIJST = { bouw_en_bewegen: 1, metabole_systemen: 1, circulatie_en_volumeregulatie: 1, homeostase: 1,
    start_van_het_leven: 1, hersenen_en_zintuigen: 1,
    leefstijl_en_gezondheidszorg: 1, schade_afweer_en_herstel: 1, arts_en_patient_4: 1, spijsvertering_en_stofwisseling: 1 };   // laatste twee: itemlijst + oude toetsen
  window.ANATOMIE_ITEMLIJST = MET_LIJST;
  window.ANATOMIE_PLATEN = P.filter(function (p) { return p.items.length; });
})();
