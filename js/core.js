'use strict';

/**
 * ============================================================================
 * 1. DATABASE SPECIE ITALIANE (CODICI EBIRD UFFICIALI + TAGLIA REALE IN CM)
 * ============================================================================
 */
const SPECIES_DB = [
  { code: 'firecr1', order: 'Passeriformes',       family: 'Regulidae',        sci: 'Regulus ignicapilla',     it: 'Fiorrancino',            en: 'Common Firecrest',          lengthCm: 9,    lombardia: true },
  { code: 'goldcr1', order: 'Passeriformes',       family: 'Regulidae',        sci: 'Regulus regulus',         it: 'Regolo',                 en: 'Goldcrest',                 lengthCm: 9,    lombardia: true },
  { code: 'winwre4', order: 'Passeriformes',       family: 'Troglodytidae',    sci: 'Troglodytes troglodytes', it: 'Scricciolo',             en: 'Eurasian Wren',             lengthCm: 10,   lombardia: true },
  { code: 'comchi1', order: 'Passeriformes',       family: 'Phylloscopidae',   sci: 'Phylloscopus collybita',  it: 'Luì piccolo',            en: 'Common Chiffchaff',         lengthCm: 11,   lombardia: true },
  { code: 'blutit',  order: 'Passeriformes',       family: 'Paridae',          sci: 'Cyanistes caeruleus',     it: 'Cinciarella',            en: 'Eurasian Blue Tit',         lengthCm: 11.5, lombardia: true },
  { code: 'coatit2', order: 'Passeriformes',       family: 'Paridae',          sci: 'Periparus ater',          it: 'Cincia mora',            en: 'Coal Tit',                  lengthCm: 11.5, lombardia: true },
  { code: 'eurser1', order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Serinus serinus',         it: 'Verzellino',             en: 'European Serin',            lengthCm: 11.5, lombardia: true },
  { code: 'eurgol',  order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Carduelis carduelis',     it: 'Cardellino',             en: 'European Goldfinch',        lengthCm: 12,   lombardia: true },
  { code: 'eursis',  order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Spinus spinus',           it: 'Lucherino',              en: 'Eurasian Siskin',           lengthCm: 12,   lombardia: true },
  { code: 'shttre1', order: 'Passeriformes',       family: 'Certhiidae',       sci: 'Certhia brachydactyla',   it: 'Rampichino comune',      en: 'Short-toed Treecreeper',    lengthCm: 12.5, lombardia: true },
  { code: 'eurtre1', order: 'Passeriformes',       family: 'Certhiidae',       sci: 'Certhia familiaris',      it: 'Rampichino alpestre',    en: 'Eurasian Treecreeper',      lengthCm: 12.5, lombardia: true },
  { code: 'cretit2', order: 'Passeriformes',       family: 'Paridae',          sci: 'Lophophanes cristatus',   it: 'Cincia dal ciuffo',      en: 'European Crested Tit',      lengthCm: 11.5, lombardia: true },
  { code: 'martit2', order: 'Passeriformes',       family: 'Paridae',          sci: 'Poecile palustris',       it: 'Cincia bigia',           en: 'Marsh Tit',                 lengthCm: 11.5, lombardia: true },
  { code: 'comhom1', order: 'Passeriformes',       family: 'Hirundinidae',     sci: 'Delichon urbicum',        it: 'Balestruccio',           en: 'Western House-Martin',      lengthCm: 13.5, lombardia: true },
  { code: 'lottit1', order: 'Passeriformes',       family: 'Aegithalidae',     sci: 'Aegithalos caudatus',     it: 'Codibugnolo',            en: 'Long-tailed Tit',           lengthCm: 14,   lombardia: true },
  { code: 'eurrob1', order: 'Passeriformes',       family: 'Muscicapidae',     sci: 'Erithacus rubecula',      it: 'Pettirosso',             en: 'European Robin',            lengthCm: 14,   lombardia: true },
  { code: 'blared1', order: 'Passeriformes',       family: 'Muscicapidae',     sci: 'Phoenicurus ochruros',    it: 'Codirosso spazzacamino', en: 'Black Redstart',            lengthCm: 14.5, lombardia: true },
  { code: 'comred2', order: 'Passeriformes',       family: 'Muscicapidae',     sci: 'Phoenicurus phoenicurus', it: 'Codirosso comune',       en: 'Common Redstart',           lengthCm: 14,   lombardia: true },
  { code: 'spofly1', order: 'Passeriformes',       family: 'Muscicapidae',     sci: 'Muscicapa striata',       it: 'Pigliamosche',           en: 'Spotted Flycatcher',        lengthCm: 14.5, lombardia: true },
  { code: 'gretit1', order: 'Passeriformes',       family: 'Paridae',          sci: 'Parus major',             it: 'Cinciallegra',           en: 'Great Tit',                 lengthCm: 14,   lombardia: true },
  { code: 'eurnut2', order: 'Passeriformes',       family: 'Sittidae',         sci: 'Sitta europaea',          it: 'Picchio muratore',       en: 'Eurasian Nuthatch',         lengthCm: 14,   lombardia: true },
  { code: 'blackc1', order: 'Passeriformes',       family: 'Sylviidae',        sci: 'Sylvia atricapilla',      it: 'Capinera',               en: 'Eurasian Blackcap',         lengthCm: 14,   lombardia: true },
  { code: 'sarwar1', order: 'Passeriformes',       family: 'Sylviidae',        sci: 'Curruca melanocephala',   it: 'Occhiocotto',            en: 'Sardinian Warbler',         lengthCm: 13.5, lombardia: true },
  { code: 'eurgre1', order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Chloris chloris',         it: 'Verdone',                en: 'European Greenfinch',       lengthCm: 15,   lombardia: true },
  { code: 'comcha',  order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Fringilla coelebs',       it: 'Fringuello',             en: 'Common Chaffinch',          lengthCm: 15,   lombardia: true },
  { code: 'eurbul',  order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Pyrrhula pyrrhula',       it: 'Ciuffolotto',            en: 'Eurasian Bullfinch',        lengthCm: 16,   lombardia: true },
  { code: 'hawfin',  order: 'Passeriformes',       family: 'Fringillidae',     sci: 'Coccothraustes coccothraustes', it: 'Frosone',          en: 'Hawfinch',                  lengthCm: 18,   lombardia: true },
  { code: 'itaspa1', order: 'Passeriformes',       family: 'Passeridae',       sci: 'Passer italiae',          it: "Passera d'Italia",       en: 'Italian Sparrow',           lengthCm: 15,   lombardia: true },
  { code: 'eutspa',  order: 'Passeriformes',       family: 'Passeridae',       sci: 'Passer montanus',         it: 'Passera mattugia',       en: 'Eurasian Tree Sparrow',     lengthCm: 14,   lombardia: true },
  { code: 'comnig1', order: 'Passeriformes',       family: 'Muscicapidae',     sci: 'Luscinia megarhynchos',   it: 'Usignolo',               en: 'Common Nightingale',        lengthCm: 16.5, lombardia: true },
  { code: 'comswi',  order: 'Apodiformes',         family: 'Apodidae',         sci: 'Apus apus',               it: 'Rondone comune',         en: 'Common Swift',              lengthCm: 17,   lombardia: true },
  { code: 'comkin1', order: 'Coraciiformes',       family: 'Alcedinidae',      sci: 'Alcedo atthis',           it: 'Martin pescatore',       en: 'Common Kingfisher',         lengthCm: 16.5, lombardia: true },
  { code: 'barswa',  order: 'Passeriformes',       family: 'Hirundinidae',     sci: 'Hirundo rustica',         it: 'Rondine',                en: 'Barn Swallow',              lengthCm: 18,   lombardia: true },
  { code: 'whiwag',  order: 'Passeriformes',       family: 'Motacillidae',     sci: 'Motacilla alba',          it: 'Ballerina bianca',       en: 'White Wagtail',             lengthCm: 18,   lombardia: true },
  { code: 'grywag',  order: 'Passeriformes',       family: 'Motacillidae',     sci: 'Motacilla cinerea',       it: 'Ballerina gialla',       en: 'Grey Wagtail',              lengthCm: 18.5, lombardia: true },
  { code: 'whtdip1', order: 'Passeriformes',       family: 'Cinclidae',        sci: 'Cinclus cinclus',         it: 'Merlo acquaiolo',        en: 'White-throated Dipper',     lengthCm: 18,   lombardia: true },
  { code: 'rebshr1', order: 'Passeriformes',       family: 'Laniidae',         sci: 'Lanius collurio',         it: 'Averla piccola',         en: 'Red-backed Shrike',         lengthCm: 17,   lombardia: true },
  { code: 'eursta',  order: 'Passeriformes',       family: 'Sturnidae',        sci: 'Sturnus vulgaris',        it: 'Storno',                 en: 'European Starling',         lengthCm: 21.5, lombardia: true },
  { code: 'eugori2', order: 'Passeriformes',       family: 'Oriolidae',        sci: 'Oriolus oriolus',         it: 'Rigogolo',               en: 'Eurasian Golden Oriole',    lengthCm: 24,   lombardia: true },
  { code: 'sonthr1', order: 'Passeriformes',       family: 'Turdidae',         sci: 'Turdus philomelos',       it: 'Tordo bottaccio',        en: 'Song Thrush',               lengthCm: 23,   lombardia: true },
  { code: 'misthr1', order: 'Passeriformes',       family: 'Turdidae',         sci: 'Turdus viscivorus',       it: 'Tordela',                en: 'Mistle Thrush',             lengthCm: 27,   lombardia: true },
  { code: 'fieldf',  order: 'Passeriformes',       family: 'Turdidae',         sci: 'Turdus pilaris',          it: 'Cesena',                 en: 'Fieldfare',                 lengthCm: 25.5, lombardia: true },
  { code: 'grswoo',  order: 'Piciformes',          family: 'Picidae',          sci: 'Dendrocopos major',       it: 'Picchio rosso maggiore', en: 'Great Spotted Woodpecker',  lengthCm: 23,   lombardia: true },
  { code: 'leswoo1', order: 'Piciformes',          family: 'Picidae',          sci: 'Dryobates minor',         it: 'Picchio rosso minore',   en: 'Lesser Spotted Woodpecker', lengthCm: 15,   lombardia: true },
  { code: 'eurbla',  order: 'Passeriformes',       family: 'Turdidae',         sci: 'Turdus merula',           it: 'Merlo',                  en: 'Eurasian Blackbird',        lengthCm: 25,   lombardia: true },
  { code: 'litowl1', order: 'Strigiformes',        family: 'Strigidae',        sci: 'Athene noctua',           it: 'Civetta',                en: 'Little Owl',                lengthCm: 22,   lombardia: true },
  { code: 'eursco1', order: 'Strigiformes',        family: 'Strigidae',        sci: 'Otus scops',              it: 'Assiolo',                en: 'Eurasian Scops-Owl',        lengthCm: 20,   lombardia: true },
  { code: 'tawowl1', order: 'Strigiformes',        family: 'Strigidae',        sci: 'Strix aluco',             it: 'Allocco',                en: 'Tawny Owl',                 lengthCm: 38,   lombardia: true },
  { code: 'eubeat1', order: 'Coraciiformes',       family: 'Meropidae',        sci: 'Merops apiaster',         it: 'Gruccione',              en: 'European Bee-eater',        lengthCm: 27,   lombardia: true },
  { code: 'hoopoe',  order: 'Bucerotiformes',      family: 'Upupidae',         sci: 'Upupa epops',             it: 'Upupa',                  en: 'Eurasian Hoopoe',           lengthCm: 28,   lombardia: true },
  { code: 'eucdov',  order: 'Columbiformes',       family: 'Columbidae',       sci: 'Streptopelia decaocto',   it: 'Tortora dal collare',    en: 'Eurasian Collared-Dove',    lengthCm: 32,   lombardia: true },
  { code: 'rocpig',  order: 'Columbiformes',       family: 'Columbidae',       sci: 'Columba livia',           it: 'Piccione torraiolo',     en: 'Rock Pigeon',               lengthCm: 33,   lombardia: true },
  { code: 'eugwoo2', order: 'Piciformes',          family: 'Picidae',          sci: 'Picus viridis',           it: 'Picchio verde',          en: 'Eurasian Green Woodpecker', lengthCm: 32,   lombardia: true },
  { code: 'blawoo1', order: 'Piciformes',          family: 'Picidae',          sci: 'Dryocopus martius',       it: 'Picchio nero',           en: 'Black Woodpecker',          lengthCm: 45,   lombardia: true },
  { code: 'comcuc',  order: 'Cuculiformes',        family: 'Cuculidae',        sci: 'Cuculus canorus',         it: 'Cuculo',                 en: 'Common Cuckoo',             lengthCm: 33,   lombardia: true },
  { code: 'eurjay1', order: 'Passeriformes',       family: 'Corvidae',         sci: 'Garrulus glandarius',     it: 'Ghiandaia',              en: 'Eurasian Jay',              lengthCm: 34,   lombardia: true },
  { code: 'eurjac',  order: 'Passeriformes',       family: 'Corvidae',         sci: 'Coloeus monedula',        it: 'Taccola',                en: 'Eurasian Jackdaw',          lengthCm: 33,   lombardia: true },
  { code: 'eurkes',  order: 'Falconiformes',       family: 'Falconidae',       sci: 'Falco tinnunculus',       it: 'Gheppio',                en: 'Eurasian Kestrel',          lengthCm: 35,   lombardia: true },
  { code: 'perfal',  order: 'Falconiformes',       family: 'Falconidae',       sci: 'Falco peregrinus',        it: 'Falco pellegrino',       en: 'Peregrine Falcon',          lengthCm: 44,   lombardia: true },
  { code: 'eurspa1', order: 'Accipitriformes',     family: 'Accipitridae',     sci: 'Accipiter nisus',         it: 'Sparviere',              en: 'Eurasian Sparrowhawk',      lengthCm: 34,   lombardia: true },
  { code: 'cowpig1', order: 'Columbiformes',       family: 'Columbidae',       sci: 'Columba palumbus',        it: 'Colombaccio',            en: 'Common Wood-Pigeon',        lengthCm: 41,   lombardia: true },
  { code: 'commoo3', order: 'Gruiformes',          family: 'Rallidae',         sci: 'Gallinula chloropus',     it: 'Gallinella d\'acqua',    en: 'Eurasian Moorhen',          lengthCm: 34,   lombardia: true },
  { code: 'eurcoo',  order: 'Gruiformes',          family: 'Rallidae',         sci: 'Fulica atra',             it: 'Folaga',                 en: 'Eurasian Coot',             lengthCm: 38,   lombardia: true },
  { code: 'litgre1', order: 'Podicipediformes',    family: 'Podicipedidae',    sci: 'Tachybaptus ruficollis',  it: 'Tuffetto',               en: 'Little Grebe',              lengthCm: 27,   lombardia: true },
  { code: 'grcgre1', order: 'Podicipediformes',    family: 'Podicipedidae',    sci: 'Podiceps cristatus',      it: 'Svasso maggiore',        en: 'Great Crested Grebe',       lengthCm: 48,   lombardia: true },
  { code: 'mallar3', order: 'Anseriformes',        family: 'Anatidae',         sci: 'Anas platyrhynchos',      it: 'Germano reale',          en: 'Mallard',                   lengthCm: 58,   lombardia: true },
  { code: 'mutswa',  order: 'Anseriformes',        family: 'Anatidae',         sci: 'Cygnus olor',             it: 'Cigno reale',            en: 'Mute Swan',                 lengthCm: 150,  lombardia: true },
  { code: 'eurmag1', order: 'Passeriformes',       family: 'Corvidae',         sci: 'Pica pica',               it: 'Gazza',                  en: 'Eurasian Magpie',           lengthCm: 45,   lombardia: true },
  { code: 'hoocro1', order: 'Passeriformes',       family: 'Corvidae',         sci: 'Corvus cornix',           it: 'Cornacchia grigia',      en: 'Hooded Crow',               lengthCm: 47,   lombardia: true },
  { code: 'comrav',  order: 'Passeriformes',       family: 'Corvidae',         sci: 'Corvus corax',            it: 'Corvo imperiale',        en: 'Common Raven',              lengthCm: 64,   lombardia: true },
  { code: 'blakit1', order: 'Accipitriformes',     family: 'Accipitridae',     sci: 'Milvus migrans',          it: 'Nibbio bruno',           en: 'Black Kite',                lengthCm: 56,   lombardia: true },
  { code: 'combuz1', order: 'Accipitriformes',     family: 'Accipitridae',     sci: 'Buteo buteo',             it: 'Poiana',                 en: 'Common Buzzard',            lengthCm: 54,   lombardia: true },
  { code: 'goleag',  order: 'Accipitriformes',     family: 'Accipitridae',     sci: 'Aquila chrysaetos',       it: 'Aquila reale',           en: 'Golden Eagle',              lengthCm: 84,   lombardia: true },
  { code: 'bkhgul',  order: 'Charadriiformes',     family: 'Laridae',          sci: 'Chroicocephalus ridibundus', it: 'Gabbiano comune',     en: 'Black-headed Gull',         lengthCm: 38,   lombardia: true },
  { code: 'yelgul1', order: 'Charadriiformes',     family: 'Laridae',          sci: 'Larus michahellis',       it: 'Gabbiano reale',         en: 'Yellow-legged Gull',        lengthCm: 60,   lombardia: true },
  { code: 'grecor',  order: 'Suliformes',          family: 'Phalacrocoracidae',sci: 'Phalacrocorax carbo',     it: 'Cormorano',              en: 'Great Cormorant',           lengthCm: 90,   lombardia: true },
  { code: 'litegr',  order: 'Pelecaniformes',      family: 'Ardeidae',         sci: 'Egretta garzetta',        it: 'Garzetta',               en: 'Little Egret',              lengthCm: 60,   lombardia: true },
  { code: 'greegr',  order: 'Pelecaniformes',      family: 'Ardeidae',         sci: 'Ardea alba',              it: 'Airone bianco maggiore', en: 'Great Egret',               lengthCm: 94,   lombardia: true },
  { code: 'graher1', order: 'Pelecaniformes',      family: 'Ardeidae',         sci: 'Ardea cinerea',           it: 'Airone cenerino',        en: 'Grey Heron',                lengthCm: 95,   lombardia: true },
  { code: 'whisto1', order: 'Ciconiiformes',       family: 'Ciconiidae',       sci: 'Ciconia ciconia',         it: 'Cicogna bianca',         en: 'White Stork',               lengthCm: 102,  lombardia: true },
  { code: 'grefla3', order: 'Phoenicopteriformes', family: 'Phoenicopteridae', sci: 'Phoenicopterus roseus',   it: 'Fenicottero',            en: 'Greater Flamingo',          lengthCm: 130,  lombardia: false },
  { code: 'audgul1', order: 'Charadriiformes',     family: 'Laridae',          sci: 'Ichthyaetus audouinii',   it: 'Gabbiano corso',         en: 'Audouin\'s Gull',           lengthCm: 50,   lombardia: false },
  { code: 'elefal1', order: 'Falconiformes',       family: 'Falconidae',       sci: 'Falco eleonorae',         it: 'Falco della regina',     en: 'Eleonora\'s Falcon',        lengthCm: 40,   lombardia: false },
  { code: 'scoshe1', order: 'Procellariiformes',   family: 'Procellariidae',   sci: 'Calonectris diomedea',    it: 'Berta maggiore',         en: 'Scopoli\'s Shearwater',     lengthCm: 46,   lombardia: false }
];

/**
 * ============================================================================
 * 1B. BIRDDEX COMPLETO INTEGRATO (ITALIA 1-338 / LOMBARDIA 1-264)
 *     Formato compatto: id|it|sci|en|group|fenologia|habitat|rarity
 *     (#126 = Piccione torraiolo; ex-#316 rimosso con scalatura 317->316..339->338)
 * ============================================================================
 */
const EMBEDDED_DEX_RAW = `1|Cigno reale|Cygnus olor|Mute Swan|Anatidi|SB / Intr.|Grandi laghi, fiumi lenti|Standard
2|Oca selvatica|Anser anser|Graylag Goose|Anatidi|M, W, B loc.|Zone umide, risaie, golene|Standard
3|Oca egiziana|Alopochen aegyptiaca|Egyptian Goose|Anatidi|B (All.)|Fiumi, cave, parchi lacustri|Standard
4|Volpoca|Tadorna tadorna|Common Shelduck|Anatidi|M, W|Risaie, bacini artificiali, lanche|Standard
5|Canapiglia|Mareca strepera|Gadwall|Anatidi|M, W, B|Paludi, bacini con vegetazione|Standard
6|Fischione|Mareca penelope|Eurasian Wigeon|Anatidi|W, M|Laghi, lagune d'acqua dolce|Standard
7|Germano reale|Anas platyrhynchos|Mallard|Anatidi|SB, M, W|Specchi d'acqua ovunque|Standard
8|Codone|Anas acuta|Northern Pintail|Anatidi|M, W|Risaie, zone umide aperte|Standard
9|Marzaiola|Spatula querquedula|Garganey|Anatidi|M, B|Acque basse, paludi|Standard
10|Mestolone|Spatula clypeata|Northern Shoveler|Anatidi|M, W|Bacini poco profondi, risaie|Standard
11|Alzavola|Anas crecca|Green-winged Teal|Anatidi|M, W, B loc.|Fossi, lanche, paludi|Standard
12|Fistione turco|Netta rufina|Red-crested Pochard|Anatidi|B, W, M|Laghi ricchi di macrofite|Standard
13|Moriglione|Aythya ferina|Common Pochard|Anatidi|W, M, B loc.|Laghi profondi, cave allagate|Standard
14|Moretta tabaccata|Aythya nyroca|Ferruginous Duck|Anatidi|B, M|Zone umide ricche di canneti|Standard
15|Moretta|Aythya fuligula|Tufted Duck|Anatidi|W, M, B loc.|Laghi prealpini, grandi cave|Standard
16|Quattrocchi|Bucephala clangula|Common Goldeneye|Anatidi|W|Laghi pedemontani, fiumi|Standard
17|Pesciaiola|Mergellus albellus|Smew|Anatidi|W scarso|Cave profonde, grandi laghi|Standard
18|Smergo maggiore|Mergus merganser|Common Merganser|Anatidi|SB, W|Grandi laghi (Lario, Verbano)|Standard
19|Smergo minore|Mergus serrator|Red-breasted Merganser|Anatidi|W, M|Grandi laghi e fiumi|Standard
20|Strolaga mezzana|Gavia arctica|Arctic Loon|Strolaghe e Svassi|W, M|Grandi laghi subalpini profondi|Standard
21|Tuffetto|Tachybaptus ruficollis|Little Grebe|Strolaghe e Svassi|SB, W|Stagni, fiumi a corso lento|Standard
22|Svasso maggiore|Podiceps cristatus|Great Crested Grebe|Strolaghe e Svassi|SB, W|Laghi aperti, grandi cave|Standard
23|Svasso piccolo|Podiceps nigricollis|Eared Grebe|Strolaghe e Svassi|W, M|Laghi prealpini, invasi|Standard
24|Tarabuso|Botaurus stellaris|Eurasian Bittern|Ardeidi e Ciconiiformi|W, B loc.|Canneti fitti ed estesi|Leggendario (Top 5)
25|Tarabusino|Ixobrychus minutus|Little Bittern|Ardeidi e Ciconiiformi|B, M|Canneti, canali con tife|Standard
26|Nitticora|Nycticorax nycticorax|Black-crowned Night Heron|Ardeidi e Ciconiiformi|B, M, W loc.|Garzaie di pianura, fiumi|Standard
27|Sgarza ciuffetto|Ardeola ralloides|Squacco Heron|Ardeidi e Ciconiiformi|B, M|Risaie, garzaie fluviali|Standard
28|Airone guardabuoi|Bubulcus ibis|Western Cattle-Egret|Ardeidi e Ciconiiformi|SB, W|Campi arati, pascoli, zone umide|Standard
29|Garzetta|Egretta garzetta|Little Egret|Ardeidi e Ciconiiformi|B, W, M|Risaie, canali irrigui, greti|Standard
30|Airone bianco maggiore|Ardea alba|Great Egret|Ardeidi e Ciconiiformi|W, M, B loc.|Risaie, fiumi, paludi aperte|Standard
31|Airone cenerino|Ardea cinerea|Gray Heron|Ardeidi e Ciconiiformi|SB, W|Acque dolci di pianura e collina|Standard
32|Airone rosso|Ardea purpurea|Purple Heron|Ardeidi e Ciconiiformi|B, M|Canneti palustri, risaie|Standard
33|Cicogna bianca|Ciconia ciconia|White Stork|Ardeidi e Ciconiiformi|B, M|Piane alluvionali, prati umidi|Standard
34|Cicogna nera|Ciconia nigra|Black Stork|Ardeidi e Ciconiiformi|M|Valli fluviali boscate, colline|Standard
35|Ibis sacro|Threskiornis aethiopicus|African Sacred Ibis|Ardeidi e Ciconiiformi|SBN (All.)|Campagne irrigue, risaie|Standard
36|Mignattaio|Plegadis falcinellus|Glossy Ibis|Ardeidi e Ciconiiformi|M, B loc.|Risaie, lanche melmose|Standard
37|Spatola|Platalea leucorodia|Eurasian Spoonbill|Ardeidi e Ciconiiformi|M|Bacini bassi, risaie|Standard
38|Cormorano|Phalacrocorax carbo|Great Cormorant|Pelecaniformi|W, B loc.|Laghi, grandi fiumi, cave|Standard
39|Marangone minore|Microcarbo pygmaeus|Pygmy Cormorant|Pelecaniformi|W, M, B loc.|Fiumi di pianura, canali|Standard
40|Gru comune|Grus grus|Common Crane|Gruidi e Rallidi|M, W loc.|Risaie, piane coltivate aperte|Standard
41|Porciglione|Rallus aquaticus|Water Rail|Gruidi e Rallidi|SB, W|Canneti densi, fossi acquitrinosi|Standard
42|Voltolino|Porzana porzana|Spotted Crake|Gruidi e Rallidi|M, B loc.|Prati umidi allagati, bordi canneti|Standard
43|Schiribilla|Zapornia parva|Little Crake|Gruidi e Rallidi|M, B loc.|Canneti e cariceti|Standard
44|Gallinella d'acqua|Gallinula chloropus|Eurasian Moorhen|Gruidi e Rallidi|SB, W|Fossi, stagni, lanche|Standard
45|Folaga|Fulica atra|Eurasian Coot|Gruidi e Rallidi|SB, W|Acque aperte lacustri e palustri|Standard
46|Cavaliere d'Italia|Himantopus himantopus|Black-winged Stilt|Limicoli|B, M|Risaie, bacini bassi|Standard
47|Avocetta|Recurvirostra avosetta|Pied Avocet|Limicoli|M|Fanghiglie, bacini di decantazione|Standard
48|Occhione|Burhinus oedicnemus|Eurasian Thick-knee|Limicoli|B, M|Greti ghiaiosi dei fiumi (Ticino, Po)|Standard
49|Pavoncella|Vanellus vanellus|Northern Lapwing|Limicoli|SB, W, M|Campi aperti, prati umidi|Standard
50|Piviere dorato|Pluvialis apricaria|European Golden-Plover|Limicoli|W, M|Grandi coltivi invernali aperti|Standard
51|Pivieressa|Pluvialis squatarola|Black-bellied Plover|Limicoli|M|Risaie, banchi di fango|Standard
52|Corriere piccolo|Charadrius dubius|Little Ringed Plover|Limicoli|B, M|Greti ghiaiosi, cave, cantieri|Standard
53|Corriere grosso|Charadrius hiaticula|Common Ringed Plover|Limicoli|M|Risaie, zone fangose aperte|Standard
54|Piviere tortolino|Charadrius morinellus|Eurasian Dotterel|Limicoli|M|Altipiani e creste alpine sassose|Standard
55|Beccaccia di mare|Haematopus ostralegus|Eurasian Oystercatcher|Limicoli|M|Fiumi di pianura, invasi|Standard
56|Beccaccino|Gallinago gallinago|Common Snipe|Limicoli|W, M|Prati allagati, marcite, risaie|Standard
57|Frullino|Lymnocryptes minimus|Jack Snipe|Limicoli|W, M|Vegetazione bassa acquitrinosa|Standard
58|Beccaccia|Scolopax rusticola|Eurasian Woodcock|Limicoli|M, W, B mont.|Boschi umidi collinari e montani|Standard
59|Pittima reale|Limosa limosa|Black-tailed Godwit|Limicoli|M|Risaie, piane di fango|Standard
60|Chiurlo maggiore|Numenius arquata|Eurasian Curlew|Limicoli|M, W|Campi aperti, lanche golenali|Standard
61|Chiurlo piccolo|Numenius phaeopus|Eurasian Whimbrel|Limicoli|M|Risaie, coltivi aperti|Standard
62|Totano moro|Tringa erythropus|Spotted Redshank|Limicoli|M|Fanghiglie, risaie allagate|Standard
63|Pettegola|Tringa totanus|Common Redshank|Limicoli|M, B loc.|Risaie allagate, specchi bassi|Standard
64|Albastrello|Tringa stagnatilis|Marsh Sandpiper|Limicoli|M|Risaie e zone umide basse|Standard
65|Pantana|Tringa nebularia|Common Greenshank|Limicoli|M|Greti, risaie, rive di cave|Standard
66|Piro-piro culbianco|Tringa ochropus|Green Sandpiper|Limicoli|M, W|Fossi stretti, canali boscati|Standard
67|Piro-piro boschereccio|Tringa glareola|Wood Sandpiper|Limicoli|M|Risaie della bassa, prati umidi|Standard
68|Piro-piro piccolo|Actitis hypoleucos|Common Sandpiper|Limicoli|B, M, W loc.|Greti fluviali ghiaiosi, rive|Standard
69|Voltapietre|Arenaria interpres|Ruddy Turnstone|Limicoli|M|Rive ciottolose di laghi e fiumi|Standard
70|Piovanello pancianera|Calidris alpina|Dunlin|Limicoli|M, W|Fango basso, risaie|Standard
71|Piovanello tridattilo|Calidris alba|Sanderling|Limicoli|M|Banchi di fango, greti sabbiosi|Standard
72|Gambecchio comune|Calidris minuta|Little Stint|Limicoli|M|Fanghiglie aperte|Standard
73|Gambecchio nano|Calidris temminckii|Temminck's Stint|Limicoli|M|Bordi di stagni, risaie|Standard
74|Piovanello comune|Calidris ferruginea|Curlew Sandpiper|Limicoli|M|Risaie, bacini di decantazione|Standard
75|Combattente|Calidris pugnax|Ruff|Limicoli|M|Risaie della pianura irrigua|Standard
76|Gabbiano comune|Chroicocephalus ridibundus|Black-headed Gull|Laridi e Sternidi|W, M, B|Città, campi arati, laghi|Standard
77|Gabbianello|Hydrocoloeus minutus|Little Gull|Laridi e Sternidi|M, W|Grandi laghi, bacini aperti|Standard
78|Gabbiano corallino|Ichthyaetus melanocephalus|Mediterranean Gull|Laridi e Sternidi|M, W, B loc.|Campi aperti, fiumi|Standard
79|Gavina|Larus canus|Common Gull|Laridi e Sternidi|W|Grandi specchi d'acqua, laghi|Standard
80|Gabbiano reale|Larus michahellis|Yellow-legged Gull|Laridi e Sternidi|SB, W|Laghi, tetti urbani, fiumi|Standard
81|Gabbiano pontico|Larus cachinnans|Caspian Gull|Laridi e Sternidi|W, M|Laghi, discariche, grandi fiumi|Standard
82|Zafferano|Larus fuscus|Lesser Black-backed Gull|Laridi e Sternidi|M, W|Grandi laghi e corsi d'acqua|Standard
83|Sterna comune|Sterna hirundo|Common Tern|Laridi e Sternidi|B, M|Isolotti ghiaiosi su fiumi e laghi|Standard
84|Fraticello|Sternula albifrons|Little Tern|Laridi e Sternidi|B, M|Greti fluviali ampi (fiume Po)|Standard
85|Mignattino piombato|Chlidonias hybrida|Whiskered Tern|Laridi e Sternidi|B, M|Paludi con ninfee e idrofite|Standard
86|Mignattino comune|Chlidonias niger|Black Tern|Laridi e Sternidi|M|Laghi, risaie aperte|Standard
87|Mignattino alibianche|Chlidonias leucopterus|White-winged Tern|Laridi e Sternidi|M|Piane alluvionali, risaie|Standard
88|Falco pecchiaiolo|Pernis apivorus|European Honey-buzzard|Rapaci diurni|B, M|Boschi collinari e montani|Standard
89|Gipeto|Gypaetus barbatus|Bearded Vulture|Rapaci diurni|SB|Pareti rocciose alpine (Stelvio/Orobie)|Leggendario (Top 5)
90|Grifone|Gyps fulvus|Eurasian Griffon|Rapaci diurni|Estivante / M|Pascoli e rilievi alpini|Standard
91|Biancone|Circaetus gallicus|Short-toed Snake-Eagle|Rapaci diurni|B, M|Zone aperte collinari e prealpine|Standard
92|Aquila reale|Aquila chrysaetos|Golden Eagle|Rapaci diurni|SB|Pareti rocciose montane|Standard
93|Aquila minore|Hieraaetus pennatus|Booted Eagle|Rapaci diurni|M|Versanti boscosi, aree aperte|Standard
94|Falco di palude|Circus aeruginosus|Western Marsh Harrier|Rapaci diurni|B, W, M|Canneti ampi, zone risicole|Standard
95|Albanella reale|Circus cyaneus|Hen Harrier|Rapaci diurni|W, M|Campagne aperte invernali|Standard
96|Albanella pallida|Circus macrourus|Pallid Harrier|Rapaci diurni|M|Campagne cerealicole aperte|Standard
97|Albanella minore|Circus pygargus|Montagu's Harrier|Rapaci diurni|M, B loc.|Coltivi cerealicoli, brughiere|Standard
98|Astore|Accipiter gentilis|Eurasian Goshawk|Rapaci diurni|SB|Foreste montane e boschi planiziali|Standard
99|Sparviere|Accipiter nisus|Eurasian Sparrowhawk|Rapaci diurni|SB, W, M|Boschi, parchi urbani densi|Standard
100|Nibbio bruno|Milvus migrans|Black Kite|Rapaci diurni|B, M|Laghi, fiumi, boschi ripariali|Standard
101|Nibbio reale|Milvus milvus|Red Kite|Rapaci diurni|M, W scarso|Vallate aperte, colline|Standard
102|Poiana|Buteo buteo|Common Buzzard|Rapaci diurni|SB, W, M|Campagne alberate, boschi ovunque|Standard
103|Falco pescatore|Pandion haliaetus|Osprey|Rapaci diurni|M|Grandi fiumi e laghi|Pseudo-Leggendario (Top 10)
104|Gheppio|Falco tinnunculus|Eurasian Kestrel|Rapaci diurni|SB, W, M|Campi aperti, margini urbani|Standard
105|Falco cuculo|Falco vespertinus|Red-footed Falcon|Rapaci diurni|M|Campagne con linee elettriche|Standard
106|Smeriglio|Falco columbarius|Merlin|Rapaci diurni|W, M|Campagne aperte della bassa|Standard
107|Lodolaio|Falco subbuteo|Eurasian Hobby|Rapaci diurni|B, M|Boschetti perifluviali, campagne|Standard
108|Falco pellegrino|Falco peregrinus|Peregrine Falcon|Rapaci diurni|SB, W|Falesie montane, torri urbane|Standard
109|Barbagianni|Tyto alba|Western Barn Owl|Rapaci notturni|SB|Cascine, fienili, campanili|Standard
110|Assiolo|Otus scops|Eurasian Scops-Owl|Rapaci notturni|B, M|Parchi urbani, alberature, colline|Standard
111|Civetta|Athene noctua|Little Owl|Rapaci notturni|SB|Campagne aperte, borghi rurali|Standard
112|Allocco|Strix aluco|Tawny Owl|Rapaci notturni|SB|Boschi maturi, parchi storici|Standard
113|Civetta capogrosso|Aegolius funereus|Boreal Owl|Rapaci notturni|SB|Foreste di conifere montane|Pseudo-Leggendario (Top 10)
114|Civetta nana|Glaucidium passerinum|Eurasian Pygmy-Owl|Rapaci notturni|SB|Foreste di conifere d'alta quota|Pseudo-Leggendario (Top 10)
115|Gufo comune|Asio otus|Long-eared Owl|Rapaci notturni|SB, W|Dormitori su conifere, boschi radi|Standard
116|Gufo di palude|Asio flammeus|Short-eared Owl|Rapaci notturni|W, M|Brughiere, incolti, risaie asciutte|Standard
117|Gufo reale|Bubo bubo|Eurasian Eagle-Owl|Rapaci notturni|SB|Pareti rocciose montane e forre|Standard
118|Francolino di monte|Tetrastes bonasia|Hazel Grouse|Galliformi|SB|Boschi misti con fitto sottobosco|Pseudo-Leggendario (Top 10)
119|Pernice bianca|Lagopus muta|Rock Ptarmigan|Galliformi|SB|Pietraie e praterie alpine >2000m|Leggendario (Top 5)
120|Fagiano di monte|Lyrurus tetrix|Black Grouse|Galliformi|SB|Limite del bosco, rododendri|Standard
121|Gallo cedrone|Tetrao urogallus|Western Capercaillie|Galliformi|SB loc.|Foreste mature di conifere montane|Leggendario (Top 5)
122|Pernice rossa|Alectoris rufa|Red-legged Partridge|Galliformi|SB|Oltrepò collinare, calanchi|Standard
123|Coturnice|Alectoris graeca|Rock Partridge|Galliformi|SB|Versanti sassosi soleggiati alpini|Standard
124|Fagiano comune|Phasianus colchicus|Ring-necked Pheasant|Galliformi|SBN (All.)|Campagne, canneti, brughiere|Standard
125|Quaglia|Coturnix coturnix|Common Quail|Galliformi|B, M|Campi di cereali, foraggere|Standard
126|Piccione torraiolo|Columba livia|Rock Pigeon|Columbiformi|SB|Città, cascinali, pareti|Standard
127|Colombella|Columba oenas|Stock Dove|Columbiformi|SB, M|Boschi maturi con cavità|Standard
128|Colombaccio|Columba palumbus|Common Wood-Pigeon|Columbiformi|SB, W, M|Boschi, pioppeti, verde urbano|Standard
129|Tortora dal collare|Streptopelia decaocto|Eurasian Collared-Dove|Columbiformi|SB|Centri urbani, borghi, giardini|Standard
130|Tortora selvatica|Streptopelia turtur|European Turtle-Dove|Columbiformi|B, M|Boschi caldi planiziali, campagne|Standard
131|Parrocchetto dal collare|Psittacula krameri|Rose-ringed Parakeet|Psittaciformi|SBN (All.)|Parchi urbani storici|Standard
132|Parrocchetto monaco|Myiopsitta monachus|Monk Parakeet|Psittaciformi|SBN (All.)|Parchi urbani, alberature|Standard
133|Cuculo|Cuculus canorus|Common Cuckoo|Cuculiformi|B, M|Boschi, brughiere, canneti|Standard
134|Succiacapre|Caprimulgus europaeus|Eurasian Nightjar|Caprimulgiformi|B, M|Brughiere asciutte, radure aperte|Standard
135|Rondone comune|Apus apus|Common Swift|Apodiformi|B, M|Centri storici urbani|Standard
136|Rondone pallido|Apus pallidus|Pallid Swift|Apodiformi|B, M|Palazzi urbani storici|Standard
137|Rondone maggiore|Tachymarptis melba|Alpine Swift|Apodiformi|B, M|Ponti alti, orridi, pareti rocciose|Standard
138|Martin pescatore|Alcedo atthis|Common Kingfisher|Coraciiformi e Bucerotiformi|SB, W|Fiumi limpidi, fontanili, canali|Standard
139|Gruccione|Merops apiaster|European Bee-eater|Coraciiformi e Bucerotiformi|B, M|Cave di sabbia, terrazzi fluviali|Standard
140|Upupa|Upupa epops|Eurasian Hoopoe|Coraciiformi e Bucerotiformi|B, M|Prati aridi, brughiere, frutteti|Standard
141|Torcicollo|Jynx torquilla|Eurasian Wryneck|Picchi|B, M|Frutteti, parchi radi, boschi aperti|Standard
142|Picchio verde|Picus viridis|Eurasian Green Woodpecker|Picchi|SB|Prati alberati, pioppeti, parchi|Standard
143|Picchio cenerino|Picus canus|Gray-headed Woodpecker|Picchi|SB mont.|Boschi montani misti|Standard
144|Picchio nero|Dryocopus martius|Black Woodpecker|Picchi|SB|Faggete e conifere d'alto fusto|Standard
145|Picchio rosso maggiore|Dendrocopos major|Great Spotted Woodpecker|Picchi|SB|Boschi e parchi alberati maturi|Standard
146|Picchio rosso minore|Dryobates minor|Lesser Spotted Woodpecker|Picchi|SB|Boschi ripariali, pioppeti, saliceti|Standard
147|Picchio rosso mezzano|Dendrocoptes medius|Middle Spotted Woodpecker|Picchi|SB loc.|Querceti maturi di pianura|Standard
148|Picchio tridattilo|Picoides tridactylus|Eurasian Three-toed Woodpecker|Picchi|SB|Foreste montane di abete rosso|Leggendario (Top 5)
149|Allodola|Alauda arvensis|Eurasian Skylark|Allodole e Rondini|B, W, M|Campagne cerealicole aperte|Standard
150|Cappellaccia|Galerida cristata|Crested Lark|Allodole e Rondini|SB|Incolti ruderali, zone industriali|Standard
151|Tottavilla|Lullula arborea|Wood Lark|Allodole e Rondini|SB, M|Brughiere collinari, radure secche|Standard
152|Calandrella|Calandrella brachydactyla|Greater Short-toed Lark|Allodole e Rondini|M|Campi arati e suoli aridi|Standard
153|Topino|Riparia riparia|Bank Swallow|Allodole e Rondini|B, M|Pareti sabbiose fluviali, cave|Standard
154|Rondine montana|Ptyonoprogne rupestris|Eurasian Crag-Martin|Allodole e Rondini|B, W, M|Pareti rocciose montane, dighe|Standard
155|Rondine|Hirundo rustica|Barn Swallow|Allodole e Rondini|B, M|Cascine, stalle, campagne|Standard
156|Rondine rossiccia|Cecropis daurica|Red-rumped Swallow|Allodole e Rondini|M|Fiumi ampi, vallate prealpine|Standard
157|Balestruccio|Delichon urbicum|Western House-Martin|Allodole e Rondini|B, M|Centri abitati, sotto cornicioni|Standard
158|Calandro|Anthus campestris|Tawny Pipit|Motacillidi e Affini|B, M|Praterie aride, pascoli montani|Standard
159|Prispolone|Anthus trivialis|Tree Pipit|Motacillidi e Affini|B, M|Margini di boschi, brughiere|Standard
160|Pispola|Anthus pratensis|Meadow Pipit|Motacillidi e Affini|W, M|Prati umidi, marcite, campi invernali|Standard
161|Pispola golarossa|Anthus cervinus|Red-throated Pipit|Motacillidi e Affini|M|Risaie allagate, marcite primaverili|Standard
162|Spioncello|Anthus spinoletta|Water Pipit|Motacillidi e Affini|B mont., W|Praterie alpine estive; marcite|Standard
163|Cutrettola|Motacilla flava|Western Yellow Wagtail|Motacillidi e Affini|B, M|Campi allagati, pascoli umidi|Standard
164|Ballerina gialla|Motacilla cinerea|Gray Wagtail|Motacillidi e Affini|SB, W|Torrenti montani veloci, corsi d'acqua|Standard
165|Ballerina bianca|Motacilla alba|White Wagtail|Motacillidi e Affini|SB, W, M|Cortili, tetti, fiumi|Standard
166|Merlo acquaiolo|Cinclus cinclus|White-throated Dipper|Motacillidi e Affini|SB|Torrenti montani rapidi e limpidi|Standard
167|Scricciolo|Troglodytes troglodytes|Eurasian Wren|Motacillidi e Affini|SB, W|Sottobosco denso, siepi fitte|Standard
168|Passera scopaiola|Prunella modularis|Dunnock|Motacillidi e Affini|B mont., W|Boscaglie montane; parchi d'inverno|Standard
169|Sordone|Prunella collaris|Alpine Accentor|Motacillidi e Affini|SB|Vette rocciose alpine >1800m|Pseudo-Leggendario (Top 10)
170|Pettirosso|Erithacus rubecula|European Robin|Tordi e Muscicapidi|SB, W, M|Boschi umidi, parchi, siepi|Standard
171|Usignolo|Luscinia megarhynchos|Common Nightingale|Tordi e Muscicapidi|B, M|Macchie golenali boscate, siepi|Standard
172|Pettazzurro|Luscinia svecica|Bluethroat|Tordi e Muscicapidi|M, W scarso|Canneti bassi, fossi acquitrinosi|Standard
173|Codirosso spazzacamino|Phoenicurus ochruros|Black Redstart|Tordi e Muscicapidi|SB, W|Pietraie alpine, borghi, tetti|Standard
174|Codirosso|Phoenicurus phoenicurus|Common Redstart|Tordi e Muscicapidi|B, M|Giardini alberati, boschi radi|Standard
175|Codirossone|Monticola saxatilis|Rufous-tailed Rock-Thrush|Tordi e Muscicapidi|B mont., M|Pascoli rocciosi alpini d'alta quota|Standard
176|Passero solitario|Monticola solitarius|Blue Rock-Thrush|Tordi e Muscicapidi|SB|Pareti rocciose e orridi soleggiati|Standard
177|Stiaccino|Saxicola rubetra|Whinchat|Tordi e Muscicapidi|B mont., M|Praterie montane con posatoi|Standard
178|Saltimpalo|Saxicola rubicola|European Stonechat|Tordi e Muscicapidi|SB, W|Brughiere, argini incolti|Standard
179|Culbianco|Oenanthe oenanthe|Northern Wheatear|Tordi e Muscicapidi|B mont., M|Morene alpine, pietraie|Standard
180|Merlo|Turdus merula|Eurasian Blackbird|Tordi e Muscicapidi|SB, W|Ovunque con vegetazione|Standard
181|Cesena|Turdus pilaris|Fieldfare|Tordi e Muscicapidi|B mont., W, M|Boschi montani; frutteti d'inverno|Standard
182|Tordo bottaccio|Turdus philomelos|Song Thrush|Tordi e Muscicapidi|B, W, M|Boschi umidi, parchi durante il passo|Standard
183|Tordo sassello|Turdus iliacus|Redwing|Tordi e Muscicapidi|W, M|Boschi, vigneti, campagne alberate|Standard
184|Tordela|Turdus viscivorus|Mistle Thrush|Tordi e Muscicapidi|SB, W|Boschi collinari e montani|Standard
185|Merlo dal collare|Turdus torquatus|Ring Ouzel|Tordi e Muscicapidi|B mont., M|Lariceti al limite della vegetazione|Standard
186|Usignolo di fiume|Cettia cetti|Cetti's Warbler|Silvidi e Affini|SB|Rive boscate con roveti fitti|Standard
187|Beccamoschino|Cisticola juncidis|Zitting Cisticola|Silvidi e Affini|SB|Campi di grano, prati a erba alta|Standard
188|Forapaglie macchiettato|Locustella naevia|Common Grasshopper Warbler|Silvidi e Affini|M, B loc.|Prati umidi, brughiere montane|Standard
189|Salciaiola|Locustella luscinioides|Savi's Warbler|Silvidi e Affini|B, M|Canneti estesi con vegetazione|Standard
190|Forapaglie castagnolo|Acrocephalus melanopogon|Moustached Warbler|Silvidi e Affini|W, M, B loc.|Canneti d'acqua dolce intatti|Standard
191|Forapaglie|Acrocephalus schoenobaenus|Sedge Warbler|Silvidi e Affini|M|Canneti, bordi di canali|Standard
192|Cannaiola verdognola|Acrocephalus palustris|Marsh Warbler|Silvidi e Affini|B, M|Vegetazione riparia fitta, ortiche|Standard
193|Cannaiola|Acrocephalus scirpaceus|Common Reed Warbler|Silvidi e Affini|B, M|Canneti sull'acqua|Standard
194|Cannareccione|Acrocephalus arundinaceus|Great Reed Warbler|Silvidi e Affini|B, M|Canneti alti e robusti|Standard
195|Canapino comune|Hippolais polyglotta|Melodious Warbler|Silvidi e Affini|B, M|Siepi campestri, bordi caldi|Standard
196|Canapino maggiore|Hippolais icterina|Icterine Warbler|Silvidi e Affini|M, B loc.|Boschi decidui, parchi alberati|Standard
197|Capinera|Sylvia atricapilla|Eurasian Blackcap|Silvidi e Affini|SB, W|Boschi, parchi, giardini|Standard
198|Beccafico|Sylvia borin|Garden Warbler|Silvidi e Affini|B, M|Boschi collinari e montani|Standard
199|Bigiarella|Curruca curruca|Lesser Whitethroat|Silvidi e Affini|B mont., M|Macchie montane, brughiere a ginepro|Standard
200|Bigia grossa|Curruca hortensis|Western Orphean Warbler|Silvidi e Affini|B loc., M|Querceti aperti e colline calde|Standard
201|Sterpazzola|Curruca communis|Greater Whitethroat|Silvidi e Affini|B, M|Siepi con rovi, brughiere aperte|Standard
202|Sterpazzolina comune|Curruca cantillans|Eastern Subalpine Warbler|Silvidi e Affini|B, M|Pendii aridi cespugliosi|Standard
203|Occhiocotto|Curruca melanocephala|Sardinian Warbler|Silvidi e Affini|SB in esp.|Macchie calde lacustri e solatie|Standard
204|Luì bianco|Phylloscopus bonelli|Western Bonelli's Warbler|Silvidi e Affini|B, M|Boschi caldi collinari e montani|Standard
205|Luì verde|Phylloscopus sibilatrix|Wood Warbler|Silvidi e Affini|M, B mont.|Faggete mature d'alto fusto|Standard
206|Luì piccolo|Phylloscopus collybita|Common Chiffchaff|Silvidi e Affini|SB, W, M|Boschi di ogni tipo, parchi urbani|Standard
207|Luì grosso|Phylloscopus trochilus|Willow Warbler|Silvidi e Affini|M|Boschi e siepi durante il passo|Standard
208|Fiorrancino|Regulus ignicapilla|Common Firecrest|Silvidi e Affini|SB, W|Boschi misti collinari e conifere|Standard
209|Regolo|Regulus regulus|Goldcrest|Silvidi e Affini|SB mont., W|Foreste di conifere; parchi d'inverno|Standard
210|Pigliamosche|Muscicapa striata|Spotted Flycatcher|Tordi e Muscicapidi|B, M|Giardini alberati, parchi, boschi|Standard
211|Balia nera|Ficedula hypoleuca|European Pied Flycatcher|Tordi e Muscicapidi|M|Boschi e parchi maturi al passo|Standard
212|Balia dal collare|Ficedula albicollis|Collared Flycatcher|Tordi e Muscicapidi|M|Querce antiche e boschi d'alto fusto|Standard
213|Basettino|Panurus biarmicus|Bearded Reedling|Cince e Affini|SB loc.|Grandi canneti intatti (Varese, Mantova)|Standard
214|Codibugnolo|Aegithalos caudatus|Long-tailed Tit|Cince e Affini|SB|Boschi misti con fitto sottobosco|Standard
215|Cincia mora|Periparus ater|Coal Tit|Cince e Affini|SB|Boschi di aghifoglie montani|Standard
216|Cincia dal ciuffo|Lophophanes cristatus|Crested Tit|Cince e Affini|SB|Pinete e abetine montane|Standard
217|Cincia bigia|Poecile palustris|Marsh Tit|Cince e Affini|SB|Boschi di latifoglie con legno morto|Standard
218|Cincia bigia alpestre|Poecile montanus|Willow Tit|Cince e Affini|SB|Lariceti e conifere d'alta quota|Standard
219|Cinciarella|Cyanistes caeruleus|Eurasian Blue Tit|Cince e Affini|SB|Boschi decidui, giardini, parchi|Standard
220|Cinciallegra|Parus major|Great Tit|Cince e Affini|SB|Qualsiasi ambiente alberato|Standard
221|Picchio muratore|Sitta europaea|Eurasian Nuthatch|Picchi muratori e Rampichini|SB|Boschi d'alto fusto con cavità|Standard
222|Picchio muraiolo|Tichodroma muraria|Wallcreeper|Picchi muratori e Rampichini|SB mont., W|Falesie alpine estive; cave/dighe d'inverno|Pseudo-Leggendario (Top 10)
223|Rampichino alpestre|Certhia familiaris|Eurasian Treecreeper|Picchi muratori e Rampichini|SB mont.|Conifere mature d'alta quota|Standard
224|Rampichino comune|Certhia brachydactyla|Short-toed Treecreeper|Picchi muratori e Rampichini|SB|Boschi di latifoglie planiziali|Standard
225|Pendolino|Remiz pendulinus|Eurasian Penduline-Tit|Cince e Affini|SB, W|Canneti con salici e pioppi|Standard
226|Rigogolo|Oriolus oriolus|Eurasian Golden Oriole|Rigogoli e Averle|B, M|Chiome dei pioppeti e boschi golenali|Standard
227|Averla piccola|Lanius collurio|Red-backed Shrike|Rigogoli e Averle|B, M|Pascoli con rovi, brughiere|Standard
228|Averla capirossa|Lanius senator|Woodchat Shrike|Rigogoli e Averle|M, B loc.|Campagne alberate, versanti collinari|Standard
229|Averla maggiore|Lanius excubitor|Great Gray Shrike|Rigogoli e Averle|W|Brughiere aperte, prati con posatoi|Standard
230|Ghiandaia|Garrulus glandarius|Eurasian Jay|Corvidi e Storni|SB|Querceti, boschi collinari, parchi|Standard
231|Gazza|Pica pica|Eurasian Magpie|Corvidi e Storni|SB|Campagne, parchi urbani, pianura|Standard
232|Nocciolaia|Nucifraga caryocatactes|Eurasian Nutcracker|Corvidi e Storni|SB|Foreste montane di cembro e abete|Standard
233|Gracchio alpino|Pyrrhocorax graculus|Yellow-billed Chough|Corvidi e Storni|SB|Vette alpine rocciose, rifugi|Standard
234|Gracchio corallino|Pyrrhocorax pyrrhocorax|Red-billed Chough|Corvidi e Storni|SB loc.|Pareti rocciose scoscese d'alta quota|Standard
235|Taccola|Coloeus monedula|Eurasian Jackdaw|Corvidi e Storni|SB|Torri storiche, castelli, cave|Standard
236|Corvo comune|Corvus frugilegus|Rook|Corvidi e Storni|W loc.|Campagne della pianura sud|Standard
237|Cornacchia nera|Corvus corone|Carrion Crow|Corvidi e Storni|SB|Vallate alpine di confine / Europa nord|Standard
238|Cornacchia grigia|Corvus cornix|Hooded Crow|Corvidi e Storni|SB|Ubiquitaria ovunque|Standard
239|Corvo imperiale|Corvus corax|Common Raven|Corvidi e Storni|SB|Montagna alpina e prealpina|Standard
240|Storno comune|Sturnus vulgaris|European Starling|Corvidi e Storni|SB, W|Prati, campagne, dormitori urbani|Standard
241|Passera d'Italia|Passer italiae|Italian Sparrow|Passeri e Fringillidi|SB|Centri abitati, cascine, parchi|Standard
242|Passera oltremontana|Passer domesticus|House Sparrow|Passeri e Fringillidi|SB|Valli alpine di confine svizzero|Standard
243|Passera mattugia|Passer montanus|Eurasian Tree Sparrow|Passeri e Fringillidi|SB|Campagne alberate, cascinali rurali|Standard
244|Passera lagia|Petronia petronia|Rock Sparrow|Passeri e Fringillidi|SB loc.|Versanti aridi sassosi, ruderi|Standard
245|Fringuello alpino|Montifringilla nivalis|White-winged Snowfinch|Passeri e Fringillidi|SB|Praterie d'alta quota e ghiacciai|Standard
246|Fringuello|Fringilla coelebs|Common Chaffinch|Passeri e Fringillidi|SB, W|Boschi di ogni tipo, giardini|Standard
247|Peppola|Fringilla montifringilla|Brambling|Passeri e Fringillidi|W|Faggete e boschi di latifoglie|Standard
248|Verdone|Chloris chloris|European Greenfinch|Passeri e Fringillidi|SB|Giardini, siepi, frutteti, parchi|Standard
249|Lucherino|Spinus spinus|Eurasian Siskin|Passeri e Fringillidi|B mont., W|Lariceti d'estate; ontaneti d'inverno|Standard
250|Cardellino|Carduelis carduelis|European Goldfinch|Passeri e Fringillidi|SB|Incolti con cardi, campagne aperte|Standard
251|Venturone alpino|Carduelis citrinella|Citril Finch|Passeri e Fringillidi|SB|Pascoli montani con conifere rade|Standard
252|Fanello|Linaria cannabina|Eurasian Linnet|Passeri e Fringillidi|SB, W|Brughiere, pendii cespugliosi|Standard
253|Organetto|Acanthis cabaret|Redpoll|Passeri e Fringillidi|B mont., W|Lariceti e ontani d'alta quota|Standard
254|Crocere|Loxia curvirostra|Red Crossbill|Passeri e Fringillidi|SB|Foreste di conifere (abete e pino)|Standard
255|Verzellino|Serinus serinus|European Serin|Passeri e Fringillidi|SB, W|Parchi urbani, giardini, vigneti|Standard
256|Ciuffolotto|Pyrrhula pyrrhula|Eurasian Bullfinch|Passeri e Fringillidi|SB|Boschi montani freschi, parchi|Standard
257|Frosone|Coccothraustes coccothraustes|Hawfinch|Passeri e Fringillidi|SB, W|Boschi con carpini, ciliegi, querce|Standard
258|Ciuffolotto scarlatto|Carpodacus erythrinus|Common Rosefinch|Passeri e Fringillidi|B loc.|Fondovalle alpini umidi con salici|Standard
259|Zigolo giallo|Emberiza citrinella|Yellowhammer|Zigoli|SB mont., W|Radure boscate, prati montani|Standard
260|Zigolo nero|Emberiza cirlus|Cirl Bunting|Zigoli|SB|Colline soleggiate con siepi|Standard
261|Zigolo muciatto|Emberiza cia|Rock Bunting|Zigoli|SB|Versanti montani sassosi e solatii|Standard
262|Ortolano|Emberiza hortulana|Ortolan Bunting|Zigoli|B loc., M|Prati montani aridi aperti|Standard
263|Migliarino di palude|Emberiza schoeniclus|Common Reed Bunting|Zigoli|SB, W|Canneti palustri, fossi con canne|Standard
264|Strillozzo|Emberiza calandra|Corn Bunting|Zigoli|SB loc.|Campagne aperte della bassa|Standard
265|Oca lombardella|Anser albifrons|Greater White-fronted Goose|Anatidi|W, M|Zone umide costiere, lagune, valli del Po|Extra-Regionale
266|Oca granaiola della taiga|Anser fabalis|Taiga Bean-Goose|Anatidi|W, M|Pianure alluvionali, risaie, delta|Extra-Regionale
267|Oca granaiola della tundra|Anser serrirostris|Tundra Bean-Goose|Anatidi|W, M|Campagne aperte, zone umide nord-orientali|Extra-Regionale
268|Oca facciabianca|Branta leucopsis|Barnacle Goose|Anatidi|W scarso|Zone umide costiere, prati salmastri|Extra-Regionale
269|Oca colombaccio|Branta bernicla|Brant|Anatidi|W, M|Lagune adriatiche (Grado, Venezia)|Extra-Regionale
270|Casarca|Tadorna ferruginea|Ruddy Shelduck|Anatidi|M, W, B loc.|Zone umide costiere, lagune salmastre|Extra-Regionale
271|Gobbo rugginoso|Oxyura leucocephala|White-headed Duck|Anatidi|B loc. (reintr.), W|Stagni salmastri e lagune (Puglia, Sardegna)|Extra-Regionale
272|Edredone|Somateria mollissima|Common Eider|Anatidi|W, M|Acque marine costiere nord-adriatiche|Extra-Regionale
273|Orchetto marino|Melanitta nigra|Common Scoter|Anatidi|W, M|Acque marine costiere (Alto Adriatico, Tirreno)|Extra-Regionale
274|Orco marino|Melanitta fusca|Velvet Scoter|Anatidi|W, M|Acque marine costiere, lagune|Extra-Regionale
275|Moretta codona|Clangula hyemalis|Long-tailed Duck|Anatidi|W scarso|Acque marine costiere, lagune adriatiche|Extra-Regionale
276|Strolaga minore|Gavia stellata|Red-throated Loon|Strolaghe e Svassi|W, M|Acque marine costiere, grandi laghi|Extra-Regionale
277|Strolaga maggiore|Gavia immer|Common Loon|Strolaghe e Svassi|W scarso|Acque marine costiere e grandi laghi|Extra-Regionale
278|Svasso cornuto|Podiceps auritus|Horned Grebe|Strolaghe e Svassi|W, M|Lagune costiere, baie riparate|Extra-Regionale
279|Svasso collorosso|Podiceps grisegena|Red-necked Grebe|Strolaghe e Svassi|W, M|Lagune nord-adriatiche, coste|Extra-Regionale
280|Berta maggiore|Calonectris diomedea|Scopoli's Shearwater|Procellariformi e Marini|B, M|Mare aperto, isole pelagiche e tirreniche|Extra-Regionale
281|Berta minore|Puffinus yelkouan|Yelkouan Shearwater|Procellariformi e Marini|B, M, W|Mare aperto, falesie isolane (Sardegna, Toscana)|Extra-Regionale
282|Uccello delle tempeste|Hydrobates pelagicus|European Storm-Petrel|Procellariformi e Marini|B, M|Isole pelagiche, scogli marini inaccessibili|Extra-Regionale
283|Sula|Morus bassanus|Northern Gannet|Procellariformi e Marini|W, M|Mare aperto, coste tirreniche e liguri|Extra-Regionale
284|Fenicottero maggiore|Phoenicopterus roseus|Greater Flamingo|Fenicotteriformi|SB, W, M|Saline, lagune salmastre, stagni costieri|Extra-Regionale
285|Marangone dal ciuffo|Gulosus aristotelis|European Shag|Pelecaniformi|SB|Coste rocciose, falesie marine (Sardegna, Tirreno)|Extra-Regionale
286|Gallina prataiola|Tetrax tetrax|Little Bustard|Otidiformi e Rallidi|SB loc.|Steppe erbose e pascoli aridi (Sardegna, Puglia)|Extra-Regionale
287|Pollo sultano|Porphyrio porphyrio|Western Swamphen|Gruidi e Rallidi|SB|Canneti e paludi costiere (Sicilia, Sardegna, Toscana)|Extra-Regionale
288|Schiribilla grigiata|Zapornia pusilla|Baillon's Crake|Gruidi e Rallidi|M, B loc.|Paludi d'acqua dolce e salmastra|Extra-Regionale
289|Re di quaglie|Crex crex|Corn Crake|Gruidi e Rallidi|B loc., M|Prati da sfalcio montani (Alpi orientali)|Extra-Regionale
290|Fratino|Charadrius alexandrinus|Kentish Plover|Limicoli|SB, B, W|Spiagge sabbiose, dune, saline|Extra-Regionale
291|Pittima minore|Limosa lapponica|Bar-tailed Godwit|Limicoli|M, W|Lagune, piane di marea, saline|Extra-Regionale
292|Piovanello maggiore|Calidris canutus|Red Knot|Limicoli|M, W|Lagune adriatiche, distese fangose costiere|Extra-Regionale
293|Piovanello violetto|Calidris maritima|Purple Sandpiper|Limicoli|W scarso|Scogliere e moli rocciosi|Extra-Regionale
294|Gambecchio frullino|Calidris falcinellus|Broad-billed Sandpiper|Limicoli|M|Saline e lagune salmastre durante i passi|Extra-Regionale
295|Falaropo beccosottile|Phalaropus lobatus|Red-necked Phalarope|Limicoli|M|Saline e bacini costieri|Extra-Regionale
296|Pernice di mare|Glareola pratincola|Collared Pratincole|Limicoli|B, M|Saline, steppe salmastre, risaie costiere|Extra-Regionale
297|Labbo|Stercorarius parasiticus|Parasitic Jaeger|Stercoraridi e Alcidi|M, W|Acque marine costiere e pelagiche|Extra-Regionale
298|Stercorario mezzano|Stercorarius pomarinus|Pomarine Jaeger|Stercoraridi e Alcidi|M, W|Mare aperto durante la migrazione|Extra-Regionale
299|Gazza marina|Alca torda|Razorbill|Stercoraridi e Alcidi|W, M|Acque marine costiere (Mar Ligure, Tirreno)|Extra-Regionale
300|Pulcinella di mare|Fratercula arctica|Atlantic Puffin|Stercoraridi e Alcidi|W, M|Mare aperto (Mar Ligure, Tirreno, Sardegna)|Extra-Regionale
301|Gabbiano roseo|Chroicocephalus genei|Slender-billed Gull|Laridi e Sternidi|SB, W, M|Saline, lagune costiere (Sardegna, Comacchio, Puglia)|Extra-Regionale
302|Gabbiano corso|Ichthyaetus audouinii|Audouin's Gull|Laridi e Sternidi|B, M, W|Coste rocciose, isole tirreniche e sarde|Extra-Regionale
303|Gabbiano reale nordico|Larus argentatus|European Herring Gull|Laridi e Sternidi|W, M|Porti, coste marine nord-adriatiche|Extra-Regionale
304|Mugnaiaccio|Larus marinus|Great Black-backed Gull|Laridi e Sternidi|W scarso|Lagune nord-adriatiche, foci fluviali|Extra-Regionale
305|Gabbiano tridattilo|Rissa tridactyla|Black-legged Kittiwake|Laridi e Sternidi|W, M|Mare aperto, porti dopo mareggiate|Extra-Regionale
306|Sterna zampenere|Gelochelidon nilotica|Gull-billed Tern|Laridi e Sternidi|B, M|Saline, lagune salmastre (Comacchio, Puglia, Sardegna)|Extra-Regionale
307|Sterna maggiore|Hydroprogne caspia|Caspian Tern|Laridi e Sternidi|M, W|Lagune costiere, foci di grandi fiumi|Extra-Regionale
308|Beccapesci|Thalasseus sandvicensis|Sandwich Tern|Laridi e Sternidi|B, W, M|Coste sabbiose, lagune adriatiche e tirreniche|Extra-Regionale
309|Sterna di Rüppell|Thalasseus bengalensis|Lesser Crested Tern|Laridi e Sternidi|B loc., M|Valli di Comacchio, coste ioniche e siciliane|Extra-Regionale
310|Capovaccaio|Neophron percnopterus|Egyptian Vulture|Rapaci diurni|B loc., M|Gravine, calanchi, pareti rocciose centro-sud|Extra-Regionale
311|Avvoltoio monaco|Aegypius monachus|Cinereous Vulture|Rapaci diurni|SB (reintr.)|Rilievi montani (Sardegna, Appennino)|Extra-Regionale
312|Aquila di Bonelli|Aquila fasciata|Bonelli's Eagle|Rapaci diurni|SB loc.|Pareti rocciose calde (Sicilia, Sardegna)|Extra-Regionale
313|Falco della Regina|Falco eleonorae|Eleonora's Falcon|Rapaci diurni|B, M|Falesie marine e isole (Sardegna, Pelagie, Eolie)|Extra-Regionale
314|Lanario|Falco biarmicus|Lanner Falcon|Rapaci diurni|SB loc.|Calanchi, falesie interne centro-meridionali e Sicilia|Extra-Regionale
315|Grillaio|Falco naumanni|Lesser Kestrel|Rapaci diurni|B, M|Centri storici, steppe cerealicole sud e isole|Extra-Regionale
316|Cuculo dal ciuffo|Clamator glandarius|Great Spotted Cuckoo|Cuculiformi|B, M|Pinete costiere, macchia mediterranea tirrenica|Extra-Regionale
317|Ghiandaia marina|Coracias garrulus|European Roller|Coraciiformi e Bucerotiformi|B, M|Campagne alberate, steppe, pascoli centro-sud|Extra-Regionale
318|Picchio dorsobianco|Dendrocopos leucotos|White-backed Woodpecker|Picchi|SB loc.|Faggete vetuste appenniniche (Abruzzo, Calabria, Gargano)|Extra-Regionale
319|Calandra|Melanocorypha calandra|Calandra Lark|Allodole e Rondini|SB, W|Steppe cerealicole, pascoli aridi centro-sud e isole|Extra-Regionale
320|Calandrina|Alaudala rufescens|Mediterranean Short-toed Lark|Allodole e Rondini|B loc., M|Steppe salmastre costiere (Sicilia, Puglia)|Extra-Regionale
321|Calandro maggiore|Anthus richardi|Richard's Pipit|Motacillidi e Affini|M, W scarso|Prati costieri, incolti pianeggianti|Extra-Regionale
322|Cercatrice / Usignolo d'Africa|Cercotrichas galactotes|Rufous-tailed Scrub-Robin|Tordi e Muscicapidi|B loc., M|Vigneti, uliveti, macchia arida (Puglia, Calabria)|Extra-Regionale
323|Monachella|Oenanthe hispanica|Western Black-eared Wheatear|Tordi e Muscicapidi|B, M|Versanti rocciosi aridi, garighe mediterranee|Extra-Regionale
324|Monachella nera|Oenanthe leucura|Black Wheatear|Tordi e Muscicapidi|SB/B loc.|Falesie rocciose aride (Sicilia)|Extra-Regionale
325|Pigliamosche tirrenico|Muscicapa tyrrhenica|Mediterranean Flycatcher|Tordi e Muscicapidi|B, M|Boschi e giardini (Sardegna, Corsica, Arcipelago Toscano)|Extra-Regionale
326|Canapino pallido|Iduna pallida|Eastern Olivaceous Warbler|Silvidi e Affini|B loc., M|Tamerici, uliveti, macchia costiera sud|Extra-Regionale
327|Magnanina|Curruca undata|Dartford Warbler|Silvidi e Affini|SB|Macchia mediterranea bassa, garighe a cisto|Extra-Regionale
328|Magnanina sarda|Curruca sarda|Marmora's Warbler|Silvidi e Affini|SB|Garighe e macchia bassa (Sardegna, isole tirreniche)|Extra-Regionale
329|Sterpazzola di Sardegna|Curruca conspicillata|Spectacled Warbler|Silvidi e Affini|B, SB|Salicornieti, garighe costiere aride|Extra-Regionale
330|Sterpazzolina di Moltoni|Curruca subalpina|Moltoni's Warbler|Silvidi e Affini|B, M|Macchia mediterranea (Toscana, Liguria, Sardegna)|Extra-Regionale
331|Averla cenerina|Lanius minor|Lesser Gray Shrike|Rigogoli e Averle|B loc., M|Campagne alberate calde (Puglia, Toscana, Lazio)|Extra-Regionale
332|Storno nero|Sturnus unicolor|Spotless Starling|Corvidi e Storni|SB|Centri abitati, campagne (Sicilia, Sardegna)|Extra-Regionale
333|Storno roseo|Pastor roseus|Rosy Starling|Corvidi e Storni|M irr./ciclico|Campagne, frutteti (invasioni primaverili)|Extra-Regionale
334|Passera sarda|Passer hispaniolensis|Spanish Sparrow|Passeri e Fringillidi|SB, B|Campagne, centri abitati (Sardegna, Sicilia, Sud)|Extra-Regionale
335|Venturone corso|Carduelis corsicana|Corsican Finch|Passeri e Fringillidi|SB|Garighe montane e macchia (Sardegna, Arcipelago Toscano)|Extra-Regionale
336|Trombettiere|Bucanetes githagineus|Trumpeter Finch|Passeri e Fringillidi|B loc., M|Ambienti sub-desertici e rocciosi costieri (Sicilia, Pelagie)|Extra-Regionale
337|Zigolo capinero|Emberiza melanocephala|Black-headed Bunting|Zigoli|B, M|Campagne alberate, vigneti, incolti (Adriatico, Sud)|Extra-Regionale`;

/**
 * ============================================================================
 * 1C. CODICI EBIRD UFFICIALI PER TUTTE LE SPECIE (NAZIONALE + MISTERIOSI)
 * ============================================================================
 */
const EBIRD_CODE_BY_SCI = {
  'cygnus olor':'mutswa','anser anser':'gragoo','alopochen aegyptiaca':'egygoo','tadorna tadorna':'comshe',
  'mareca strepera':'gadwal','mareca penelope':'eurwig','anas platyrhynchos':'mallar3','anas acuta':'norpin',
  'spatula querquedula':'gargan','spatula clypeata':'norsho','anas crecca':'gnwtea','netta rufina':'recpoc',
  'aythya ferina':'compoc','aythya nyroca':'ferduc','aythya fuligula':'tufduc','bucephala clangula':'comgol',
  'mergellus albellus':'smew','mergus merganser':'commer','mergus serrator':'rebmer','gavia arctica':'arcloo',
  'tachybaptus ruficollis':'litgre1','podiceps cristatus':'grcgre1','podiceps nigricollis':'eargre','botaurus stellaris':'grebit1',
  'ixobrychus minutus':'litbit1','nycticorax nycticorax':'bcnher','ardeola ralloides':'squher1','bubulcus ibis':'categr1',
  'egretta garzetta':'litegr','ardea alba':'greegr','ardea cinerea':'graher1','ardea purpurea':'purher1',
  'ciconia ciconia':'whisto1','ciconia nigra':'blasto1','threskiornis aethiopicus':'sacibi2','plegadis falcinellus':'gloibi',
  'platalea leucorodia':'eurspo1','phalacrocorax carbo':'grecor','microcarbo pygmaeus':'pygcor2','grus grus':'comcra',
  'rallus aquaticus':'watrai1','porzana porzana':'spocra1','zapornia parva':'litcra1','gallinula chloropus':'commoo3',
  'fulica atra':'eurcoo','himantopus himantopus':'bkwsti','recurvirostra avosetta':'pieavo1','burhinus oedicnemus':'eutkne1',
  'vanellus vanellus':'norlap','pluvialis apricaria':'eugplo','pluvialis squatarola':'bkbplo','charadrius dubius':'lirplo',
  'charadrius hiaticula':'corplo','charadrius morinellus':'eurdot','haematopus ostralegus':'euroys1','gallinago gallinago':'comsni',
  'lymnocryptes minimus':'jacsni','scolopax rusticola':'eurwoo','limosa limosa':'bktgod','numenius arquata':'eurcur',
  'numenius phaeopus':'whimbr','tringa erythropus':'spored','tringa totanus':'comred1','tringa stagnatilis':'marsan',
  'tringa nebularia':'comgre','tringa ochropus':'grnsan','tringa glareola':'woosan','actitis hypoleucos':'comsan',
  'arenaria interpres':'rudtur','calidris alpina':'dunlin','calidris alba':'sander','calidris minuta':'litsti',
  'calidris temminckii':'temsti','calidris ferruginea':'cursan','calidris pugnax':'ruff','chroicocephalus ridibundus':'bkhgul',
  'hydrocoloeus minutus':'litgul','ichthyaetus melanocephalus':'medgul1','larus canus':'mewgul','larus michahellis':'yelgul1',
  'larus cachinnans':'casgul2','larus fuscus':'lbbgul','sterna hirundo':'comter','sternula albifrons':'litter1',
  'chlidonias hybrida':'whiter2','chlidonias niger':'blkter','chlidonias leucopterus':'whwter','pernis apivorus':'euhbuz1',
  'gypaetus barbatus':'lammer1','gyps fulvus':'eurgri1','circaetus gallicus':'shteag1','aquila chrysaetos':'goleag',
  'hieraaetus pennatus':'booeag1','circus aeruginosus':'wemhar1','circus cyaneus':'norhar1','circus macrourus':'palhar1',
  'circus pygargus':'monhar1','accipiter gentilis':'norgos1','accipiter nisus':'eurspa1','milvus migrans':'blakit1',
  'milvus milvus':'redkit1','buteo buteo':'combuz1','pandion haliaetus':'osprey','falco tinnunculus':'eurkes',
  'falco vespertinus':'reffal1','falco columbarius':'merlin','falco subbuteo':'eurhob','falco peregrinus':'perfal',
  'tyto alba':'brnowl','otus scops':'eursco1','athene noctua':'litowl1','strix aluco':'tawowl1',
  'aegolius funereus':'borowl','glaucidium passerinum':'eupowl1','asio otus':'loeowl','asio flammeus':'sheowl',
  'bubo bubo':'eueowl1','tetrastes bonasia':'hazgro1','lagopus muta':'rocpta1','lyrurus tetrix':'blkgro1',
  'tetrao urogallus':'wescap1','alectoris rufa':'relpar1','alectoris graeca':'rocpar2','phasianus colchicus':'rinphe1',
  'coturnix coturnix':'comqua1','columba livia':'rocpig','columba oenas':'stodov1','columba palumbus':'cowpig1',
  'streptopelia decaocto':'eucdov','streptopelia turtur':'eutdov','psittacula krameri':'rorpar','myiopsitta monachus':'monpar',
  'cuculus canorus':'comcuc','caprimulgus europaeus':'eurnig1','apus apus':'comswi','apus pallidus':'palswi3',
  'tachymarptis melba':'alpswi1','alcedo atthis':'comkin1','merops apiaster':'eubeat1','upupa epops':'hoopoe',
  'jynx torquilla':'eurwry','picus viridis':'eugwoo2','picus canus':'gyfwoo1','dryocopus martius':'blawoo1',
  'dendrocopos major':'grswoo','dryobates minor':'leswoo1','dendrocoptes medius':'miswoo1','picoides tridactylus':'eutwoo1',
  'alauda arvensis':'skylar','galerida cristata':'crelar1','lullula arborea':'woolar1','calandrella brachydactyla':'gstlar1',
  'riparia riparia':'banswa','ptyonoprogne rupestris':'eurcrm1','hirundo rustica':'barswa','cecropis daurica':'rerswa1',
  'delichon urbicum':'comhom1','anthus campestris':'tawpip1','anthus trivialis':'trepip','anthus pratensis':'meapip1',
  'anthus cervinus':'retpip','anthus spinoletta':'watpip1','motacilla flava':'eaywag1','motacilla cinerea':'grywag',
  'motacilla alba':'whiwag','cinclus cinclus':'whtdip1','troglodytes troglodytes':'winwre4','prunella modularis':'dunnoc1',
  'prunella collaris':'alpacc1','erithacus rubecula':'eurrob1','luscinia megarhynchos':'comnig1','luscinia svecica':'blueth',
  'phoenicurus ochruros':'blared1','phoenicurus phoenicurus':'comred2','monticola saxatilis':'rtrthr1','monticola solitarius':'burthr',
  'saxicola rubetra':'whinch1','saxicola rubicola':'stonec4','oenanthe oenanthe':'norwhe','turdus merula':'eurbla',
  'turdus pilaris':'fieldf','turdus philomelos':'sonthr1','turdus iliacus':'redwin','turdus viscivorus':'misthr1',
  'turdus torquatus':'rinouz1','cettia cetti':'cetwar1','cisticola juncidis':'zitcis1','locustella naevia':'cogwar1',
  'locustella luscinioides':'savwar1','acrocephalus melanopogon':'mouwar1','acrocephalus schoenobaenus':'sedwar1','acrocephalus palustris':'marwar3',
  'acrocephalus scirpaceus':'eurwar1','acrocephalus arundinaceus':'grrwar1','hippolais polyglotta':'melwar1','hippolais icterina':'ictwar1',
  'sylvia atricapilla':'blackc1','sylvia borin':'garwar1','curruca curruca':'leswhi4','curruca hortensis':'weowar2',
  'curruca communis':'grewhi1','curruca cantillans':'subwar6','curruca melanocephala':'sarwar1','phylloscopus bonelli':'webwar1',
  'phylloscopus sibilatrix':'woowar','phylloscopus collybita':'comchi1','phylloscopus trochilus':'wlwwar','regulus ignicapilla':'firecr1',
  'regulus regulus':'goldcr1','muscicapa striata':'spofly1','ficedula hypoleuca':'eupfly1','ficedula albicollis':'colfly1',
  'panurus biarmicus':'bearee1','aegithalos caudatus':'lottit1','periparus ater':'coatit2','lophophanes cristatus':'cretit2',
  'poecile palustris':'martit2','poecile montanus':'wiltit1','cyanistes caeruleus':'blutit','parus major':'gretit1',
  'sitta europaea':'eurnut2','tichodroma muraria':'wallcr1','certhia familiaris':'eurtre1','certhia brachydactyla':'shttre1',
  'remiz pendulinus':'euptit1','oriolus oriolus':'eugori2','lanius collurio':'rebshr1','lanius senator':'wooshr1',
  'lanius excubitor':'norshr1','garrulus glandarius':'eurjay1','pica pica':'eurmag1','nucifraga caryocatactes':'eurnut1',
  'pyrrhocorax graculus':'yebcho1','pyrrhocorax pyrrhocorax':'rebcho1','coloeus monedula':'eurjac','corvus frugilegus':'rook1',
  'corvus corone':'carcro1','corvus cornix':'hoocro1','corvus corax':'comrav','sturnus vulgaris':'eursta',
  'passer italiae':'itaspa1','passer domesticus':'houspa','passer montanus':'eutspa','petronia petronia':'rocpet1',
  'montifringilla nivalis':'whwsno1','fringilla coelebs':'comcha','fringilla montifringilla':'brambl','chloris chloris':'eurgre1',
  'spinus spinus':'eursis','carduelis carduelis':'eurgol','carduelis citrinella':'citfin1','linaria cannabina':'eurlin1',
  'acanthis cabaret':'comred','loxia curvirostra':'redcro','serinus serinus':'eurser1','pyrrhula pyrrhula':'eurbul',
  'coccothraustes coccothraustes':'hawfin','carpodacus erythrinus':'comros','emberiza citrinella':'yellow2','emberiza cirlus':'cirbun1',
  'emberiza cia':'rocbun1','emberiza hortulana':'ortbun1','emberiza schoeniclus':'reebun','emberiza calandra':'corbun1',
  'anser albifrons':'gwfgoo','anser fabalis':'taibeg1','anser serrirostris':'tunbeg1','branta leucopsis':'bargoo',
  'branta bernicla':'brant','tadorna ferruginea':'rudshe','oxyura leucocephala':'whhduc1','somateria mollissima':'comeid',
  'melanitta nigra':'blksco1','melanitta fusca':'whwsco3','clangula hyemalis':'lotduc','gavia stellata':'retloo',
  'gavia immer':'comloo','podiceps auritus':'horgre','podiceps grisegena':'rengre','calonectris diomedea':'scoshe1',
  'puffinus yelkouan':'yelshe1','hydrobates pelagicus':'eurstp','morus bassanus':'norgan','phoenicopterus roseus':'grefla3',
  'gulosus aristotelis':'eursha1','tetrax tetrax':'litbus1','porphyrio porphyrio':'purswa1','zapornia pusilla':'baicra1',
  'crex crex':'corcra','charadrius alexandrinus':'kenplo1','limosa lapponica':'batgod','calidris canutus':'redkno',
  'calidris maritima':'pursan','calidris falcinellus':'brbsan','phalaropus lobatus':'renpha','glareola pratincola':'colpra',
  'stercorarius parasiticus':'parjae','stercorarius pomarinus':'pomjae','alca torda':'razorb','fratercula arctica':'atlpuf',
  'chroicocephalus genei':'slbgul1','ichthyaetus audouinii':'audgul1','larus argentatus':'hergul','larus marinus':'gbbgul',
  'rissa tridactyla':'bklkit','gelochelidon nilotica':'gubter1','hydroprogne caspia':'caster1','thalasseus sandvicensis':'santer1',
  'thalasseus bengalensis':'lecter2','neophron percnopterus':'egyvul1','aegypius monachus':'cinvul1','aquila fasciata':'boneag2',
  'falco eleonorae':'elefal1','falco biarmicus':'lanfal1','falco naumanni':'leskes1','clamator glandarius':'grscuc1',
  'coracias garrulus':'eurrol1','dendrocopos leucotos':'whbwoo2','melanocorypha calandra':'callar1','alaudala rufescens':'lesstl1',
  'anthus richardi':'ricpip1','cercotrichas galactotes':'rutsro1','oenanthe hispanica':'bkewhe1','oenanthe leucura':'blkwhe1',
  'muscicapa tyrrhenica':'medfly1','iduna pallida':'eaowar1','curruca undata':'darwar1','curruca sarda':'marwar2',
  'curruca conspicillata':'spewar1','curruca subalpina':'molwar1','lanius minor':'legshr2','sturnus unicolor':'sposta1',
  'pastor roseus':'rossta2','passer hispaniolensis':'spaspa1','carduelis corsicana':'corfin1','bucanetes githagineus':'trufin2',
  'emberiza melanocephala':'blhbun1',
  // Misteriosi (#338-#584)
  'cygnus cygnus':'whoswa','cygnus columbianus':'tunswa','cygnus atratus':'blkswa','anser erythropus':'lwfgoo',
  'anser brachyrhynchus':'pifgoo','anser caerulescens':'snogoo','branta ruficollis':'rebgoo1','branta canadensis':'cangoo',
  'anser cygnoides':'swagoo1','aix galericulata':'manduc','callonetta leucophrys':'rintea1','mareca americana':'amewig',
  'sibirionetta formosa':'baitea','spatula discors':'buwtea','marmaronetta angustirostris':'marduc1','aythya collaris':'rinduc',
  'aythya marila':'gresca','melanitta stejnegeri':'whwsco1','oxyura jamaicensis':'rudduc','somateria spectabilis':'kineid',
  'histrionicus histrionicus':'harduc','gavia adamsii':'yebloo','calonectris borealis':'corshe','ardenna gravis':'greshe',
  'ardenna grisea':'sooshe','puffinus mauretanicus':'balshe1','sula leucogaster':'brnboo','diomedea dabbenena':'trialb2',
  'thalassarche chlororhynchos':'yenalb','thalassarche melanophris':'bkbalb','oceanites oceanicus':'wispet','hydrobates monorhis':'swspet',
  'hydrobates leucorhous':'lcspet','daption capense':'cappet','fulmarus glacialis':'norful','bulweria bulwerii':'bulpet',
  'puffinus baroli':'litshe8','sula sula':'refboo','pelecanus onocrotalus':'grwpel1','pelecanus crispus':'dalpel1',
  'phoenicopterus ruber':'amefla','phoeniconaias minor':'lesfla1','egretta gularis':'werher','egretta ardesiaca':'blaher1',
  'ardea brachyrhyncha':'integr2','geronticus eremita':'waldra1','botaurus eurhythmus':'schbit1','perdix perdix':'grypar',
  'alectoris barbara':'barpar2','alectoris chukar':'chukar','colinus virginianus':'norbob','francolinus francolinus':'blafra1',
  'pternistis erckelii':'ercfra','otis tarda':'grebus1','chlamydotis macqueenii':'macbus1','chlamydotis undulata':'houbus1',
  'syrrhaptes paradoxus':'palsan1','pterocles alchata':'pitsan1','pterocles senegallus':'sposan1','porphyrio alleni':'allgal1',
  'grus virgo':'demcra1','paragallinula angulata':'lesmoo1','fulica cristata':'rekcoo1','porphyrio martinica':'purgal2',
  'aenigmatolimnas marginalis':'strcra1','turnix sylvaticus':'smabut2','cursorius cursor':'crccou1','glareola nordmanni':'bkwpra1',
  'vanellus spinosus':'spwlap1','vanellus gregarius':'soclap1','vanellus leucurus':'whtlap1','pluvialis dominica':'amgplo',
  'pluvialis fulva':'pagplo','anarhynchus atrifrons':'lessap1','anarhynchus leschenaultii':'grsplo','limnodromus scolopaceus':'lobdow',
  'gallinago media':'gresni1','phalaropus fulicarius':'redpha1','xenus cinereus':'tersan','actitis macularius':'sposan',
  'tringa flavipes':'lesyel','calidris bairdii':'baisan','calidris mauri':'wessan','calidris fuscicollis':'whrsan',
  'calidris subruficollis':'bubsan','calidris melanotos':'pecsan','vanellus cinereus':'gyhlap1','anarhynchus asiaticus':'casplo1',
  'bartramia longicauda':'uplsan','gallinago stenura':'pitsni','phalaropus tricolor':'wilpha','tringa semipalmata':'willet1',
  'calidris acuminata':'shtsan','calidris ruficollis':'rensti','calidris minutilla':'leasan','alle alle':'doveki',
  'stercorarius longicaudus':'lotjae','stercorarius skua':'gresku1','uria lomvia':'thbmur','uria aalge':'commur',
  'xema sabini':'sabgul','chroicocephalus cirrocephalus':'grhgul','leucophaeus atricilla':'laugul','leucophaeus pipixcan':'fragul',
  'ichthyaetus ichthyaetus':'palgul1','larus delawarensis':'ribgul','larus hyperboreus':'glagul','sterna paradisaea':'arcter',
  'thalasseus albididorsalis':'royter2','onychoprion fuscatus':'sooter1','sterna dougallii':'roster','rhodostethia rosea':'rosgul',
  'pagophila eburnea':'ivogul','chroicocephalus philadelphia':'bongul','larus vegae':'veggul1','larus glaucoides':'icegul',
  'elanus caeruleus':'bkwkit1','gyps rueppelli':'ruegri1','clanga pomarina':'leseag1','clanga clanga':'grseag1',
  'aquila nipalensis':'steeag1','aquila heliaca':'impeag1','tachyspiza brevipes':'levspa1','haliaeetus albicilla':'whteag',
  'buteo lagopus':'rolhaw','buteo rufinus':'lolbuz1','buteo jamaicensis':'rethaw','falco cherrug':'sakfal1',
  'falco concolor':'soofal1','pernis ptilorhynchus':'orhbu1','aquila rapax':'taweag1','aquila adalberti':'spaeag1',
  'falco amurensis':'amufal1','strix uralensis':'uraowl1','amazona aestiva':'tufama1','coccyzus americanus':'yebcuc',
  'coccyzus erythropthalmus':'bkbcuc','caprimulgus ruficollis':'rennig1','caprimulgus aegyptius':'egynig1','apus caffer':'whrswi1',
  'apus pacificus':'fotswi','apus affinis':'litswi1','ceryle rudis':'piekin1','merops persicus':'bcbeat1',
  'ammomanes cinctura':'batlar1','eremophila alpestris':'horlar','alaemon alaudipes':'gholar1','alauda leucoptera':'whwlar1',
  'melanocorypha bimaculata':'bimlar1','melanocorypha yeltoniensis':'blklar1','chersophilus duponti':'duplar1','alaudala heinei':'turstl1',
  'motacilla tschutschensis':'eaywag','motacilla citreola':'citwag','anthus godlewskii':'blypip1','anthus hodgsoni':'olbpip',
  'anthus rubescens':'amepip','anthus petrosus':'rocpip1','prunella atrogularis':'bltacc1','prunella montanella':'sibacc',
  'anthus japonicus':'sibpip1','bombycilla garrulus':'bohwax','vireo olivaceus':'reevir1','turdus obscurus':'eyethr',
  'luscinia luscinia':'thrnig1','tarsiger cyanurus':'refblu','phoenicurus moussieri':'moured1','saxicola maurus':'sibsto1',
  'saxicola stejnegeri':'amusto1','oenanthe isabellina':'isawhe1','oenanthe deserti':'deswhe1','oenanthe seebohmi':'atwhea1',
  'oenanthe leucopyga':'whcwhe1','ficedula parva':'rebfly','ficedula semitorquata':'semfly1','ficedula speculigera':'atlfly1',
  'zoothera aurea':'whithr1','catharus ustulatus':'swathr','catharus minimus':'gycthr','catharus guttatus':'herthr',
  'geokichla sibirica':'sibthr1','turdus ruficollis':'retthr1','turdus atrogularis':'bltthr1','turdus naumanni':'nauthr1',
  'turdus eunomus':'dusthr2','calliope calliope':'sibrub','ficedula mugimaki':'mugfly','saxicola caprata':'piebus1',
  'oenanthe monacha':'hoowhe1','oenanthe pleschanka':'piewhe1','acrocephalus paludicola':'aquwar1','acrocephalus agricola':'padwar1',
  'iduna opaca':'weowar1','curruca nisoria':'barwar1','curruca crassirostris':'eaowar2','curruca iberiae':'wesubw1',
  'curruca ruppeli':'ruewar1','curruca deserti':'afrdew1','phylloscopus inornatus':'yebwar3','phylloscopus humei':'humwar1',
  'phylloscopus proregulus':'palwar5','phylloscopus schwarzi':'radwar1','phylloscopus fuscatus':'duswar','phylloscopus trochiloides':'grewar3',
  'phylloscopus orientalis':'eabwar1','phylloscopus ibericus':'ibechi1','hippolais olivetorum':'oliwar1','iduna caligata':'boowar1',
  'acrocephalus dumetorum':'blrwar1','locustella fluviatilis':'rivwar1','phylloscopus borealis':'arcwar1','curruca nana':'asdew1',
  'curruca deserticola':'triwar1','curruca mystacea':'menwar1','curruca melanothorax':'cypwar1','leiothrix lutea':'reblei',
  'suthora webbiana':'vitpar1','suthora alphonsiana':'astpar1','cyanistes teneriffae':'afbtit2','poecile lugubris':'somtit3',
  'lanius meridionalis':'ibegsh1','lanius isabellinus':'isashr1','lanius phoenicuroides':'retshr1','lanius cristatus':'brnshr',
  'lanius nubicus':'masshr1','corvus ruficollis':'brnrav1','acridotheres tristis':'commyn','euodice malabarica':'indsil',
  'amandava amandava':'redava','fringilla spodiogenys':'afrcha1','linaria flavirostris':'twite1','pinicola enucleator':'pingro',
  'loxia leucoptera':'whwcro','loxia pytyopsittacus':'parcro2','emberiza leucocephalos':'pinbun','emberiza rustica':'rusbun',
  'emberiza pusilla':'litbun','emberiza aureola':'yebbun1','emberiza spodocephala':'bkfbun2','emberiza pallasi':'palbun',
  'plectrophenax nivalis':'snobun','calcarius lapponicus':'laplon','emberiza bruniceps':'rehbun1','emberiza caesia':'crebun1',
  'dolichonyx oryzivorus':'boboli','streptopelia orientalis':'ortdov','spilopelia senegalensis':'laudov1'
};

/**
 * Sinonimi tassonomici (AviList / IOC / eBird) per matching 100% di sticker e CSV
 */
const SCI_ALIASES = {
  'alopochen aegyptiaca': ['alopochen aegyptiacus'],
  'bubulcus ibis': ['ardea ibis', 'bubulcus coromandus'],
  'ardea brachyrhyncha': ['ardea intermedia'],
  'botaurus eurhythmus': ['ixobrychus eurhythmus'],
  'charadrius dubius': ['thinornis dubius'],
  'charadrius alexandrinus': ['anarhynchus alexandrinus'],
  'charadrius morinellus': ['eudromias morinellus'],
  'anarhynchus atrifrons': ['charadrius atrifrons', 'charadrius mongolus'],
  'anarhynchus leschenaultii': ['charadrius leschenaultii'],
  'anarhynchus asiaticus': ['charadrius asiaticus'],
  'accipiter gentilis': ['astur gentilis'],
  'corvus cornix': ['corvus corone cornix'],
  'acanthis cabaret': ['acanthis flammea', 'carduelis cabaret', 'carduelis flammea'],
  'emberiza schoeniclus': ['schoeniclus schoeniclus'],
  'emberiza melanocephala': ['granativora melanocephala'],
  'muscicapa tyrrhenica': ['muscicapa striata'],
  'curruca cantillans': ['sylvia cantillans'],
  'curruca melanocephala': ['sylvia melanocephala'],
  'curruca curruca': ['sylvia curruca'],
  'curruca hortensis': ['sylvia hortensis'],
  'curruca communis': ['sylvia communis'],
  'curruca undata': ['sylvia undata'],
  'curruca sarda': ['sylvia sarda'],
  'curruca conspicillata': ['sylvia conspicillata'],
  'curruca subalpina': ['sylvia subalpina'],
  'mareca strepera': ['anas strepera'],
  'mareca penelope': ['anas penelope'],
  'mareca americana': ['anas americana'],
  'spatula querquedula': ['anas querquedula'],
  'spatula clypeata': ['anas clypeata'],
  'spatula discors': ['anas discors'],
  'sibirionetta formosa': ['anas formosa'],
  'zapornia parva': ['porzana parva'],
  'zapornia pusilla': ['porzana pusilla'],
  'paragallinula angulata': ['gallinula angulata'],
  'aenigmatolimnas marginalis': ['amaurornis marginalis'],
  'grus virgo': ['anthropoides virgo'],
  'pternistis erckelii': ['francolinus erckelii'],
  'microcarbo pygmaeus': ['phalacrocorax pygmaeus'],
  'gulosus aristotelis': ['phalacrocorax aristotelis'],
  'ardenna gravis': ['puffinus gravis'],
  'ardenna grisea': ['puffinus griseus'],
  'puffinus baroli': ['puffinus lherminieri', 'puffinus assimilis'],
  'chroicocephalus ridibundus': ['larus ridibundus'],
  'chroicocephalus genei': ['larus genei'],
  'chroicocephalus cirrocephalus': ['larus cirrocephalus'],
  'chroicocephalus philadelphia': ['larus philadelphia'],
  'hydrocoloeus minutus': ['larus minutus'],
  'ichthyaetus melanocephalus': ['larus melanocephalus'],
  'ichthyaetus audouinii': ['larus audouinii'],
  'ichthyaetus ichthyaetus': ['larus ichthyaetus'],
  'leucophaeus atricilla': ['larus atricilla'],
  'leucophaeus pipixcan': ['larus pipixcan'],
  'sternula albifrons': ['sterna albifrons'],
  'gelochelidon nilotica': ['sterna nilotica'],
  'hydroprogne caspia': ['sterna caspia'],
  'thalasseus sandvicensis': ['sterna sandvicensis'],
  'thalasseus bengalensis': ['sterna bengalensis'],
  'thalasseus albididorsalis': ['thalasseus maximus', 'sterna maxima'],
  'onychoprion fuscatus': ['sterna fuscata'],
  'stercorarius skua': ['catharacta skua'],
  'calidris pugnax': ['philomachus pugnax'],
  'calidris falcinellus': ['limicola falcinellus'],
  'calidris subruficollis': ['tryngites subruficollis'],
  'tringa semipalmata': ['tringa inornata', 'catoptrophorus semipalmatus'],
  'clanga pomarina': ['aquila pomarina'],
  'clanga clanga': ['aquila clanga'],
  'coloeus monedula': ['corvus monedula'],
  'chloris chloris': ['carduelis chloris'],
  'spinus spinus': ['carduelis spinus'],
  'linaria cannabina': ['carduelis cannabina'],
  'linaria flavirostris': ['carduelis flavirostris'],
  'carduelis citrinella': ['serinus citrinella'],
  'carduelis corsicana': ['serinus corsicanus'],
  'euodice malabarica': ['lonchura malabarica'],
  'emberiza calandra': ['miliaria calandra'],
  'aquila fasciata': ['hieraaetus fasciatus'],
  'iduna pallida': ['hippolais pallida'],
  'iduna opaca': ['hippolais opaca'],
  'iduna caligata': ['hippolais caligata'],
  'tachyspiza brevipes': ['accipiter brevipes'],
  'suthora webbiana': ['sinosuthora webbiana'],
  'suthora alphonsiana': ['sinosuthora alphonsiana'],
  'cyanistes teneriffae': ['parus teneriffae'],
  'poecile lugubris': ['parus lugubris'],
  'poecile palustris': ['parus palustris'],
  'poecile montanus': ['parus montanus'],
  'lophophanes cristatus': ['parus cristatus'],
  'periparus ater': ['parus ater'],
  'anthus japonicus': ['anthus rubescens'],
  'saxicola stejnegeri': ['saxicola maurus'],
  'calliope calliope': ['luscinia calliope'],
  'geokichla sibirica': ['zoothera sibirica'],
  'zoothera aurea': ['zoothera dauma'],
  'curruca nisoria': ['sylvia nisoria'],
  'curruca crassirostris': ['sylvia crassirostris'],
  'curruca iberiae': ['sylvia iberiae', 'curruca cantillans'],
  'curruca ruppeli': ['sylvia ruppeli', 'curruca rueppelli'],
  'curruca deserti': ['sylvia deserti'],
  'curruca nana': ['sylvia nana'],
  'curruca deserticola': ['sylvia deserticola'],
  'curruca mystacea': ['sylvia mystacea'],
  'curruca melanothorax': ['sylvia melanothorax'],
  'spilopelia senegalensis': ['streptopelia senegalensis']
};

/**
 * ============================================================================
 * 1D. TAGLIE (CM) & DEX ENTRY PER TUTTE LE 337 SPECIE NAZIONALI (#001-#337)
 * ============================================================================
 */
const DEX_META_BY_ID = {
  1: ['140-160', "Le sue ali producono un sibilo ritmico udibile a centinaia di metri. Difende il nido soffiando e inarcando le piume."],
  2: ['75-90', "È l'antenata selvatica di quasi tutte le oche domestiche. I nuclei familiari restano uniti per tutto l'inverno."],
  3: ['63-73', "Molto territoriale, nidifica spesso nei vecchi nidi di rapaci sugli alberi. Gli antichi Egizi la consideravano sacra."],
  4: ['55-65', "Nidifica al buio dentro vecchie tane di volpe o coniglio. I piccoli di più covate si riuniscono in asili nido giganti."],
  5: ['46-56', "Spesso ruba le alghe affioranti dal becco delle folaghe. Il maschio sfoggia un piumaggio grigio cesellato come un merletto."],
  6: ['42-50', "Il maschio emette un fischio limpido che si sente a grande distanza. Bruca l'erba sui prati umidi quasi come una piccola oca."],
  7: ['50-60', "È l'anatra più diffusa dell'emisfero nord. In estate il maschio perde la testa verde e diventa mimetico come la femmina."],
  8: ['51-62', "Elegante e slanciata, ha timoniere centrali affilate come uno spillo. Migra per migliaia di chilometri con volo rapidissimo."],
  9: ['37-41', "È l'unica anatra europea che migra quasi interamente nell'Africa subsahariana. Il maschio emette un crepitio simile a una raganella."],
  10: ['44-52', "Il suo becco a spatola ha lamelle fittissime per filtrare il plancton. Spesso nuota in cerchio creando vortici per smuovere il cibo."],
  11: ['34-38', "La più piccola anatra europea, capace di decollare quasi in verticale. I suoi stormi virano all'unisono come limicoli."],
  12: ['53-57', "Il maschio in amore ha la testa gonfia color ruggine e il becco rosso corallo. Offre alghe alla femmina durante il corteggiamento."],
  13: ['42-49', "Anatra tuffatrice che raggiunge oltre due metri di profondità per strappare piante acquatiche. Ha un profilo della testa triangolare."],
  14: ['38-42', "Timida e legata ai canneti fitti, spicca per l'iride bianco perla del maschio. Un tempo comunissima, oggi è un piccolo gioiello raro."],
  15: ['40-47', "Il maschio sfoggia un ciuffo pendente sulla nuca e fianchi bianco puro. Si tuffa senza sosta per catturare cozze d'acqua dolce."],
  16: ['40-48', "Nidifica nelle cavità dei vecchi alberi; i pulcini si lanciano nel vuoto appena nati. Le ali in volo producono un fischio metallico."],
  17: ['38-44', "Il maschio sembra dipinto a china bianca e nera, soprannominato 'anatra panda'. Cattura piccoli pesci con il becco uncinato."],
  18: ['58-68', "Il suo becco seghettato trattiene i pesci più scivolosi. Le madri trasportano spesso i pulcini sulla schiena nuotando."],
  19: ['52-58', "Ha una cresta spettinata e un becco sottile con bordi dentellati. In volo è tra le anatre più veloci al mondo."],
  20: ['58-73', "Nidifica nei laghi della tundra e sverna nei grandi laghi alpini. Le zampe arretrate la rendono goffa a terra ma un siluro sott'acqua."],
  21: ['23-29', "Quando percepisce un pericolo si immerge verticalmente sparendo senza increspare l'acqua. Il suo richiamo è un trillo acuto e vibrante."],
  22: ['46-51', "Esegue una celebre danza nuziale speculare offrendo alghe al partner. Ingoia le proprie piume per proteggere lo stomaco dalle lische."],
  23: ['28-34', "In abito nuziale sfoggia ciuffi dorati ai lati della testa e occhi rosso rubino. È molto sociale e nidifica spesso in colonie."],
  24: ['69-81', "Immobile col becco al cielo, ondeggia col vento confondendosi tra le canne. Il suo canto cupo si sente fino a 5 chilometri."],
  25: ['33-38', "L'airone più piccolo d'Europa, agile come un passeriforme sugli steli di canna. Caccia al crepuscolo camminando sospeso sull'acqua."],
  26: ['58-65', "Attiva soprattutto di notte, di giorno dorme in gruppi sugli alberi. Emette un verso roco e breve mentre vola verso i siti di caccia."],
  27: ['40-49', "Posato appare ocra e mimetico, ma in volo si accende di bianco candido. In primavera il becco si tinge di azzurro intenso."],
  28: ['45-52', "Segue trattori e mandrie al pascolo per catturare gli insetti messi in fuga. Ha colonizzato quasi tutti i continenti in un solo secolo."],
  29: ['55-65', "Ha zampe nere e piedi giallo brillante che agita nel fango per spaventare i pesci. Un tempo cacciata per le sue piume nuziali."],
  30: ['85-102', "Elegante e statuaria, caccia immobile attendendo pesci e rane. In primavera il suo becco passa dal giallo acceso al nero."],
  31: ['84-102', "Paziente cacciatore capace di restare pietrificato per minuti prima di colpire a molla. Vola con il collo ripiegato a S."],
  32: ['70-90', "Più snello e schivo del cenerino, vive nascosto nei canneti fitti. Le dita lunghissime gli permettono di camminare sulla vegetazione galleggiante."],
  33: ['95-110', "Sfrutta le correnti termiche per migrare senza quasi battere le ali. Non canta: comunica battendo il becco con un sonoro 'clattering'."],
  34: ['90-105', "A differenza della cugina bianca, evita l'uomo e nidifica nel fitto di foreste solitarie. Il piumaggio nero ha riflessi verdi e purpurei."],
  35: ['65-75', "Originario dell'Africa, ha formato colonie stabili nelle risaie padane. Sonda il fango con il becco ricurvo a caccia di gamberi e rane."],
  36: ['55-65', "Sembra nero da lontano, ma al sole brilla di bronzo, verde e viola metallico. Vola in stormi compatti a collo teso."],
  37: ['80-93', "Falcia l'acqua bassa oscillando il becco a spatola da destra a sinistra. Appena sfiora una preda, le mandibole scattano di riflesso."],
  38: ['77-94', "Le sue piume sono semi-impermeabili per facilitare l'immersione. Per questo dopo la pesca sosta a lungo ad ali spalancate al sole."],
  39: ['45-55', "Piccolo e dalla coda lunga, sembra un cormorano in miniatura dal collo bruno. Negli ultimi decenni è tornato a espandersi nel Nord Italia."],
  40: ['96-119', "Le sue trombe potenti echeggiano nei cieli d'autunno mentre vola in formazioni a V. Esegue spettacolari danze a salti in primavera."],
  41: ['22-28', "Più facile da sentire che da vedere: emette grugniti e strilli simili a un maialino. Il corpo compresso gli consente di sgusciare tra le canne."],
  42: ['19-22', "Nottambulo e segreto, il suo canto primaverile ricorda il colpo secco di una frusta ripetuto ritmicamente per tutta la notte."],
  43: ['17-19', "Minuscolo rallide che corre agilmente sulle foglie di ninfea. Il maschio ha il petto grigio-azzurro e la base del becco rossa."],
  44: ['30-38', "Nuota dondolando la testa a ogni bracciata e mostrando il sottocoda bianco. I giovani della prima covata aiutano i genitori a crescere i fratelli."],
  45: ['36-42', "Ha una placca frontale bianca e dita lobate invece che palmate. Molto litigiosa, combatte i rivali scalciando all'indietro sull'acqua."],
  46: ['33-36', "Possiede le zampe più lunghe al mondo in proporzione al corpo. Cammina in acque più profonde di qualsiasi altro limicolo simile."],
  47: ['42-45', "Il suo becco sottile incurvato all'insù sfiora il fango come una falce. Il piumaggio bianco e nero è il simbolo della conservazione delle zone umide."],
  48: ['40-44', "Attivo al crepuscolo, ha enormi occhi gialli da rettile e piumaggio color ghiaia. Se disturbato, si appiattisce a terra diventando invisibile."],
  49: ['28-31', "Sfoggia una cresta lunga e arricciata e ali larghe dalle punte arrotondate. In primavera esegue acrobazie aeree emettendo miagolii metallici."],
  50: ['26-29', "D'estate ha dorso dorato e ventre nero corvino; d'inverno forma stormi nei campi arati. Emette un fischio malinconico e puro."],
  51: ['27-30', "Nidifica nella tundra artica e si riconosce subito in volo per le ascelle nere. Più robusto del piviere dorato, ama le distese fangose."],
  52: ['14-15', "Riconoscibile per il netto anello oculare giallo vivo. Depone le uova direttamente sulla ghiaia nuda dove i pulcini sembrano sassi."],
  53: ['17-19', "Corre a scatti brevi, si ferma e becca il terreno. Se un predatore si avvicina al nido, finge di avere un'ala spezzata per attirarlo lontano."],
  54: ['20-22', "I ruoli sono invertiti: la femmina è più colorata, corteggia il maschio e lascia a lui la cova. Estremamente confidente sulle creste alpine."],
  55: ['40-46', "Usa il robusto becco arancione come un cuneo per forzare cozze e molluschi. È tra i pochissimi limicoli che porta il cibo direttamente ai pulcini."],
  56: ['25-27', "In picchiata fa vibrare le penne esterne della coda producendo un belato simile a una capra. Si alza all'ultimo istante con volo a zig-zag."],
  57: ['17-19', "Così confidente nel suo mimetismo che decolla quasi sotto gli scarponi, senza emettere alcun verso. Si dondola ritmicamente sul posto mentre mangia."],
  58: ['33-38', "I suoi occhi posizionati lateralmente le garantiscono una visione a 360 gradi. Sonda il terriccio umido dei boschi grazie alla punta flessibile del becco."],
  59: ['36-44', "In volo mostra una fascia alare bianca netta e la coda nera. Attraversa il Sahara senza scalo durante le migrazioni."],
  60: ['50-60', "Il più grande limicolo europeo, armato di un lungo becco ricurvo per estrarre lombrichi e granchi. Il suo richiamo flautato è inconfondibile."],
  61: ['40-46', "Simile al chiurlo maggiore ma più piccolo e con una striscia chiara sulla corona. Il suo verso è un trillo rapido composto da sette note identiche."],
  62: ['29-32', "In estate diventa completamente nero fuliggine punteggiato di bianco. Spesso nuota in acque fonde immergendo tutta la testa per pescare."],
  63: ['27-29', "Soprannominata 'sentinella delle paludi', lancia un allarme squillante al minimo pericolo. In volo sfoggia un ampio bordo posteriore bianco sulle ali."],
  64: ['22-25', "Sembra una pantana in miniatura, con zampe lunghissime e becco sottile come un ago. Si nutre beccando rapidamente la superficie dell'acqua."],
  65: ['30-34', "Ha un becco robusto leggermente rivolto all'insù e zampe verdastre. Spesso corre nell'acqua bassa spingendo il becco aperto davanti a sé."],
  66: ['21-24', "Solitario e scontroso, frequenta fossi boscati e canali stretti. Invece di nidificare a terra, sfrutta vecchi nidi di tordi sugli alberi."],
  67: ['19-21', "Amato dalle risaie durante i passi primaverili, ha un sopracciglio bianco molto marcato. Come il culbianco, spesso nidifica sui rami."],
  68: ['19-21', "Dondola continuamente la parte posteriore del corpo camminando lungo i greti. Vola radente all'acqua con battiti rigidi e planate ad ali arcuate."],
  69: ['21-25', "Usa il becco corto e robusto come una leva per ribaltare sassi, conchiglie e alghe in cerca di piccoli crostacei nascosti."],
  70: ['16-20', "Forma stormi sincronizzati che lampeggiano di bianco e bruno virando all'unisono. In estate sfoggia una vistosa macchia nera sul ventre."],
  71: ['20-21', "Corre freneticamente avanti e indietro sulla battigia inseguendo il ritiro delle onde. Le sue zampe si muovono così in fretta da sembrare rotelle."],
  72: ['12-14', "Uno dei limicoli più piccoli del mondo, non più grande di un passero. Percorre oltre diecimila chilometri dalla tundra artica all'Africa."],
  73: ['13-15', "Più schivo del gambecchio comune, ha zampe giallastre e timoniere esterne bianche. Spesso si alza verticalmente emettendo un trillo sottile."],
  74: ['18-23', "In estate il maschio si tinge di un intenso rosso mattone. Ha il becco curvo verso il basso e il groppone bianco candido."],
  75: ['20-32', "In primavera i maschi sviluppano collari di piume tutti diversi tra loro e si sfidano in arene rituali senza emettere quasi alcun suono."],
  76: ['35-39', "In estate la testa diventa color cioccolato, mentre d'inverno resta solo una macchietta dietro l'occhio. Frequenta parchi, campi arati e laghi."],
  77: ['25-27', "Il gabbiano più piccolo del mondo, leggero e aggraziato come una sterna. Caccia insetti a pelo d'acqua mostrando il sottoala scuro."],
  78: ['36-38', "Ha un cappuccio nero corvino estivo con palpebre bianche molto marcate e ali interamente bianche in punta. Segue gli aratri nei campi."],
  79: ['40-46', "Più piccolo e dall'espressione dolce rispetto al gabbiano reale, ha becco verde-giallastro senza macchia rossa. Sverna sui grandi laghi."],
  80: ['55-67', "Opportunista e intelligente, domina sia le coste sia i tetti delle grandi città. Ha zampe giallo acceso e un robusto becco con macchia rossa."],
  81: ['56-68', "Slanciato, con testa piccola, fronte sfuggente e occhio scuro a mandorla. Migra dalle steppe del Mar Nero fino ai laghi lombardi."],
  82: ['52-64', "Spicca tra gli altri grandi gabbiani per il dorso grigio ardesia scuro e le zampe gialle. È un grande migratore a lunga distanza."],
  83: ['31-35', "Elegante 'rondine di mare' che si tuffa a piombo dall'alto per catturare piccoli pesci. Difende il nido picchiando senza paura sugli intrusi."],
  84: ['22-24', "Minuscola e frenetica, resta sospesa in aria a fare lo 'spirito santo' prima di tuffarsi. Nidifica sui greti ghiaiosi dei grandi fiumi."],
  85: ['23-25', "Sfoggia guance bianche contrastanti con il cappuccio nero e il ventre grigio. Costruisce nidi galleggianti sulle foglie di ninfee e castagne d'acqua."],
  86: ['22-24', "In primavera è quasi interamente nero fuliggine. Sfiora l'acqua in volo leggero per afferrare libellule e insetti senza quasi mai tuffarsi."],
  87: ['20-23', "In abito nuziale combina corpo nero, copritrici alari bianche e zampe rosse. Migra dalle steppe asiatiche fino all'Africa tropicale."],
  88: ['52-60', "Scava con le zampe i nidi sotterranei di vespe e calabroni per divorarne le larve. Le piume fitte a squame sul volto lo proteggono dalle punture."],
  89: ['100-115', "Si nutre quasi esclusivamente di ossa, che lascia cadere sulle rocce dall'alto per spezzarle. Si tinge il petto di ruggine bagnandosi in acque ferruginose."],
  90: ['95-110', "Sfrutta le correnti ascensionali per planare per ore senza battere le ali. Un singolo individuo che scende su una carcassa richiama l'intero stormo."],
  91: ['62-69', "Specializzato nella caccia ai serpenti, che ingoia interi partendo dalla testa. Si libra immobile nel vento scrutando le radure assolate."],
  92: ['80-93', "Signora delle pareti alpine, caccia marmotte, lepri e camosci con picchiate fulminee. Una coppia mantiene enormi nidi di rami per decenni."],
  93: ['42-51', "Piccola aquila agile dai fianchi piumati fino alle dita, presente in fase chiara o scura. Mostra sempre due piccoli 'fari' bianchi sulle spalle."],
  94: ['48-56', "Pattuglia i canneti volando basso ad ali tenute a V per sorprendere uccelli e rane. Il maschio passa la preda alla femmina direttamente in volo."],
  95: ['44-52', "Il maschio è grigio perla con punte alari nere, soprannominato 'fantasma grigio'. Sverna nelle campagne aperte radunandosi in dormitori comuni a terra."],
  96: ['40-48', "Elegante e slanciata, ha ali strette con punte nere a cuneo. Compie migrazioni spettacolari dalle steppe asiatiche all'Africa."],
  97: ['39-47', "La più leggera e acrobatica delle albanelle, nidifica spesso nei campi di grano. Rischia purtroppo la distruzione del nido durante la mietitura."],
  98: ['49-64', "Predatore esplosivo dei boschi fitti, insegue le prede slalomando tra i tronchi a tutta velocità. Le femmine sono nettamente più grandi dei maschi."],
  99: ['29-41', "Caccia piccoli passeriformi con attacchi a sorpresa radenti a siepi e giardini. Ha dita lunghissime perfette per afferrare uccelli in volo."],
  100: ['55-60', "Riconoscibile per la coda leggermente forcuta, ama pescare in superficie su laghi e fiumi. È un maestro nel rubare cibo ad altri uccelli."],
  101: ['60-66', "Sfoggia una lunga coda profondamente forcuta color ruggine che usa come timone. Raccoglie spesso pezzi di carta o stoffa per decorare il nido."],
  102: ['51-57', "Il rapace diurno più comune d'Italia, spesso immobile sui pali ai bordi delle autostrade. Il suo verso è un miagolio prolungato."],
  103: ['55-58', "Si tuffa in acqua a zampe tese per catturare pesci, che poi trasporta in volo allineati come siluri. Ha un dito esterno reversibile per una presa ferrea."],
  104: ['32-35', "Resta immobile a mezz'aria battendo velocemente le ali ('spirito santo'). Vede le tracce di urina dei roditori grazie alla sensibilità ai raggi UV."],
  105: ['28-31', "Caccia libellule e grossi insetti in gruppo, spesso appollaiato sui fili elettrici. Il maschio è grigio ardesia con 'calzoni' rosso mattone."],
  106: ['26-33', "Il falco più piccolo d'Europa, compatto e fulmineo. Insegue allodole e pispole volando rasoterra per chilometri."],
  107: ['30-36', "Così veloce e agile da catturare rondini e libellule direttamente in volo, mangiando gli insetti tra gli artigli mentre plana."],
  108: ['38-51', "L'animale più veloce del pianeta: in picchiata supera i 320 km/h per colpire la preda in volo. Oggi nidifica anche sui grattacieli cittadini."],
  109: ['33-39', "Il disco facciale a forma di cuore convoglia i suoni alle orecchie asimmetriche, permettendogli di cacciare topi nel buio assoluto."],
  110: ['19-20', "Piccolo gufo migratore famoso per il suo 'chiù' sonar ripetuto nelle notti estive. Se scoperto di giorno, si assottiglia imitando un ramo secco."],
  111: ['21-23', "Attiva anche di giorno, osserva il mondo da tetti e pali dondolando su e giù quando è incuriosita. Era il simbolo della dea Atena."],
  112: ['37-39', "È sua la classica voce spettrale dei film horror notturni. Caccia silenziosamente nei boschi maturi ed è estremamente fedele al proprio territorio."],
  113: ['24-26', "Schivo abitante delle foreste alpine di conifere, usa vecchie cavità di picchio nero. Il suo cranio è asimmetrico per una localizzazione sonora perfetta."],
  114: ['15-19', "Il rapace notturno più piccolo d'Europa, ma feroce cacciatore anche di giorno. Accumula prede nelle cavità degli alberi come dispensa invernale."],
  115: ['35-37', "I suoi lunghi ciuffi auricolari non sono orecchie, ma piume espressive. In inverno forma dormitori comuni con decine di individui sugli stessi alberi."],
  116: ['37-39', "Uno dei gufi più diurni, pattuglia brughiere e paludi con volo elastico e silenzioso. Nidifica direttamente a terra tra l'erba alta."],
  117: ['60-75', "Il più grande rapace notturno europeo, con occhi arancioni ipnotici. Preda ricci, lepri e persino altri rapaci notturni."],
  118: ['35-37', "Elusivo abitatore dei boschi misti montani, si invola con un frullo fragoroso. Il maschio emette un fischio sottile e acutissimo."],
  119: ['33-35', "Cambia abito con le stagioni: grigio-roccia in estate, bianco neve puro in inverno. Le zampe piumate fungono da ciaspole naturali."],
  120: ['40-55', "All'alba primaverile i maschi si sfidano sulla neve in arene ('lek') gonfiando le caruncole rosse e aprendo la coda a forma di lira."],
  121: ['60-87', "Gigante delle foreste mature di conifere. In amore il maschio emette uno schiocco simile a un tappo di spumante seguito da un arrotio metallico."],
  122: ['32-34', "Preferisce correre velocemente sul terreno piuttosto che volare. Ha una collana nera sfumata a gocce sui lati del collo."],
  123: ['32-35', "Vive sui versanti alpini assolati e sassosi. A differenza della pernice rossa, ha una gola bianca netta bordata da un collare nero pulito."],
  124: ['53-89', "Introdotto dall'Asia fin dall'antichità, il maschio sfoggia una lunga coda e colori iridescenti. Dorme sugli alberi ma passa la giornata a terra."],
  125: ['16-18', "L'unico galliforme europeo vero migratore a lunga distanza. Quasi invisibile tra il grano, si tradisce col suo ritmico 'quag-li-rà'."],
  126: ['31-34', "Dotato di una bussola magnetica naturale per orientarsi a centinaia di chilometri. Nutre i pulcini con il 'latte di gozzo', ricco di proteine."],
  127: ['32-34', "Più piccolo e compatto del colombaccio, privo di macchie bianche sul collo. Nidifica quasi esclusivamente nelle cavità degli alberi, spesso di picchio nero."],
  128: ['40-42', "Il più grande colombo europeo, riconoscibile per la macchia bianca sul collo e la barra sulle ali. Decolla battendo rumorosamente le ali."],
  129: ['31-33', "Nel Novecento ha conquistato tutta l'Europa partendo dai Balcani in pochi decenni. Il suo canto ripetitivo a tre sillabe riempie città e paesi."],
  130: ['26-28', "Delicata migratrice dalle ali squamate di ruggine, il cui tubare estivo ricorda le fusa di un gatto. Purtroppo è in forte declino in Europa."],
  131: ['38-42', "Pappagallo afro-asiatico ormai stabilito nei parchi cittadini. Vola in stormi chiassosi verdi brillante e dorme in grandi dormitori rumorosi."],
  132: ['28-30', "È l'unico pappagallo che costruisce giganteschi nidi condominiali di rametti sugli alberi o sui tralicci, con ingressi separati per ogni coppia."],
  133: ['32-34', "Parassita di cova: depone le uova nei nidi di piccoli passeriformi. Appena schiuso, il pulcino spinge fuori dal nido le uova dei fratellastri."],
  134: ['26-28', "Caccia falene al crepuscolo con bocca spalancata e volo silenzioso. Di giorno dorme appollaiato lungo il ramo, indistinguibile dalla corteccia."],
  135: ['16-17', "Passa quasi l'intera vita in aria: mangia, si accoppia e dorme in volo per dieci mesi di fila senza mai posarsi a terra."],
  136: ['16-17', "Quasi identico al rondone comune, ma color caffè-latte con gola bianca più estesa. Resta in Italia molto più a lungo, spesso fino a novembre."],
  137: ['20-22', "Il più grande rondone europeo, dal ventre bianco candido. Studi con geolocalizzatori hanno provato che può volare ininterrottamente per oltre 200 giorni."],
  138: ['16-17', "Freccia turchese e arancione che si tuffa a capofitto nei corsi d'acqua limpidi. Scava tunnel profondi fino a un metro negli argini sabbiosi."],
  139: ['27-29', "Coloratissimo mangiatore di api e vespe: prima di ingoiarle, le sbatte su un ramo per togliere il pungiglione. Nidifica in colonie su pareti sabbiose."],
  140: ['26-28', "Alza la cresta a ventaglio quando si posa o si allarma. I pulcini nel nido si difendono spruzzando un liquido dal pessimo odore contro i predatori."],
  141: ['16-17', "Unico picchio europeo migratore, ama nutrirsi di formiche a terra. Se minacciato nel nido, ruota il collo di 180 gradi sibilando come un serpente."],
  142: ['31-33', "Il suo richiamo sembra una risata sonora che riecheggia nei parchi. Passa molto tempo a terra sondando i formicai con la lingua appiccicosa."],
  143: ['25-26', "Più piccolo e schivo del picchio verde, ha testa grigia e mustacchio sottile. Tambureggia sui tronchi più frequentemente del cugino."],
  144: ['45-47', "Il più grande picchio d'Europa, nero corvino con corona rossa. Le sue enormi cavità scavate nei faggi diventano case per gufi, martore e colombelle."],
  145: ['22-23', "Il tamburellio rapido e secco sui rami morti serve a marcare il territorio. Usa fessure nella corteccia come 'incudini' per aprire pigne e noci."],
  146: ['14-15', "Grande quanto un passero, cerca insetti tra i rametti più alti e sottili. Il suo tamburellio è più lungo e leggero di quello del rosso maggiore."],
  147: ['20-22', "Strettamente legato ai vecchi querceti, ha il vertice rosso fuoco privo di bordo nero. Tambureggia raramente, preferendo un richiamo nasale."],
  148: ['21-22', "Ha solo tre dita per zampa e il maschio sfoggia una corona giallo oro. Scorteccia gli abeti rossi morenti per cibarsi di coleotteri scolitidi."],
  149: ['18-19', "Sale in verticale nel cielo cantando ininterrottamente per diversi minuti prima di planare a terra. Simbolo sonoro delle campagne aperte."],
  150: ['17-19', "Ha una cresta appuntita sempre eretta e preferisce correre sul suolo. Frequenta parcheggi, zone industriali e terreni incolti."],
  151: ['15', "Canta volteggiando alto sopra radure e brughiere con un flauto malinconico e discendente. A differenza dell'allodola, ha una coda molto corta."],
  152: ['13-14', "Piccola allodola color sabbia con due macchiette scure ai lati del collo. Durante il volo territoriale procede con ondulazioni profonde e canto secco."],
  153: ['12', "La più piccola rondine europea, di color bruno terra. Scava gallerie profonde nelle pareti sabbiose dei fiumi formando colonie brulicanti."],
  154: ['14-15', "L'unica rondine che sverna regolarmente in Italia, riparandosi nelle gole rocciose soleggiate. Ha vistose macchie bianche sulle penne della coda."],
  155: ['17-19', "Costruisce nidi a coppa di fango e paglia all'interno di stalle e porticati. Torna spesso nello stesso identico nido dopo aver volato fino al Sudafrica."],
  156: ['16-17', "Sfoggia groppone aranciato e costruisce nidi di fango a forma di fiasco chiuso con tunnel d'ingresso. Vola più lenta e planata della rondine."],
  157: ['12.5', "Bianca sotto e con groppone bianco candido, costruisce nidi chiusi sotto i cornicioni. Può dormire in volo ad alta quota durante la migrazione."],
  158: ['16-17', "Slanciato e color sabbia quasi senza striature, corre velocemente sulle praterie aride ricordando una piccola ballerina."],
  159: ['15', "Canta lanciandosi dalla cima di un albero per poi planare a paracadute ad ali tese fino a un altro posatoio, concludendo con un trillo lento."],
  160: ['14.5', "Piccolo e fittamente striato, ha un'unghia posteriore lunghissima per camminare sull'erba. È uno degli ospiti preferiti dal cuculo."],
  161: ['14-15', "In primavera sfoggia gola e petto rosso ruggine acceso. Durante la migrazione si riconosce subito per il richiamo acuto e prolungato 'psiii'."],
  162: ['16-17', "D'estate nidifica tra i pascoli alpini oltre i 1800 metri col petto rosato; in inverno scende nelle marcite e nelle risaie di pianura."],
  163: ['15-16', "Segue i pascoli e le risaie catturando moscerini. I maschi cambiano il colore della testa a seconda della sottospecie geografica."],
  164: ['18-19', "Elegante e dalla coda lunghissima che agita continuamente, ama i torrenti alpini veloci. Nonostante il nome, ha il ventre giallo limone brillante."],
  165: ['16-19', "Riconoscibile dal piumaggio bianco, grigio e nero e dalla camminata veloce a testa dondolante. In inverno forma dormitori urbani su alberi illuminati."],
  166: ['18', "L'unico passeriforme capace di tuffarsi e camminare sul fondo dei torrenti gelidi controcorrente per catturare larve di insetti."],
  167: ['9-10', "Minuscolo con coda perennemente alzata, possiede uno dei canti più potenti in proporzione alla taglia. Il maschio costruisce più nidi per conquistare la femmina."],
  168: ['13-14.5', "All'apparenza un uccellino timido e modesto, ma ha una vita sociale complessa: spesso una femmina si accoppia con due maschi che collaborano al nido."],
  169: ['18', "Abitante delle vette più alte, scende d'inverno sulle pareti rocciose assolate. Confidente attorno ai rifugi, mostra macchie bianche sulle ali."],
  170: ['12.5-14', "Nonostante l'aria tenera, è ferocemente territoriale: attacca persino un ciuffo di piume rosse se piazzato nel suo giardino. Canta anche d'inverno."],
  171: ['15-16.5', "Modesto nel piumaggio bruno ma celebre per il canto più vario e potente d'Europa, spesso eseguito nel pieno della notte per attirare le compagne."],
  172: ['13-14', "Il maschio sfoggia una bavaglia blu elettrico bordata di ruggine con una stella bianca o rossa al centro. Ottimo imitatore dei canti altrui."],
  173: ['14.5', "Originariamente specie di alta montagna, ha colonizzato tetti, cascine e fabbriche trattandoli come pareti rocciose. Fa vibrare spesso la coda rossa."],
  174: ['14', "Il maschio primaverile è splendido con fronte bianca, gola nera e petto arancio fuoco. Nidifica nelle cavità di vecchi alberi e cassette nido."],
  175: ['19', "Il maschio in estate è inconfondibile con testa blu ardesia, dorso bianco e petto arancione. Vive sulle pietraie montane assolate."],
  176: ['20', "Il maschio è blu cobalto scuro, reso celebre dalla poesia di Leopardi. Ama pareti rocciose a picco, castelli e campanili solitari."],
  177: ['12.5', "Si posa in cima agli steli più alti dei prati montani mostrando un netto sopracciglio bianco. Migra fino alle savane dell'Africa tropicale."],
  178: ['12.5', "Il maschio ha testa nera, collare bianco e petto rossiccio. Il suo richiamo d'allarme suona esattamente come due ciottoli battuti insieme."],
  179: ['14.5-15.5', "Mostra una T nera sulla coda bianca in volo. Compie una delle migrazioni più lunghe al mondo per un piccolo passeriforme, dall'Artico all'Africa."],
  180: ['24-25', "Il maschio nero col becco arancio è il re dei giardini. Il suo canto flautato e melodioso all'alba annuncia la fine dell'inverno."],
  181: ['25.5', "Tordo sociale dal groppone grigio e petto macchiettato. Le colonie si difendono dai corvi bombardando letteralmente i predatori con i propri escrementi."],
  182: ['23', "Ripete ogni frase del suo canto melodioso due o tre volte. Usa una pietra fissa come incudine per spaccare i gusci delle chiocciole."],
  183: ['21', "Riconoscibile dal sopracciglio crema e dai fianchi rosso mattone visibili in volo. Migra di notte emettendo un sottile 'tsiii' udibile dalle città."],
  184: ['27', "Il tordo più grande e fiero, ama le bacche di vischio di cui diffonde i semi. Difende il proprio albero carico di bacche da chiunque si avvicini."],
  185: ['24', "Cugino alpino del merlo, riconoscibile per la mezzaluna bianca sul petto. Vive al limite superiore dei boschi di larici e pini."],
  186: ['13-14', "Quasi impossibile da vedere nel folto dei rovi, ma esplode all'improvviso in un canto brevissimo, potente e metallico che fa sobbalzare."],
  187: ['10', "Minuscolo abitante dei campi di grano, esegue voli ondulati emettendo uno 'zip' ritmico a ogni salita. Cuce il nido a fiasco con ragnatele."],
  188: ['12.5-13.5', "Il suo canto è un ronzio meccanico e continuo identico a quello di una cavalletta o di un mulinello da pesca, eseguito al crepuscolo."],
  189: ['14', "Vive nei canneti fitti dove emette un ronzio basso e vibrante, più grave e breve di quello del forapaglie macchiettato."],
  190: ['12-13', "Si distingue per il larghissimo sopracciglio bianco squadrato e la corona scura. A differenza di altri cannaioli, trascorre l'inverno nei canneti italiani."],
  191: ['11.5-13', "Maschio instancabile che improvvisa canti complessi pieni di imitazioni, lanciandosi spesso in brevi voli a paracadute sopra i canneti."],
  192: ['13', "Uno dei migliori imitatori del mondo animale: un solo maschio può incorporare nel suo canto i versi di oltre 70 specie europee e africane."],
  193: ['12.5-14', "Intreccia il suo nido a coppa profonda attorno a tre o quattro steli verticali di canna palustre. È la vittima principale del cuculo in Europa."],
  194: ['19-20', "Gigante tra le cannaiole, dal canto gracchiante e potentissimo ('karra-karra-krik-krik'). Si aggrappa lateralmente alle canne più robuste."],
  195: ['12.5-13.5', "Dal ventre giallo limone, canta freneticamente dalle siepi assolate imitando altri uccelli. Rizza le piume della corona quando è eccitato."],
  196: ['12.5-14', "Cugino nordico del canapino comune, con ali più lunghe e pannello alare chiaro. Il suo canto è ricco di suoni nasali e imitazioni perfette."],
  197: ['13.5-15', "Il maschio porta una calotta nera, la femmina bruno-rossiccia. Ha un canto flautato cristallino e d'inverno visita spesso le mangiatoie."],
  198: ['13-14.5', "Piumaggio grigio-bruno del tutto privo di segni distintivi, ma compensa con un gorgheggio continuo, dolce e velocissimo dal fitto delle fronde."],
  199: ['11.5-13.5', "Mascherina scura sulle guance e gola bianco neve. Il suo canto tipico è un sonaglio secco e ritmico, simile al rumore di piccole perline."],
  200: ['15-16', "Grande silvide dalla testa scura e occhio bianco penetrante. Il suo canto è ricco e melodioso, quasi simile a quello di un merlo in miniatura."],
  201: ['13-15', "Gola bianca gonfia e ali dai bordi ruggine. Il maschio si lancia in brevi voli danzanti sopra i rovi emettendo un canto gracchiante."],
  202: ['12-13', "Il maschio sfoggia petto rosso mattone, testa grigio-blu e un netto mustacchio bianco. Abita pendii aridi e macchie assolate."],
  203: ['13-14', "Inconfondibile per il cappuccio nero corvino e l'anello oculare rosso vivo. Borbotta instancabilmente tra i cespugli mediterranei."],
  204: ['11-12', "Biancastro sotto con groppone verde-giallo, predilige i pendii boscati caldi. Il suo canto è un trillo metallico breve e monotono."],
  205: ['11-12.5', "Il suo canto accelera progressivamente fino a sembrare una moneta che gira su un tavolo di marmo prima di fermarsi."],
  206: ['10-12', "Il suo nome inglese riproduce perfettamente il suo canto ritmico 'cif-ciaf'. Agita continuamente la coda verso il basso mentre cerca afidi."],
  207: ['11-12.5', "Quasi gemello del luì piccolo, ma con zampe chiare e un canto dolcissimo a cascata discendente. Migra fino al Sudafrica."],
  208: ['9', "Uno degli uccelli più piccoli d'Europa, con cresta arancio fuoco e netto sopracciglio bianco. Sfarfalla davanti ai rami come un colibrì."],
  209: ['9', "Pesa appena 5 grammi, quanto una moneta da 20 centesimi. Nonostante la taglia minuscola, attraversa il Mare del Nord in migrazione."],
  210: ['13.5-15', "Sceglie un posatoio esposto, scatta in aria con un acrobatico giro della morte per afferrare una mosca e torna sullo stesso ramo."],
  211: ['12-13.5', "Il maschio primaverile è elegante in bianco e nero. Occupa volentieri le cassette nido e spesso ha due compagne in territori diversi."],
  212: ['12-13.5', "Il maschio porta un collare bianco completo e una grande macchia frontale candida. Nidifica nelle cavità delle vecchie querce."],
  213: ['14-15.5', "Il maschio sfoggia lunghi baffi neri spioventi. D'inverno cambia la forma del proprio stomaco per digerire i semi duri delle canne."],
  214: ['13-15', "Sembra una pallina di cotone rosata con una coda lunghissima. Costruisce un nido a palla elastica di muschio, licheni e ragnatele."],
  215: ['10-11.5', "La più piccola delle cince, con una netta macchia bianca sulla nuca. Nasconde migliaia di semi di conifere sotto la corteccia per l'inverno."],
  216: ['11-12', "Inconfondibile per il ciuffo punk a scacchi bianchi e neri. Strettamente legata ai boschi di conifere, dove scava il nido nei tronchi marci."],
  217: ['11.5-13', "Calotta nera lucida e bavaglino piccolo. Possiede una memoria spaziale prodigiosa per ritrovare i semi nascosti mesi prima."],
  218: ['11.5-13', "Quasi identica alla cincia bigia ma con calotta opaca e pannello alare chiaro. Scava personalmente la propria cavità nel legno tenero."],
  219: ['10.5-12', "Azzurra e gialla, acrobata spericolata che si appende a testa in giù sui rametti più sottili per cercare bruchi e semi."],
  220: ['13.5-15', "Cravatta nera che attraversa il petto giallo limone. Intelligenza spiccata: in Inghilterra imparò a forare i tappi delle bottiglie di latte."],
  221: ['12-14.5', "L'unico uccello europeo capace di scendere lungo i tronchi verticali a testa in giù. Restringe con il fango l'ingresso del nido per tenere fuori i predatori."],
  222: ['15.5-17', "Soprannominato 'farfalla delle rocce', apre le ali cremisi a scatti mentre scala pareti alpine verticali a caccia di ragni nelle fessure."],
  223: ['12.5', "Sale a spirale sui tronchi puntellandosi con le penne rigide della coda, poi plana alla base dell'albero successivo e ricomincia."],
  224: ['12', "Quasi identico al rampichino alpestre, ma con becco leggermente più lungo e canto ritmico. Preferisce querce e boschi di pianura."],
  225: ['10-11', "Vero architetto: intreccia un nido pensile a forma di fiasco con ingresso a tubo, usando piumini di salice e pioppo."],
  226: ['22-25', "Il maschio giallo oro e nero è uno splendore tropicale, ma resta nascosto tra le alte chiome. Il suo fischio flautato è inconfondibile."],
  227: ['16-18', "Soprannominata 'uccello macellaio': infilza coleotteri, lucertole e piccoli roditori sulle spine dei rovi per conservarli come dispensa."],
  228: ['17-19', "Sfoggia una corona rosso castano acceso e una mascherina nera da bandito. Caccia grossi insetti gettandosi da posatoi esposti."],
  229: ['22-26', "Grande averla grigia, bianca e nera che sverna nelle brughiere. Spesso fa lo 'spirito santo' controvento proprio come un piccolo gheppio."],
  230: ['32-35', "Sentinella rumorosa dei boschi, con uno specchio alare blu elettrico. Interra migliaia di ghiande ogni autunno, riforestando intere querce."],
  231: ['40-51', "Tra gli animali più intelligenti del pianeta: è uno dei pochissimi uccelli capaci di riconoscere la propria immagine riflessa allo specchio."],
  232: ['32-35', "Con la sua memoria prodigiosa ritrova sotto un metro di neve i semi di pino cembro nascosti in autunno. È la principale giardiniera delle Alpi."],
  233: ['36-39', "Acrobata dei cieli alpini dal becco giallo vivo. Planando nelle correnti ascensionali dei rifugi, compie picchiate e avvitamenti spettacolari."],
  234: ['37-41', "Becco lungo, ricurvo e rosso corallo per sondare le fessure rocciose e il terreno alpino. Il suo richiamo 'chiaa' è più squillante del cugino alpino."],
  235: ['30-34', "Piccolo corvide dagli occhi grigio-azzurri penetranti. Fedele al partner per tutta la vita, ama torri medievali, castelli e campanili."],
  236: ['41-49', "Riconoscibile dalla pelle nuda biancastra alla base del becco. Estremamente sociale, nidifica in grandi colonie rumorose sulle cime degli alberi."],
  237: ['44-51', "Completamente nera con riflessi violacei, sostituisce la cornacchia grigia nell'Europa occidentale e nelle vallate alpine di confine."],
  238: ['44-51', "Mantello grigio cenere e cappuccio nero. È così astuta da lasciar cadere noci sulle strade asfaltate perché le auto le schiaccino."],
  239: ['54-67', "Il più grande passeriforme d'Europa, dotato di coda a cuneo e verso profondo. Gioca a rotolarsi sulla neve e vola persino a testa in giù."],
  240: ['19-22', "Famoso per le ipnotiche 'mormorazioni', nuvole di migliaia di individui che danzano all'unisono al tramonto. Abile imitatore di suoni e suonerie."],
  241: ['14-16', "Specie endemica nata migliaia di anni fa dall'ibridazione naturale tra passera oltremontana e passera sarda. Il maschio ha la testa color castano."],
  242: ['14-16', "Il maschio sfoggia una striscia grigia in mezzo alla corona. Compagno dell'uomo fin dalla nascita dell'agricoltura."],
  243: ['12.5-14', "Più piccolo e campagnolo del passero comune, riconoscibile per la calotta bruno-cioccolato e la netta macchia nera sulla guancia bianca."],
  244: ['15-17', "Robusto passero delle pareti assolate e dei ruderi. Gli adulti mostrano una piccola macchia giallo vivo sulla gola, spesso nascosta."],
  245: ['16.5-19', "Vero montanaro che resta sopra i 2000 metri anche in pieno inverno. In volo esplode di bianco puro grazie alle grandi fasce alari."],
  246: ['14-16', "In inverno i maschi e le femmine si separano in stormi distinti, motivo per cui Linneo lo chiamò 'coelebs' (scapolo)."],
  247: ['14-16', "Visitatore invernale dal Nord Europa, mostra groppone bianco candido e petto arancione. Forma dormitori da milioni di individui nei boschi di faggio."],
  248: ['14-16', "Robusto becco conico per rompere semi di girasole e piumaggio verde oliva con flash giallo vivo sulle ali. Canta con un lungo ronzio nasale."],
  249: ['11.5-12.5', "Piccolo acrobata giallo e verde che scende d'inverno in stormi chiassosi sugli ontani e sulle betulle lungo i fiumi."],
  250: ['12-13.5', "Maschera rosso cremisi e banda alare giallo oro. Il suo becco sottile è fatto apposta per estrarre i semi dai capolini spinosi dei cardi."],
  251: ['11.5-12.5', "Delicato fringillide alpino giallo-verde con nuca grigia. Vola tra pascoli d'alta quota e abetine emettendo un richiamo metallico."],
  252: ['12.5-14', "In primavera il maschio si accende di rosso carminio su fronte e petto. Ama brughiere, campi incolti e pendii cespugliosi."],
  253: ['11.5-12.5', "Piccolo fringillide montano dal fronte rosso fuoco e mento nero. Si appende a testa in giù sulle betulle per raccogliere i minuscoli semi."],
  254: ['15-17', "Le punte del becco si incrociano come forbici per divaricare le squame delle pigne. Può nidificare persino a gennaio se c'è abbondanza di semi."],
  255: ['11-12', "Parente selvatico del canarino, il maschio giallo acceso canta freneticamente come un tintinnio di chiavi o vetro rotto."],
  256: ['15.5-17.5', "Il maschio sfoggia un petto rosa salmone intenso e cappuccio nero vellutato. Si muove in coppia nei boschi freschi con un fischio malinconico."],
  257: ['16.5-18', "Armato di un becco colossale che esercita una pressione di oltre 40 kg, capace di spaccare con facilità i noccioli di ciliegia e oliva."],
  258: ['13.5-15', "Il maschio adulto ha testa e petto rosso lampone. Il suo canto fischiettato sembra dire chiaramente in inglese 'Pleased to meet you!'."],
  259: ['15.5-17', "Maschio dalla testa giallo limone brillante. Il suo canto ritmico ricorda la frase 'A little bit of bread and no cheese'."],
  260: ['15-16.5', "Simile allo zigolo giallo ma con gola nera e groppone verde oliva. Stanziale sulle colline assolate con siepi e vigneti."],
  261: ['15-16.5', "Testa grigio-azzurra attraversata da eleganti strisce nere e ventre cannella. Vive sui versanti montani sassosi e ben esposti."],
  262: ['16-17', "Elegante zigolo dalla testa grigio-verde, anello oculare giallo e mustacchio chiaro. Migra di notte verso l'Africa sub-sahariana."],
  263: ['13.5-15.5', "Il maschio primaverile porta un cappuccio nero corvino e un collare bianco. D'inverno lascia i canneti per cercare semi nei campi."],
  264: ['16-19', "Robusto zigolo bruno-striato che vola spesso con le zampe penzoloni. Il suo canto suona esattamente come un mazzo di chiavi scosso nell'aria."],
  265: ['65-78', "Riconoscibile dalla fascia bianca attorno al becco rosa e dalle vistose barre nere sul ventre. Sverna in grandi stormi nelle bonifiche."],
  266: ['72-88', "Oca slanciata dal collo lungo e becco nero e arancione. Nidifica nelle foreste boreali della taiga e scende d'inverno verso sud."],
  267: ['66-78', "Più compatta e dal becco più corto e scuro rispetto alla granaiola della taiga. È la forma di oca granaiola più frequente in Italia."],
  268: ['58-70', "Oca elegante bianca, nera e grigia. Nell'Artico nidifica su cenge verticali e i pulcini si lanciano nel vuoto da decine di metri rimbalzando illesi."],
  269: ['55-62', "Piccola oca marina scura con un piccolo collare bianco. Si nutre quasi esclusivamente di zostera ed erbe marine nelle lagune salmastre."],
  270: ['61-67', "Anatra color arancio-cannella con testa crema e voce trombettante. Spesso molto territoriale verso gli altri uccelli acquatici."],
  271: ['43-48', "Il maschio in amore ha testa bianca e un incredibile becco rigonfio azzurro cielo. Nuota tenendo spesso la coda rigida alzata a 90 gradi."],
  272: ['60-70', "Anatra marina massiccia dal profilo a cuneo. La femmina riveste il nido col proprio piumino pettorale, il più caldo isolante naturale al mondo."],
  273: ['44-54', "Il maschio è l'unica anatra europea interamente nera, con una piccola macchia gialla sul becco. Sverna in grandi zattere al largo sul mare."],
  274: ['51-58', "Anatra marina pesante, nera vellutata con uno specchio alare bianco nettissimo visibile in volo e una virgola bianca sotto l'occhio."],
  275: ['39-47', "Il maschio sfoggia una coda sottile lunghissima e cambia piumaggio ben tre volte l'anno. Si immerge fino a 60 metri di profondità."],
  276: ['55-67', "La più piccola delle strolaghe, l'unica capace di decollare da piccoli stagni senza lunga rincorsa. Ha il becco leggermente rivolto all'insù."],
  277: ['73-88', "Massiccia strolaga nordamericana e islandese dal becco a pugnale. Il suo grido ululante echeggia sui grandi laghi boreali."],
  278: ['31-38', "In estate sfoggia due vistosi ciuffi dorati dietro gli occhi rossi. D'inverno diventa bianco e nero con guance candide nettamente demarcate."],
  279: ['40-46', "Robusto svasso dal becco giallo alla base. In amore ha collo rosso ruggine e guance grigio perla; d'inverno frequenta le lagune adriatiche."],
  280: ['45-56', "Sfrutta il vento tra le onde planando senza battere ala. Rientra alle colonie sulle isole solo nel buio totale emettendo pianti quasi umani."],
  281: ['30-38', "Vola rasente alle creste delle onde in lunghe file serrate alternando battiti frenetici a planate inclinate. Endemica del Mediterraneo."],
  282: ['15-16', "L'uccello marino più piccolo d'Europa, grande come una rondine. Sembra camminare sull'acqua picchiettando le onde con le zampette palmate."],
  283: ['85-97', "Si lancia in mare in picchiate verticali da 40 metri entrando in acqua a 100 km/h. Sacche d'aria sottocutanee attutiscono l'impatto."],
  284: ['125-145', "Filtra piccoli crostacei tenendo la testa capovolta nell'acqua; i pigmenti dei gamberetti gli donano il celebre colore rosa."],
  285: ['68-78', "Cormorano strettamente marino dal piumaggio nero-verde metallico. In primavera sfoggia un buffo ciuffo ricurvo in avanti sulla fronte."],
  286: ['40-45', "Nelle steppe di Sardegna e Puglia il maschio fa salti sul posto battendo i piedi ed emettendo un secco 'prrrt' simile a una pernacchia."],
  287: ['45-50', "Inconfondibile per il piumaggio blu cobalto iridescente e il massiccio becco rosso vivo. Usa le lunghissime dita per tenere gli steli come mani."],
  288: ['16-18', "Il più piccolo rallide d'Europa, segreto e furtivo. Il suo canto notturno è un crepitio secco simile a quello di una rana."],
  289: ['27-30', "Quasi invisibile nei prati da sfalcio montani, ma inconfondibile per il suo verso notturno 'crex-crex' identico a un pettine raschiato."],
  290: ['15-17', "Simbolo delle spiagge naturali intatte, dove depone le uova direttamente sulla sabbia calda. Ha un collare nero interrotto sul petto."],
  291: ['37-39', "Detiene il record assoluto di volo continuo senza scalo: alcuni individui volano per oltre 13.000 km in 11 giorni senza mai fermarsi."],
  292: ['23-25', "Robusto limicolo artico che in primavera diventa rosso mattone sotto. Ingoia piccoli molluschi interi schiacciandoli nel ventriglio muscoloso."],
  293: ['20-22', "L'unico limicolo che ama scogliere battute dalle onde gelide. Ha zampe giallo-arancio e piumaggio grigio fumo mimetico con le rocce bagnate."],
  294: ['16-18', "Piccolo limicolo dal becco lungo e piegato in punta, con un doppio sopracciglio bianco nettissimo che gli dona un'espressione unica."],
  295: ['18-19', "Ruota vorticosamente su se stesso nuotando come una trottola per creare mulinelli che portano in superficie i minuscoli insetti."],
  296: ['24-28', "Limicolo dalle ali lunghissime e coda forcuta che caccia insetti in volo come una gigantesca rondine sopra steppe e saline."],
  297: ['41-46', "Pirata dei mari: insegue sterne e gabbiani con manovre acrobatiche finché non li costringe a rigurgitare il pesce appena pescato."],
  298: ['46-51', "Robusto stercorario pirata i cui adulti sfoggiano due curiose timoniere centrali a forma di cucchiaio ritorto."],
  299: ['38-43', "Elegante alcide bianco e nero dal becco alto solcato da una linea bianca. Vola sott'acqua usando le ali come pinne per inseguire i pesci."],
  300: ['28-34', "Chiamato 'pagliaccio di mare', in primavera sfoggia un becco triangolare variopinto capace di trattenere decine di pesciolini in fila."],
  301: ['37-40', "Elegante gabbiano dal collo lungo, fronte sfuggente e petto spesso tinto di un delicato rosa pesca. Frequenta saline e lagune."],
  302: ['48-52', "Gioiello endemico del Mediterraneo dal becco rosso corallo con punta nera e zampe grigio-verdi. Caccia pesci in mare anche di notte."],
  303: ['55-67', "Cugino nordico del gabbiano reale mediterraneo, riconoscibile per le zampe color carne rosato e il dorso grigio molto chiaro."],
  304: ['64-78', "Il gabbiano più grande del mondo, un vero predatore dal dorso nero pece capace di cacciare altri uccelli marini e giovani anatre."],
  305: ['38-40', "L'unico gabbiano davvero pelagico, che trascorre l'inverno in pieno oceano. Le punte delle ali sembrano intinte nell'inchiostro nero."],
  306: ['35-38', "Sterna dal becco robusto e nero simile a un gabbiano. Raramente si tuffa: cattura lucertole, rane e grossi insetti sfiorando il terreno."],
  307: ['48-56', "La più grande sterna del mondo, armata di un enorme becco rosso carota. Il suo richiamo è un gracchio roco e potente come un airone."],
  308: ['37-43', "Riconoscibile dal becco lungo nero con la punta giallo vivo e dal ciuffo arruffato sulla nuca. Si tuffa in mare con grande spruzzo."],
  309: ['36-41', "Elegante sterna dal becco arancione acceso. In Italia nidifica regolarmente con pochissime coppie nelle Valli di Comacchio."],
  310: ['55-65', "Uno dei pochissimi uccelli capaci di usare utensili: afferra sassi col becco e li lancia per rompere i duri gusci delle uova di struzzo."],
  311: ['100-115', "Il più grande rapace d'Europa con quasi 3 metri di apertura alare. Il suo becco enorme lacera la pelle più coriacea delle carcasse."],
  312: ['55-65', "Aquila mediterranea agile e feroce dal dorso con macchia bianca. Caccia spesso in coppia coordinata lungo le falesie di Sicilia e Sardegna."],
  313: ['36-42', "Nidifica in tardo agosto sulle isole mediterranee per nutrire i piccoli intercettando i milioni di passeriformi in migrazione autunnale."],
  314: ['43-50', "Falco elegante dalla nuca color crema-ruggine. Caccia in coppia con voli coordinati radenti alle pareti calanchive del Centro-Sud."],
  315: ['29-32', "Cugino coloniale e sociale del gheppio, privo di macchie sul dorso. Vive nei centri storici del Sud cacciando cavallette nelle steppe."],
  316: ['38-40', "Parassita specializzato nei nidi di gazze e cornacchie. I suoi pulcini non buttano fuori i fratellastri, ma li superano in velocità nel chiedere cibo."],
  317: ['30-32', "Esplosione di azzurro turchese e castano. Deve il nome inglese ('Roller') alle spettacolari capriole aeree eseguite durante il corteggiamento."],
  318: ['25-28', "Il picchio più legato alle foreste vetuste ricche di legno morto. In Italia sopravvive soprattutto nelle antiche faggete dell'Appennino."],
  319: ['18-19', "Massiccia allodola dal becco possente e due vistose macchie nere ai lati del collo. Imita magistralmente il canto di molti altri uccelli."],
  320: ['13-14', "Piccola allodola delle steppe salmastre, dal petto finemente striato e becco corto e tozzo. Ama le coste aride di Sicilia e Puglia."],
  321: ['17-20', "Grande pispola asiatica dalle zampe lunghissime e postura molto eretta. Emette un richiamo ruvido ed esplosivo 'schriip' in volo."],
  322: ['15-17', "Tiene spesso la lunga coda rossiccia orlata di bianco e nero aperta a ventaglio e alzata sopra il dorso mentre saltella tra gli uliveti."],
  323: ['13.5-15.5', "Elegante monachella mediterranea color crema e nero, presente in due forme: una con la gola bianca e una con la gola completamente nera."],
  324: ['16-18', "Interamente nero opaco con coda bianca a T nera. Il maschio trasporta decine di pietruzze davanti al nido per dimostrare la propria forza alla femmina."],
  325: ['14-15', "Specie endemica delle isole tirreniche, separata di recente dal pigliamosche comune per le striature più tenui e le ali leggermente più corte."],
  326: ['12-14', "Piccolo silvide grigio-sabbia che muove ritmicamente la coda verso il basso. Canta instancabilmente dalle tamerici nelle ore più calde."],
  327: ['13-14', "Silvide scuro dal petto vinato e coda lunghissima tenuta ritta. Vive tutto l'anno immerso nella bassa macchia mediterranea."],
  328: ['12-13', "Gioiello grigio ardesia con occhio rosso vivo, tipico delle garighe ventose della Sardegna. Canta spesso in brevi voli ondulati."],
  329: ['12-13', "Sembra una sterpazzola in miniatura ma con testa grigio perla e anello oculare bianco candido. Predilige salicornieti e garighe costiere."],
  330: ['12-13', "Riconoscibile dal petto rosa salmone delicato e soprattutto dal richiamo caratteristico che suona come un rapido 'trrrt' di scricciolo."],
  331: ['19-21', "Elegante averla dalla fronte nera e petto sfumato di rosa. Cattura grossi coleotteri in volo tuffandosi dai fili elettrici."],
  332: ['21-22', "Cugino mediterraneo dello storno, completamente nero lucido senza puntini bianchi in primavera. Domina i centri storici di Sicilia e Sardegna."],
  333: ['19-22', "Splendido rosa pastello e nero con cresta sulla nuca. Compare in Italia in invasioni imprevedibili seguendo gli sciami di cavallette."],
  334: ['15-16', "Il maschio sfoggia fianchi fittamente barrati di nero e corona castana. Spesso costruisce colonie di nidi alla base dei grandi nidi di cicogna."],
  335: ['11.5-13', "Endemico di Sardegna, Corsica e Arcipelago Toscano. Rispetto al venturone alpino ha il dorso bruno caldo striato invece che verde."],
  336: ['12', "Il maschio in amore ha becco rosso corallo e sfumature rosa. Il suo verso ricorda esattamente il suono nasale di una trombetta giocattolo."],
  337: ['16-17', "Il maschio estivo è spettacolare: cappuccio nero corvino, dorso castano e ventre giallo oro. Canta esposto sulle cime dei cespugli."]
};

/**
 * ============================================================================
 * 1E. BIRDDEX MISTERIOSI COMPLETO (#338-#584 — 247 SPECIE VIVENTI)
 *     (Rimosso Chiurlottello, estinto IUCN 2025; Pettegola americana = Tringa semipalmata)
 * ============================================================================
 */
const EMBEDDED_MYSTERY_RAW = `338|Cigno selvatico|Cygnus cygnus|Whooper Swan|Anatidi|W irr.|Grandi laghi, lagune, delta fluviali|Tier 1 · Ricorrente|140-160|Cigno artico dal collo tenuto ben dritto e grande triangolo giallo sul becco. La sua voce è una tromba potente e musicale.
339|Cigno minore|Cygnus columbianus|Tundra Swan|Anatidi|Accidentale|Lagune costiere, cave profonde, piane alluvionali|Tier 2 · Accidentale|115-127|Il cigno più piccolo d'Europa, con meno giallo sul becco rispetto al cigno selvatico. Ogni individuo ha un disegno del becco unico come un'impronta.
340|Cigno nero|Cygnus atratus|Black Swan|Anatidi|Alloctono / Introdotto|Laghi, lagune costiere, parchi|Tier 1 · Ricorrente|110-140|Originario dell'Australia, interamente nero con becco rosso brillante e remiganti bianco candido visibili solo in volo.
341|Oca lombardella minore|Anser erythropus|Lesser White-fronted Goose|Anatidi|Accidentale|Piane agricole alluvionali, zone umide costiere|Tier 2 · Accidentale|53-66|Versione in miniatura e rarissima dell'oca lombardella, riconoscibile per il netto anello oculare giallo acceso e la fronte bianca più alta.
342|Oca zamperosee|Anser brachyrhynchus|Pink-footed Goose|Anatidi|Accidentale|Zone umide costiere, prati salmastri|Tier 4 · Rarità|60-75|Oca compatta dalla testa scura, dorso grigio perla e zampe rosa confetto. Sverna soprattutto nel Nord Europa, rarissima in Italia.
343|Oca delle nevi|Anser caerulescens|Snow Goose|Anatidi|Accidentale|Grandi laghi, foci fluviali, lagune|Tier 3 · Raro|65-75|Oca nordamericana presente in forma bianca con punte alari nere o in forma blu-ardesia. Compie migrazioni spettacolari in stormi immensi.
344|Oca collorosso|Branta ruficollis|Red-breasted Goose|Anatidi|Accidentale|Lagune costiere, piane risicole e bonifiche|Tier 2 · Accidentale|53-56|Forse l'oca più bella del mondo, vestita di rosso castano, bianco e nero. Nella tundra nidifica vicino ai falchi pellegrini per farsi proteggere dalle volpi.
345|Oca del Canada|Branta canadensis|Canada Goose|Anatidi|Alloctono / Introdotto|Laghi, fiumi, parchi urbani e bonifiche|Tier 1 · Ricorrente|90-105|Grande oca nordamericana dal collo nero e sottogola bianco. Introdotta in Europa, è nota per il suo carattere deciso e il verso sonoro.
346|Oca cignoide|Anser cygnoides|Swan Goose|Anatidi|Alloctono / Feral|Laghi e parchi lacustri|Tier 3 · Raro|81-94|Antenata selvatica dell'oca domestica cinese, dal becco lungo e nero e una netta striscia scura lungo tutta la parte posteriore del collo.
347|Anatra mandarina|Aix galericulata|Mandarin Duck|Anatidi|Alloctono / Introdotto|Laghi urbani, corsi d'acqua alberati|Tier 1 · Ricorrente|41-49|Il maschio è un'opera d'arte vivente con 'vele' arancioni rialzate sulle ali. In Asia è da millenni simbolo di fedeltà coniugale.
348|Anatra inanellata|Callonetta leucophrys|Ringed Teal|Anatidi|Alloctono provvisorio|Foci fluviali, stagni costieri|Tier 3 · Raro|35-38|Minuscola anatra sudamericana dalle ali a bande e fianchi rosa nel maschio. Si appollaia spesso sui rami degli alberi lungo l'acqua.
349|Fischione americano|Mareca americana|American Wigeon|Anatidi|Accidentale|Zone umide d'acqua dolce, lagune|Tier 3 · Raro|45-56|Cugino nordamericano del fischione, riconoscibile per la fronte bianco crema e la larga banda verde brillante dietro l'occhio.
350|Alzavola del Baikal|Sibirionetta formosa|Baikal Teal|Anatidi|Accidentale|Foci fluviali, zone umide costiere|Tier 4 · Rarità|39-43|Anatra siberiana dal volto disegnato a mosaico verde, crema e nero. Sverna in stormi di centinaia di migliaia di individui in Corea.
351|Marzaiola americana|Spatula discors|Blue-winged Teal|Anatidi|Accidentale|Foci fluviali, stagni costieri|Tier 3 · Raro|36-41|Piccola anatra americana con una mezzaluna bianca davanti all'occhio nel maschio e grandi pannelli azzurro cielo sulle ali.
352|Anatra marmorizzata|Marmaronetta angustirostris|Marbled Duck|Anatidi|Accidentale / B irr.|Pantani salmastri, zone umide siciliane|Tier 2 · Accidentale|39-42|Anatra mediterranea color sabbia marmorizzato con mascherina scura intorno all'occhio. Silenziosa e legata ai pantani salmastri.
353|Moretta dal collare|Aythya collaris|Ring-necked Duck|Anatidi|Accidentale|Laghi, cave allagate, lagune costiere|Tier 2 · Accidentale|37-46|Anatra tuffatrice americana dalla testa appuntita e un netto anello bianco vicino alla punta del becco. Il collare castano è visibile solo da vicino.
354|Moretta grigia|Aythya marila|Greater Scaup|Anatidi|W scarso / M irr.|Grandi laghi subalpini, lagune nord-adriatiche|Tier 1 · Ricorrente|42-51|Simile alla moretta ma priva di ciuffo, con dorso grigio chiarissimo nel maschio e testa arrotondata dai riflessi verdi.
355|Orco marino siberiano|Melanitta stejnegeri|Stejneger's Scoter|Anatidi|Accidentale|Acque marine costiere adriatiche|Tier 4 · Rarità|51-58|Cugino asiatico dell'orco marino, con un vistoso rigonfiamento nero a gobba alla base del becco arancione e bianco.
356|Gobbo della Giamaica|Oxyura jamaicensis|Ruddy Duck|Anatidi|Alloctono / Accidentale|Stagni costieri, bacini d'acqua dolce|Tier 3 · Raro|35-43|Anatra americana introdotta in Europa. Il maschio in amore ha becco azzurro elettrico e sbatte il mento sul petto creando bolle d'acqua.
357|Re degli edredoni|Somateria spectabilis|King Eider|Anatidi|Accidentale|Acque marine costiere adriatiche e lagune|Tier 4 · Rarità|55-63|Il maschio artico sfoggia una spettacolare placca frontale arancio vivo e testa celeste. Uno dei trofei più sognati dai birdwatcher europei.
358|Moretta arlecchino|Histrionicus histrionicus|Harlequin Duck|Anatidi|Accidentale storico|Coste rocciose, porti e acque marine|Leggendaria Storica|38-45|Anatra dei torrenti impetuosi artici, il maschio è blu ardesia con strisce bianche e fianchi castani. Rarità storica leggendaria in Italia.
359|Strolaga beccogiallo|Gavia adamsii|Yellow-billed Loon|Strolaghe e Svassi|Accidentale|Acque marine costiere, porti e grandi laghi|Tier 4 · Rarità|77-90|La più grande e rara delle strolaghe, armata di un massiccio becco avorio-giallastro tenuto leggermente rivolto verso l'alto.
360|Berta maggiore atlantica|Calonectris borealis|Cory's Shearwater|Procellariformi e Marini|M scarso / Pelagico|Canale di Sicilia, mare aperto|Tier 2 · Accidentale|45-56|Cugina atlantica della berta maggiore mediterranea, più robusta e con meno bianco sotto le punte alari. Entra raramente nel Mediterraneo.
361|Berta dell'Atlantico|Ardenna gravis|Great Shearwater|Procellariformi e Marini|Accidentale|Mare aperto, acque pelagiche|Tier 4 · Rarità|43-51|Berta atlantica dal cappuccio scuro netto e collare bianco. Nidifica nell'Atlantico meridionale e compie un enorme anello migratorio fino al Nord.
362|Berta grigia|Ardenna grisea|Sooty Shearwater|Procellariformi e Marini|Accidentale|Mare aperto, canali marini tirrenici|Tier 4 · Rarità|40-51|Interamente bruno fuliggine con lampi argentei sotto le ali. Compie una delle migrazioni più lunghe al mondo, oltre 60.000 km l'anno.
363|Berta delle Baleari|Puffinus mauretanicus|Balearic Shearwater|Procellariformi e Marini|Accidentale / M scarso|Acque marine costiere (Sardegna, Liguria)|Tier 3 · Raro|34-39|L'uccello marino più minacciato d'Europa, nidificante solo nelle Isole Baleari. Più tarchiata e brunastra della berta minore.
364|Sula fosca|Sula leucogaster|Brown Booby|Procellariformi e Marini|Accidentale|Coste marine, porti e foci fluviali|Tier 3 · Raro|65-75|Sula tropicale bruno cioccolato con ventre bianco netto. Si tuffa in mare a caccia di pesci volanti e calamari.
365|Albatro di Tristan|Diomedea dabbenena|Tristan Albatross|Procellariformi e Marini|Accidentale|Acque marine pelagiche (Sicilia/Tirreno)|Tier 4 · Rarità|105-115|Gigante oceanico dell'Atlantico meridionale con quasi 3 metri di apertura alare. Un incontro quasi miracoloso nei mari italiani.
366|Albatro beccogiallo atlantico|Thalassarche chlororhynchos|Atlantic Yellow-nosed Albatross|Procellariformi e Marini|Accidentale|Acque marine pelagiche|Tier 4 · Rarità|71-82|Elegante albatro dal becco nero percorso da una sottile riga giallo oro sul margine superiore. Raro vagabondo dagli oceani australi.
367|Albatro sopracciglio nero|Thalassarche melanophris|Black-browed Albatross|Procellariformi e Marini|Accidentale|Mare aperto e acque pelagiche|Tier 4 · Rarità|80-95|L'albatro più frequente a spingersi nell'emisfero nord, con un severo sopracciglio scuro che gli conferisce uno sguardo accigliato.
368|Uccello delle tempeste di Wilson|Oceanites oceanicus|Wilson's Storm-Petrel|Procellariformi e Marini|Accidentale|Mare aperto e canali pelagici|Tier 4 · Rarità|15-19|Minuscolo uccello pelagico dalle zampe lunghissime che sporgono oltre la coda in volo. Danza sulla superficie oceanica cercando plancton.
369|Uccello delle tempeste di Swinhoe|Hydrobates monorhis|Swinhoe's Storm-Petrel|Procellariformi e Marini|Accidentale|Mare aperto e falesie pelagiche|Tier 4 · Rarità|18-21|Uccello delle tempeste interamente scuro con coda forcuta e lampi chiari alla base delle remiganti. Un vero enigma pelagico.
370|Uccello delle tempeste codaforcuta|Hydrobates leucorhous|Leach's Storm-Petrel|Procellariformi e Marini|Accidentale|Acque pelagiche e coste dopo mareggiate|Tier 4 · Rarità|19-22|Vola in modo irregolare e balzellante come un pipistrello sopra le onde oceaniche, mostrando una coda forcuta e groppone bianco diviso.
371|Petrello del Capo|Daption capense|Pintado Petrel|Procellariformi e Marini|Accidentale|Acque marine pelagiche|Tier 4 · Rarità|38-40|Inconfondibile petrello antartico con dorso e ali disegnati a scacchiera bianco e nero. Segue spesso le navi nei mari del Sud.
372|Fulmaro|Fulmarus glacialis|Northern Fulmar|Procellariformi e Marini|Accidentale|Mare aperto e coste tirreniche/liguri|Tier 4 · Rarità|45-50|Sembra un gabbiano tarchiato ma vola ad ali rigide come una berta. Per difendersi dai predatori sputa un olio stomacale maleodorante.
373|Berta di Bulwer|Bulweria bulwerii|Bulwer's Petrel|Procellariformi e Marini|Accidentale|Mare aperto e acque pelagiche|Tier 4 · Rarità|26-28|Petrello slanciato e completamente bruno scuro dalla coda lunga e appuntita. Vola bassissimo intrecciando il profilo delle onde.
374|Berta minore atlantica|Puffinus baroli|Barolo Shearwater|Procellariformi e Marini|Accidentale|Acque marine pelagiche|Tier 4 · Rarità|27-29|Piccola berta atlantica dal volo frenetico e vibrante, bianco e nero con molto bianco intorno all'occhio.
375|Sula piedirossi|Sula sula|Red-footed Booby|Procellariformi e Marini|Accidentale|Coste marine, porti e mare aperto|Tier 4 · Rarità|66-77|La più piccola delle sule tropicali, riconoscibile per le zampe rosso corallo vivo e il becco azzurro. Unica sula che nidifica sugli alberi.
376|Pellicano bianco|Pelecanus onocrotalus|Great White Pelican|Pelecaniformi|Accidentale|Saline, lagune costiere, grandi zone umide|Tier 2 · Accidentale|140-175|Colosso bianco-rosato con una sacca golare elastica che usa come retino da pesca. Spesso pescano in gruppo a semicerchio spingendo i pesci a riva.
377|Pellicano riccio|Pelecanus crispus|Dalmatian Pelican|Pelecaniformi|Accidentale|Zone umide, lagune, invasi artificiali|Tier 4 · Rarità|160-180|Il pellicano più grande del mondo, con piume ricce sulla nuca e sacca arancio vivo in primavera. Oggi rarissimo in Italia.
378|Fenicottero dei Caraibi|Phoenicopterus ruber|American Flamingo|Fenicotteriformi|Accidentale|Saline e lagune costiere|Tier 3 · Raro|120-145|Molto più acceso del fenicottero maggiore, tinto di un rosso vermiglio brillante. Le apparizioni italiane hanno spesso origine dibattuta.
379|Fenicottero minore|Phoeniconaias minor|Lesser Flamingo|Fenicotteriformi|Accidentale|Saline e lagune salmastre|Tier 3 · Raro|80-90|Più piccolo e dal becco scuro molto ricurvo, specializzato nel filtrare alghe microscopiche nei laghi alcalini africani.
380|Airone schistaceo|Egretta gularis|Western Reef-Heron|Ardeidi e Ciconiiformi|Accidentale|Lagune costiere, pantani salmastri, risaie|Tier 2 · Accidentale|55-65|Simile alla garzetta ma con becco più spesso e spesso in fase grigio ardesia scuro con gola bianca. Ibrida talvolta con la garzetta.
381|Airone nero|Egretta ardesiaca|Black Heron|Ardeidi e Ciconiiformi|Accidentale storico|Zone umide costiere|Leggendaria Storica|42-66|Celebre per la tecnica di caccia 'a ombrello': chiude le ali a cupola sopra la testa per fare ombra sull'acqua e attirare i pesci.
382|Airone mezzano|Ardea brachyrhyncha|Yellow-billed Egret|Ardeidi e Ciconiiformi|Accidentale storico|Zone umide costiere|Leggendaria Storica|65-72|Airone bianco di taglia intermedia tra garzetta e airone bianco maggiore, con becco giallo più corto. Leggendaria rarità storica italiana.
383|Ibis eremita|Geronticus eremita|Northern Bald Ibis|Ardeidi e Ciconiiformi|Alloctono provvisorio|Pascoli costieri, prati aridi, falesie|Tier 2 · Accidentale|70-80|Ibis preistorico dalla testa calva rossa e ciuffo arruffato. Estinto in Europa per secoli, oggi viene reintrodotto guidando i giovani con deltaplani.
384|Tarabuso orientale|Botaurus eurhythmus|Von Schrenck's Bittern|Ardeidi e Ciconiiformi|Accidentale storico|Zone umide e canneti|Leggendaria Storica|33-38|Piccolo tarabusino asiatico dal dorso castano scuro uniforme nel maschio. Un singolo, leggendario avvistamento storico in Italia.
385|Starna|Perdix perdix|Gray Partridge|Galliformi|SB loc.|Campagne cerealicole, bonifiche, praterie|Tier 1 · Ricorrente|29-31|Galliforme compatto dal volto arancione e una macchia a ferro di cavallo bruno scuro sul petto. Vive in brigate familiari nei campi aperti.
386|Pernice sarda|Alectoris barbara|Barbary Partridge|Galliformi|SB (Sardegna)|Garighe, macchia mediterranea, pascoli rocciosi|Tier 1 · Ricorrente|32-34|Simbolo della Sardegna, sfoggia un elegante collare bruno castano punteggiato di bianco. Corre agilmente tra le rocce e la macchia.
387|Coturnice orientale|Alectoris chukar|Chukar|Galliformi|Alloctono / Introdotto|Isole tirreniche (Montecristo), rilievi rocciosi|Tier 3 · Raro|32-35|Cugina asiatica della coturnice, con gola color crema e banda nera che non raggiunge la fronte. Presente in Italia soprattutto su isole.
388|Colino della Virginia|Colinus virginianus|Northern Bobwhite|Galliformi|Alloctono / Introdotto|Brughiere, campi incolti, radure (Lombardia/Piemonte)|Tier 2 · Accidentale|24-26|Piccola quaglia americana introdotta nel Nord Italia. Il maschio ha testa a strisce bianche e nere e fischia chiaramente 'bob-white!'.
389|Francolino nero|Francolinus francolinus|Black Francolin|Galliformi|Alloctono / Introdotto|Macchia mediterranea, zone umide costiere (Sicilia/Toscana)|Tier 1 · Ricorrente|33-36|Il maschio è splendido: nero punteggiato di bianco, guance candide e collare castano. Il suo canto secco risuona nella macchia siciliana.
390|Francolino di Erckel|Pternistis erckelii|Erckel's Spurfowl|Galliformi|Alloctono estinto|Isole tirreniche (Isola di Zannone)|Leggendaria Storica|38-43|Grosso francolino africano introdotto un tempo sull'Isola di Zannone, dove oggi è considerato estinto.
391|Otarda|Otis tarda|Great Bustard|Otidiformi e Rallidi|Accidentale|Steppe cerealicole, piane agricole aperte|Tier 4 · Rarità|75-105|Il maschio è l'uccello volatore più pesante d'Europa, fino a 18 kg. Durante la parata si trasforma in un'enorme palla di piume bianche.
392|Ubara asiatica|Chlamydotis macqueenii|Asian Houbara|Otidiformi e Rallidi|Accidentale|Steppe aride, ambienti sub-desertici|Tier 4 · Rarità|55-65|Elegante otarda desertica dal ciuffo bianco e nero e piume ornamentali ai lati del collo. Corre velocissima nelle steppe aride.
393|Ubara africana|Chlamydotis undulata|African Houbara|Otidiformi e Rallidi|Accidentale storico|Ambienti aridi costieri e steppici|Leggendaria Storica|55-65|Cugina nordafricana dell'ubara asiatica, rarità storica pre-1950 in Italia. In corteggiamento nasconde la testa dietro un ventaglio di piume.
394|Sirratte|Syrrhaptes paradoxus|Pallas's Sandgrouse|Pterocliformi (Granduli)|Accidentale invasivo|Steppe aride, spiagge sabbiose, piane|Tier 4 · Rarità|35-41|Uccello delle steppe asiatiche con zampe piumate e coda affilata. Protagonista nell'Ottocento di misteriose invasioni di massa in Europa.
395|Grandule|Pterocles alchata|Pin-tailed Sandgrouse|Pterocliformi (Granduli)|Accidentale storico|Steppe aride, pianure sassose|Leggendaria Storica|31-39|Grandule dal ventre bianco e coda a spillo. Il maschio impregna d'acqua le piume del petto per trasportare da bere ai pulcini nel deserto.
396|Grandule del Senegal|Pterocles senegallus|Spotted Sandgrouse|Pterocliformi (Granduli)|Accidentale storico|Ambienti sub-desertici e aridi|Leggendaria Storica|29-35|Abitante dei deserti sabbiosi, color ocra con gola giallo arancio. Vola all'alba in stormi chiassosi verso le pozze d'acqua.
397|Pollo sultano di Allen|Porphyrio alleni|Allen's Gallinule|Gruidi e Rallidi|Accidentale|Canneti costieri, foci fluviali|Tier 4 · Rarità|22-26|Versione africana in miniatura del pollo sultano, blu-verde con placca frontale azzurra. Compare d'inverno in Italia con giovani dispersi.
398|Damigella di Numidia|Grus virgo|Demoiselle Crane|Gruidi e Rallidi|Accidentale / Feral|Piane agricole, campagne aperte|Tier 4 · Rarità|85-100|La più piccola e graziosa delle gru, ornata da lunghi ciuffi bianchi dietro gli occhi. Sorvola l'Himalaya a oltre 7000 metri di quota.
399|Gallinella d'acqua minore|Paragallinula angulata|Lesser Moorhen|Gruidi e Rallidi|Accidentale|Zone umide d'acqua dolce, stagni costieri|Tier 4 · Rarità|22-24|Piccola gallinella africana dal becco giallo acceso con striscia rossa superiore. Estremamente rara e schiva in Europa.
400|Folaga crestata|Fulica cristata|Red-knobbed Coot|Gruidi e Rallidi|Accidentale / Estinto loc.|Lagune costiere e stagni (Sardegna/Sicilia)|Leggendaria Storica|38-45|Simile alla folaga comune, ma adornata da due piccole escrescenze rosso vivo sopra la placca frontale bianca. Storica rarità in Italia.
401|Pollo sultano della Martinica|Porphyrio martinica|Purple Gallinule|Gruidi e Rallidi|Accidentale storico|Zone umide e paludi costiere|Leggendaria Storica|27-36|Splendido rallide americano dai colori viola, verde smeraldo e becco rosso-giallo. Capace di attraversare l'Atlantico spinto dalle tempeste.
402|Schiribilla africana|Aenigmatolimnas marginalis|Striped Crake|Gruidi e Rallidi|Accidentale|Paludi e canneti costieri|Tier 4 · Rarità|18-21|Rallide africano schivo e notturno dai fianchi striati di ruggine. Pochissimi avvistamenti assoluti nel Mediterraneo.
403|Quaglia tridattila|Turnix sylvaticus|Common Buttonquail|Gruidi e Rallidi|Estinto in Italia|Garighe costiere a palma nana (Sicilia)|Leggendaria Storica|15-16|Non è una vera quaglia: ha solo tre dita per zampa e la femmina, più colorata, lascia la cova al maschio. Purtroppo estinta in Italia.
404|Corrione biondo|Cursorius cursor|Cream-colored Courser|Limicoli|Accidentale|Spiagge sabbiose, steppe aride costiere|Tier 3 · Raro|19-21|Elegante corridore del deserto color sabbia con zampe lunghissime. Corre velocissimo bloccandosi all'improvviso per sparire alla vista.
405|Pernice di mare alibionde|Glareola nordmanni|Black-winged Pratincole|Limicoli|Accidentale|Zone umide costiere, prati allagati|Tier 3 · Raro|24-28|Simile alla pernice di mare ma con il sottoala nero corvino invece che castano. Forma stormi immensi nelle steppe euroasiatiche.
406|Pavoncella armata|Vanellus spinosus|Spur-winged Lapwing|Limicoli|Accidentale|Pantani costieri, saline, risaie|Tier 3 · Raro|25-28|Armata di un vero sperone osseo sul polso dell'ala che usa per difendere il nido. Il suo verso è un secco e insistente 'did-he-do-it'.
407|Pavoncella gregaria|Vanellus gregarius|Sociable Lapwing|Limicoli|Accidentale|Campi arati, prati umidi, zone risicole|Tier 3 · Raro|27-30|Elegante pavoncella delle steppe centro-asiatiche in gravissimo pericolo di estinzione. Mostra in estate un netto cappuccio nero e sopracciglio bianco.
408|Pavoncella codabianca|Vanellus leucurus|White-tailed Lapwing|Limicoli|Accidentale|Zone umide costiere, foci fluviali|Tier 4 · Rarità|26-29|Slanciata pavoncella dalle lunghe zampe giallo vivo e coda completamente bianca. A differenza di altre pavoncelle, ama camminare in acqua bassa.
409|Piviere dorato americano|Pluvialis dominica|American Golden-Plover|Limicoli|Accidentale|Foci fluviali, prati costieri, risaie|Tier 3 · Raro|24-28|Più snello e con ali più lunghe del piviere dorato europeo. Compie migrazioni epiche dall'Artico canadese fino alla Pampa argentina.
410|Piviere dorato del Pacifico|Pluvialis fulva|Pacific Golden-Plover|Limicoli|Accidentale|Distese fangose costiere, saline, isole|Tier 3 · Raro|23-26|Elegante piviere siberiano-alaskano con faccia più chiara e zampe più lunghe rispetto al cugino americano. Un vero gioiello dei passi.
411|Corriere del Tibet|Anarhynchus atrifrons|Tibetan Sand-Plover|Limicoli|Accidentale|Lagune costiere, distese sabbiose|Tier 4 · Rarità|19-21|Corriere dell'altopiano del Tibet dal becco corto e tozzo. In estate il maschio sfoggia una larga fascia pettorale rosso mattone.
412|Corriere di Leschenault|Anarhynchus leschenaultii|Greater Sand-Plover|Limicoli|Accidentale|Spiagge sabbiose, lagune costiere|Tier 3 · Raro|22-25|Robusto corriere asiatico dal becco pesante e zampe lunghe grigio-verdi. Frequenta spiagge sabbiose e lagune durante le comparse estive.
413|Piro-piro pettorossiccio beccolungo|Limnodromus scolopaceus|Long-billed Dowitcher|Limicoli|Accidentale|Lagune salmastre, fanghiglie costiere|Tier 3 · Raro|27-30|Sonda il fango con un movimento frenetico e verticale del lungo becco, identico all'ago di una macchina da cucire.
414|Croccolone|Gallinago media|Great Snipe|Limicoli|M scarso / Irr.|Prati umidi, risaie allagate primaverili|Tier 1 · Ricorrente|27-29|Compie uno dei voli migratori più veloci sulla terraferma: quasi 7000 km in tre giorni senza fermarsi. I maschi si sfidano in lek notturni.
415|Falaropo beccolargo|Phalaropus fulicarius|Red Phalarope|Limicoli|Accidentale|Laghi, lagune costiere, mare aperto|Tier 2 · Accidentale|20-22|Trascorre quasi tutto l'inverno in pieno oceano, lontano dalle coste. In estate la femmina diventa interamente rosso mattone sotto.
416|Piro-piro terek|Xenus cinereus|Terek Sandpiper|Limicoli|Accidentale|Foci fluviali, lagune fangose|Tier 2 · Accidentale|22-25|Inconfondibile per il lungo becco nettamente curvato all'insù e le zampette giallo-arancio. Insegue granchi correndo velocissimo sul fango.
417|Piro-piro macchiato|Actitis macularius|Spotted Sandpiper|Limicoli|Accidentale|Risaie, rive di fiumi e laghi|Tier 4 · Rarità|18-20|Gemello americano del piro-piro piccolo, ma in estate sfoggia grossi pois neri rotondi sul petto bianco e dondola la coda senza sosta.
418|Totano zampegialle minore|Tringa flavipes|Lesser Yellowlegs|Limicoli|Accidentale|Zone umide costiere, prati allagati|Tier 3 · Raro|23-25|Elegante limicolo nordamericano dalle lunghissime zampe giallo limone brillante e groppone bianco squadrato.
419|Piovanello di Baird|Calidris bairdii|Baird's Sandpiper|Limicoli|Accidentale|Saline, lagune costiere fangose|Tier 3 · Raro|14-17|Piccolo piovanello americano dalle ali lunghissime che sporgono nettamente oltre la coda. Nidifica nell'estremo Artico.
420|Piovanello occidentale|Calidris mauri|Western Sandpiper|Limicoli|Accidentale|Zone umide interne e costiere|Tier 4 · Rarità|14-17|Piccolo limicolo americano dal becco leggermente ricurvo e piedi parzialmente palmati. Rarissimo vagabondo in Europa.
421|Piovanello groppabianca|Calidris fuscicollis|White-rumped Sandpiper|Limicoli|Accidentale|Lagune costiere, pantani salmastri|Tier 4 · Rarità|15-18|Simile al piovanello di Baird ma riconoscibile in volo per il netto groppone bianco candido. Compie voli non-stop fino alla Terra del Fuoco.
422|Piovanello fulvo|Calidris subruficollis|Buff-breasted Sandpiper|Limicoli|Accidentale|Prati rasati, barene, argini erbosi|Tier 3 · Raro|18-20|Piovanello americano dal viso dolce e color camoscio uniforme. Preferisce prati rasati e campi da golf alle classiche fanghiglie.
423|Piovanello pettorale|Calidris melanotos|Pectoral Sandpiper|Limicoli|Accidentale regolare|Risaie, valli arginate, fanghiglie costiere|Tier 2 · Accidentale|19-23|Il più regolare tra i limicoli americani in Italia, con netto stacco tra il petto fittamente striato e il ventre candido.
424|Pavoncella testagrigia|Vanellus cinereus|Gray-headed Lapwing|Limicoli|Accidentale|Risaie, zone umide e prati allagati|Tier 4 · Rarità|34-37|Grande pavoncella asiatica dalla testa grigio cenere e zampe gialle. Rarissima in Europa, è stata una comparsa sensazionale.
425|Corriere asiatico|Anarhynchus asiaticus|Caspian Plover|Limicoli|Accidentale|Steppe salmastre, saline e spiagge|Tier 4 · Rarità|18-20|Elegante corriere delle steppe centro-asiatiche dalle ali lunghe e sottili. Il maschio estivo ha una fascia castana bordata di nero sul petto.
426|Piro-piro codalunga|Bartramia longicauda|Upland Sandpiper|Limicoli|Accidentale|Praterie, aeroporti, campagne aperte|Tier 4 · Rarità|28-32|Limicolo americano delle praterie che si posa spesso sui pali delle recinzioni. Il suo fischio malinconico ricorda il vento nelle pianure.
427|Beccaccino stenuro|Gallinago stenura|Pin-tailed Snipe|Limicoli|Accidentale|Prati allagati, risaie e zone umide|Tier 4 · Rarità|25-27|Beccaccino asiatico quasi indistinguibile dal comune se non per le 26 penne della coda sottili come aghi che vibrano in volo.
428|Falaropo di Wilson|Phalaropus tricolor|Wilson's Phalarope|Limicoli|Accidentale|Saline, lagune costiere e bacini bassi|Tier 4 · Rarità|22-24|Il più grande e terrestre dei falaropi, originario delle Americhe. Anche qui la femmina è la più colorata e corteggia il maschio.
429|Pettegola americana|Tringa semipalmata|Willet|Limicoli|Accidentale|Lagune costiere e foci fluviali|Tier 4 · Rarità|33-41|Grande limicolo nordamericano grigio posato, ma in volo esplode in un vistoso disegno alare bianco e nero a contrasto.
430|Piovanello acuminato|Calidris acuminata|Sharp-tailed Sandpiper|Limicoli|Accidentale|Saline, risaie e lagune fangose|Tier 4 · Rarità|17-22|Cugino siberiano del piovanello pettorale, ma con corona color ruggine brillante e petto caldo sfumato senza stacco netto.
431|Gambecchio collorosso|Calidris ruficollis|Red-necked Stint|Limicoli|Accidentale|Saline e distese fangose costiere|Tier 4 · Rarità|13-16|Gemello asiatico del gambecchio comune, che in estate sfoggia faccia e gola rosso mattone acceso.
432|Gambecchio americano|Calidris minutilla|Least Sandpiper|Limicoli|Accidentale|Lagune fangose, saline e risaie|Tier 4 · Rarità|13-15|Il limicolo più piccolo del mondo: pesa appena 20 grammi e ha zampette giallastre per camminare sul fango.
433|Gazza marina minore|Alle alle|Dovekie|Stercoraridi e Alcidi|Accidentale storico|Mare aperto (Mar Ligure)|Leggendaria Storica|19-21|Minuscolo alcide artico dal becco cortissimo che nidifica a milioni sulle scogliere della Groenlandia. Leggendaria rarità nei mari italiani.
434|Labbo codalunga|Stercorarius longicaudus|Long-tailed Jaeger|Stercoraridi e Alcidi|Accidentale|Lagune costiere, mare aperto|Tier 2 · Accidentale|48-53|Lo stercorario più elegante e leggero, con lunghissime timoniere centrali flessibili. Nell'Artico dipende quasi del tutto dai lemming.
435|Stercorario maggiore|Stercorarius skua|Great Skua|Stercoraridi e Alcidi|Accidentale / W scarso|Acque marine pelagiche e costiere|Tier 3 · Raro|53-58|Massiccio pirata dei mari del Nord color bruno scuro con lampi bianchi sulle ali. Non teme di attaccare persino le grandi sule.
436|Uria di Brünnich|Uria lomvia|Thick-billed Murre|Stercoraridi e Alcidi|Accidentale|Acque marine costiere e pelagiche|Tier 4 · Rarità|40-44|Alcide artico simile a un piccolo pinguino volante, con una sottile linea bianca lungo il margine del becco. Si tuffa oltre i 100 metri.
437|Uria comune|Uria aalge|Common Murre|Stercoraridi e Alcidi|Accidentale|Acque marine costiere (Mar Ligure, Tirreno)|Tier 4 · Rarità|38-43|Depone un unico uovo a forma di pera direttamente sulla roccia nuda: la forma a cono gli impedisce di rotolare giù dalla scogliera.
438|Gabbiano di Sabine|Xema sabini|Sabine's Gull|Laridi e Sternidi|Accidentale|Coste marine, porti e foci fluviali|Tier 4 · Rarità|27-32|Gabbiano artico dalla coda leggermente forcuta e un inconfondibile disegno alare tricolore (nero, bianco e grigio) a triangoli.
439|Gabbiano testagrigia|Chroicocephalus cirrocephalus|Gray-hooded Gull|Laridi e Sternidi|Accidentale|Pantani costieri, lagune salmastre|Tier 4 · Rarità|38-42|Gabbiano afro-sudamericano dal cappuccio grigio perla bordato di nero, iride chiara e becco rosso scuro.
440|Gabbiano sghignazzante|Leucophaeus atricilla|Laughing Gull|Laridi e Sternidi|Accidentale|Coste sabbiose, foci fluviali|Tier 4 · Rarità|39-46|Gabbiano americano dal cappuccio nero e dorso grigio scuro. Deve il nome al suo richiamo stridulo che ricorda una risata.
441|Gabbiano di Franklin|Leucophaeus pipixcan|Franklin's Gull|Laridi e Sternidi|Accidentale|Foci fluviali, porti|Tier 4 · Rarità|32-36|Elegante gabbiano delle praterie americane che d'estate sfoggia un delicato riflesso rosa sul petto e larghe mezzelune bianche attorno agli occhi.
442|Gabbiano di Pallas|Ichthyaetus ichthyaetus|Pallas's Gull|Laridi e Sternidi|Accidentale|Saline, lagune costiere|Tier 4 · Rarità|58-67|Gigantesco gabbiano delle steppe asiatiche dal cappuccio nero corvino e becco giallo con punta rossa e nera.
443|Gabbiano del Delaware|Larus delawarensis|Ring-billed Gull|Laridi e Sternidi|Accidentale|Lagune, porti, grandi specchi d'acqua|Tier 4 · Rarità|43-49|Gabbiano nordamericano molto comune in patria, riconoscibile dall'anello nero netto attorno al becco giallo e dagli occhi chiari.
444|Gabbiano glauco|Larus hyperboreus|Glaucous Gull|Laridi e Sternidi|Accidentale|Grandi fiumi, porti, discariche|Tier 4 · Rarità|62-68|Gigantesco gabbiano artico dalle ali completamente bianche in punta, privo di qualsiasi macchia nera. Soprannominato 'gabbiano borgomastro'.
445|Sterna codalunga|Sterna paradisaea|Arctic Tern|Laridi e Sternidi|Accidentale|Grandi laghi, lagune costiere|Tier 2 · Accidentale|33-36|Detiene il record assoluto di migrazione animale: vola ogni anno dall'Artico all'Antartide e ritorno, percorrendo fino a 80.000 km l'anno.
446|Sterna reale africana|Thalasseus albididorsalis|West African Crested Tern|Laridi e Sternidi|Accidentale|Coste marine, porti|Tier 3 · Raro|45-51|Grande sterna elegante dal lungo becco arancio-rosso e ciuffo nero sulla nuca, proveniente dalle coste dell'Africa occidentale.
447|Sterna scura|Onychoprion fuscatus|Sooty Tern|Laridi e Sternidi|Accidentale storico|Mare aperto e coste marine|Leggendaria Storica|36-45|Sterna tropicale pelagica nera sopra e bianca sotto: dopo aver lasciato il nido può restare in volo continuo sull'oceano per 3 o 4 anni senza posarsi.
448|Sterna del Dougall|Sterna dougallii|Roseate Tern|Laridi e Sternidi|Accidentale|Coste marine, lagune e isole|Tier 4 · Rarità|33-36|Sterna chiarissima dalle timoniere filiformi e petto sfumato di rosa in primavera. Tra gli uccelli marini più eleganti d'Europa.
449|Gabbiano di Ross|Rhodostethia rosea|Ross's Gull|Laridi e Sternidi|Accidentale|Lagune costiere, porti e foci fluviali|Tier 4 · Rarità|29-31|Mitico gabbiano artico dalla coda a cuneo, petto rosa confetto e sottile collare nero in amore. Il santo graal del birdwatching.
450|Gabbiano eburneo|Pagophila eburnea|Ivory Gull|Laridi e Sternidi|Accidentale|Porti, coste marine e grandi specchi d'acqua|Tier 4 · Rarità|40-43|Interamente bianco avorio puro con zampe nere, vive tra i ghiacci perenni seguendo gli orsi polari per nutrirsi degli avanzi di foca.
451|Gabbiano di Bonaparte|Chroicocephalus philadelphia|Bonaparte's Gull|Laridi e Sternidi|Accidentale|Lagune costiere, porti e grandi fiumi|Tier 4 · Rarità|28-30|Piccolo gabbiano americano simile al comune ma dal becco sottilissimo nero e ali con triangolo bianco lucente. Unico gabbiano che nidifica sugli alberi.
452|Gabbiano della Vega|Larus vegae|Vega Gull|Laridi e Sternidi|Accidentale|Lagune costiere, foci e discariche|Tier 4 · Rarità|60-68|Grande gabbiano della Siberia nord-orientale dal dorso grigio scuro e zampe rosate. Una delle rarità più estreme registrate in Italia.
453|Gabbiano d'Islanda|Larus glaucoides|Iceland Gull|Laridi e Sternidi|Accidentale|Porti, coste marine e grandi laghi|Tier 4 · Rarità|52-60|Elegante gabbiano artico dalla testa tonda e ali interamente bianche in punta, più piccolo e aggraziato del gabbiano glauco.
454|Nibbio bianco|Elanus caeruleus|Black-winged Kite|Rapaci diurni|Accidentale / In esp.|Campagne aperte, praterie, pascoli|Tier 2 · Accidentale|31-35|Piccolo rapace bianco e grigio dagli occhi rosso rubino. Fa lo 'spirito santo' controvento come un gheppio e si sta espandendo in Europa.
455|Grifone di Rüppell|Gyps rueppelli|Rüppell's Griffon|Rapaci diurni|Accidentale|Rilievi montani, colonie di grifoni|Tier 3 · Raro|85-97|Detiene il record assoluto di quota di volo tra tutti gli uccelli: un individuo è stato registrato a ben 11.300 metri d'altitudine.
456|Aquila anatraia minore|Clanga pomarina|Lesser Spotted Eagle|Rapaci diurni|Accidentale / M scarso|Zone umide costiere, foreste planiziali|Tier 2 · Accidentale|55-65|Aquila forestale dell'Europa orientale, spesso caccia anfibi e roditori camminando a terra nei prati umidi.
457|Aquila anatraia maggiore|Clanga clanga|Greater Spotted Eagle|Rapaci diurni|W scarso / Irr.|Lagune costiere, grandi valli arginate|Tier 1 · Ricorrente|59-71|Massiccia aquila bruno cioccolato legata alle grandi zone umide. Pochissimi esemplari svernano ogni anno nelle valli del Nord Italia.
458|Aquila delle steppe|Aquila nipalensis|Steppe Eagle|Rapaci diurni|Accidentale|Isole pelagiche, rotte migratorie|Tier 3 · Raro|62-81|Grande aquila asiatica riconoscibile per la bocca amplissima che arriva fino a dietro l'occhio. Migra a migliaia attraverso il Medio Oriente.
459|Aquila imperiale|Aquila heliaca|Eastern Imperial Eagle|Rapaci diurni|Accidentale|Lagune costiere, pianure aperte|Tier 3 · Raro|72-84|Maestosa aquila dalla nuca dorata e vistose 'spalline' bianche sul dorso scuro. Nidifica su grandi alberi isolati nelle pianure dell'Est.
460|Sparviere levantino|Tachyspiza brevipes|Levant Sparrowhawk|Rapaci diurni|Accidentale|Stretto di Messina, rotte migratorie|Tier 3 · Raro|32-38|Cugino orientale dello sparviere dalle ali più appuntite e punte nere. Migra in enormi stormi compatti attraverso il Bosforo e Israele.
461|Aquila di mare|Haliaeetus albicilla|White-tailed Eagle|Rapaci diurni|W scarso / Irr.|Lagune nord-adriatiche, delta del Po|Tier 1 · Ricorrente|76-92|Enorme aquila dalle ali rettangolari come 'porte volanti' e coda bianca a cuneo. Caccia pesci e anatre lungo le coste e i grandi delta.
462|Poiana calzata|Buteo lagopus|Rough-legged Hawk|Rapaci diurni|Accidentale|Campagne aperte, bonifiche pianeggianti|Tier 3 · Raro|50-60|Poiana artica dalle zampe piumate fino alle dita e coda bianca con larga banda nera finale. Fa spesso lo 'spirito santo' sulle campagne.
463|Poiana codabianca|Buteo rufinus|Long-legged Buzzard|Rapaci diurni|Accidentale|Isole pelagiche, steppe e colline aride|Tier 2 · Accidentale|50-65|Grande poiana calda color ruggine con testa chiara e coda chiara priva di barre. Abita steppe e rilievi aridi del Mediterraneo orientale.
464|Poiana codarossa|Buteo jamaicensis|Red-tailed Hawk|Rapaci diurni|Accidentale|Colline alberate, campagne|Tier 4 · Rarità|45-65|Il rapace più celebre del Nord America: il suo grido stridulo viene doppiato nei film al posto di quello dell'aquila di mare testabianca.
465|Sacro|Falco cherrug|Saker Falcon|Rapaci diurni|M scarso / W irr.|Steppe, campagne aperte, zone umide|Tier 1 · Ricorrente|47-55|Potente falco delle steppe, protagonista millenario della falconeria. Caccia citelli e uccelli inseguendoli con potente volo orizzontale.
466|Falco fuligginoso|Falco concolor|Sooty Falcon|Rapaci diurni|Accidentale|Isole pelagiche (Linosa)|Tier 4 · Rarità|32-36|Elegante falco grigio fumo dei deserti africani e arabi. Come il falco della Regina, nidifica in tarda estate per sfruttare il passo autunnale.
467|Falco pecchiaiolo orientale|Pernis ptilorhynchus|Crested Honey-buzzard|Rapaci diurni|Accidentale|Rotte migratorie (Stretto di Messina, isole)|Tier 4 · Rarità|57-68|Cugino asiatico del falco pecchiaiolo, più grande e con sei 'dita' sulle punte alari invece di cinque. Ghiotto di larve d'api e vespe.
468|Aquila rapace|Aquila rapax|Tawny Eagle|Rapaci diurni|Accidentale storico|Pianure aperte e rilievi|Leggendaria Storica|62-75|Robusta aquila africana dal piumaggio fulvo-dorato. Nota per la sua abitudine di rubare prede ad altri rapaci direttamente in volo.
469|Aquila imperiale spagnola|Aquila adalberti|Spanish Imperial Eagle|Rapaci diurni|Accidentale|Rilievi e zone umide costiere|Tier 4 · Rarità|74-85|Tra i rapaci più rari d'Europa, endemica della Penisola Iberica, con spettacolari bordi anteriori bianchi sulle ali scure.
470|Falco dell'Amur|Falco amurensis|Amur Falcon|Rapaci diurni|Accidentale|Campagne aperte, isole pelagiche|Tier 4 · Rarità|28-31|Piccolo falco asiatico che compie la migrazione oceanica più lunga tra i rapaci: attraversa l'intero Oceano Indiano dall'India all'Africa.
471|Allocco degli Urali|Strix uralensis|Ural Owl|Rapaci notturni|SB loc.|Faggete e abetine mature (Friuli/Veneto)|Tier 1 · Ricorrente|50-61|Grande allocco pallido dalla coda lunghissima. Estremamente protettivo verso il nido, non esita ad attaccare chiunque si avvicini ai pulcini.
472|Amazzone fronteblu|Amazona aestiva|Turquoise-fronted Amazon|Psittaciformi|Alloctono provvisorio|Parchi urbani (Genova, Liguria)|Tier 2 · Accidentale|35-37|Pappagallo sudamericano verde brillante con fronte turchese e spalline rosse. Piccolo nucleo introdotto nei parchi di Genova.
473|Cuculo americano|Coccyzus americanus|Yellow-billed Cuckoo|Cuculiformi|Accidentale|Boschetti costieri e isole tirreniche|Tier 4 · Rarità|28-32|Cuculo americano dal becco giallo e grandi macchie bianche sotto la coda. A differenza del cuculo europeo, di solito costruisce il proprio nido.
474|Cuculo occhinero|Coccyzus erythropthalmus|Black-billed Cuckoo|Cuculiformi|Accidentale storico|Boschi e siepi costiere|Leggendaria Storica|28-31|Cugino americano dal becco tutto nero e anello oculare rosso. I suoi passaggi in Europa sono legati a violente tempeste autunnali atlantiche.
475|Succiacapre collorosso|Caprimulgus ruficollis|Red-necked Nightjar|Caprimulgiformi|Accidentale|Macchia mediterranea, pinete e garighe|Tier 4 · Rarità|30-32|Più grande e chiaro del succiacapre comune, con un bel collare rossiccio. Il suo canto notturno è un ritmico 'ku-tok, ku-tok'.
476|Succiacapre egiziano|Caprimulgus aegyptius|Egyptian Nightjar|Caprimulgiformi|Accidentale|Ambienti aridi sabbiosi, isole pelagiche|Tier 4 · Rarità|24-26|Fantasma color sabbia chiarissima dei deserti nordafricani. Perfettamente invisibile quando riposa sulla sabbia nuda in pieno giorno.
477|Rondone cafro|Apus caffer|White-rumped Swift|Apodiformi|Accidentale|Falesie, pareti rocciose, gole montane|Tier 3 · Raro|14-15|Rondone africano snello con coda profondamente forcuta e groppone bianco. Usurpa spesso i nidi a fiasco delle rondini rossicce.
478|Rondone del Pacifico|Apus pacificus|Pacific Swift|Apodiformi|Accidentale|Centri abitati, cieli aperti|Tier 3 · Raro|17-18|Grande rondone asiatico dal groppone bianco e ventre squamato. Un singolo individuo è tornato fedelmente in Alto Adige per più anni.
479|Rondone indiano|Apus affinis|Little Swift|Apodiformi|Accidentale|Centri abitati, coste rocciose|Tier 3 · Raro|12|Piccolo rondone africano dalla coda tronca e groppone bianco ampio. Costruisce colonie di nidi di piume e saliva sotto ponti e tettoie.
480|Martin pescatore bianco e nero|Ceryle rudis|Pied Kingfisher|Coraciiformi e Bucerotiformi|Accidentale|Coste marine, porti e foci fluviali|Tier 4 · Rarità|25-29|L'unico martin pescatore al mondo capace di fare lo 'spirito santo' a lungo sull'acqua aperta prima di tuffarsi, vestito di bianco e nero.
481|Gruccione egiziano|Merops persicus|Blue-cheeked Bee-eater|Coraciiformi e Bucerotiformi|Accidentale|Isole pelagiche, zone umide costiere|Tier 3 · Raro|27-31|Splendido gruccione verde smeraldo con gola castana e guance azzurre. Caccia soprattutto grandi libellule sopra le zone umide.
482|Allodola del deserto|Ammomanes cinctura|Bar-tailed Lark|Allodole e Rondini|Accidentale|Isole pelagiche, ambienti aridi rocciosi|Tier 4 · Rarità|14-15|Delicata allodola color sabbia rosata con una netta banda nera in punta alla coda. Perfettamente adattata ai deserti sassosi del Sahara.
483|Allodola golagialla|Eremophila alpestris|Horned Lark|Allodole e Rondini|Accidentale|Praterie alpine d'alta quota, coste|Tier 4 · Rarità|16-17|Sfoggia una maschera gialla e nera e due piccoli ciuffetti di piume come corna sulla testa. Abita le tundre e le praterie d'alta quota.
484|Allodola beccocurvo|Alaemon alaudipes|Greater Hoopoe-Lark|Allodole e Rondini|Accidentale|Ambienti aridi sabbiosi, isole pelagiche|Tier 4 · Rarità|19-23|Sembra un'upupa color sabbia con lungo becco ricurvo. In volo mostra vistose fasce alari bianche e nere e compie acrobazie verticali.
485|Allodola alibianche|Alauda leucoptera|White-winged Lark|Allodole e Rondini|Accidentale|Steppe e praterie aperte|Tier 4 · Rarità|17-19|Allodola delle steppe russe dal vertice castano e un ampio bordo bianco sulle ali ben visibile in volo.
486|Calandra asiatica|Melanocorypha bimaculata|Bimaculated Lark|Allodole e Rondini|Accidentale|Steppe aride, incolti e isole pelagiche|Tier 4 · Rarità|16-17|Simile alla calandra ma con coda più corta e punta bianca, priva del bordo alare bianco. Vive nelle steppe rocciose d'Asia.
487|Calandra nera|Melanocorypha yeltoniensis|Black Lark|Allodole e Rondini|Accidentale|Steppe e pianure aperte|Tier 4 · Rarità|19-21|Il maschio è l'unica allodola completamente nero corvino con becco chiaro, spettacolare contrasto contro la neve delle steppe kazake.
488|Allodola del Dupont|Chersophilus duponti|Dupont's Lark|Allodole e Rondini|Accidentale|Garighe aride e steppe|Tier 4 · Rarità|17-18|Allodola schivissima dal becco lungo e ricurvo che corre rasoterra tra i cespugli come un topo. Canta soprattutto prima dell'alba.
489|Calandrina asiatica|Alaudala heinei|Turkestan Short-toed Lark|Allodole e Rondini|Accidentale|Steppe salmastre e praterie aride|Tier 4 · Rarità|13-14|Piccola allodola delle steppe salmastre centro-asiatiche, separata di recente dalla calandrina mediterranea.
490|Cutrettola orientale|Motacilla tschutschensis|Eastern Yellow Wagtail|Motacillidi e Affini|Accidentale|Zone umide costiere, prati salmastri|Tier 3 · Raro|15-16|Gemella orientale della cutrettola, distinta soprattutto per il suo richiamo più aspro e ronzante e per la genetica.
491|Cutrettola testagialla|Motacilla citreola|Citrine Wagtail|Motacillidi e Affini|Accidentale|Zone umide, risaie, isole pelagiche|Tier 3 · Raro|15.5-17|Il maschio primaverile è abbagliante: testa e ventre giallo limone puro con collare nero sulla nuca. Ama paludi e prati allagati.
492|Calandro di Blyth|Anthus godlewskii|Blyth's Pipit|Motacillidi e Affini|Accidentale|Isole pelagiche, praterie aride|Tier 4 · Rarità|15-17|Pispola asiatica intermedia tra calandro e calandro maggiore, con unghia posteriore corta e richiamo nasale caratteristico.
493|Prispolone indiano|Anthus hodgsoni|Olive-backed Pipit|Motacillidi e Affini|Accidentale|Isole pelagiche, boschetti costieri|Tier 2 · Accidentale|14.5-15.5|Simile al prispolone ma con dorso verde oliva liscio, petto fortemente macchiato di nero e una netta coppia di macchie chiare-scure dietro l'orecchio.
494|Spioncello americano|Anthus rubescens|American Pipit|Motacillidi e Affini|Accidentale|Isole pelagiche, praterie costiere|Tier 4 · Rarità|15-17|Spioncello nordamericano dalle zampe scure e anello oculare chiaro. Cammina dondolando la coda tra le pietre costiere.
495|Spioncello marino|Anthus petrosus|Rock Pipit|Motacillidi e Affini|Accidentale|Coste rocciose, scogliere, porti|Tier 4 · Rarità|16-17|Cugino costiero dello spioncello, più scuro e oliva, strettamente legato alle scogliere battute dalle maree dell'Atlantico e del Mare del Nord.
496|Sordone golanera|Prunella atrogularis|Black-throated Accentor|Motacillidi e Affini|Accidentale|Greti fluviali cespugliosi, macchie|Tier 3 · Raro|15|Elegante passera scopaiola degli Urali con maschera e gola nero velluto bordate da un lungo sopracciglio giallo-ocra.
497|Passera scopaiola siberiana|Prunella montanella|Siberian Accentor|Motacillidi e Affini|Accidentale storico|Boscaglie e siepi montane|Leggendaria Storica|14.5|Sfoggia corona bruna, maschera nera e sopracciglio giallo caldo. Rarità storica pre-1950 in Italia, proveniente dalla taiga siberiana.
498|Spioncello siberiano|Anthus japonicus|Siberian Pipit|Motacillidi e Affini|Accidentale|Prati umidi, risaie e zone costiere|Tier 4 · Rarità|15-17|Cugino asiatico dello spioncello americano, con zampe chiare e forti striature nere sul petto bianco.
499|Beccofrusone|Bombycilla garrulus|Bohemian Waxwing|Bombycillidi e Vireonidi|W invasivo / Irr.|Parchi urbani, alberature con bacche|Tier 4 · Rarità|18|Elegante ciuffo setoso e gocce rosse simili a ceralacca sulle punte delle ali. D'inverno scende in invasioni spettacolari ghiotto di bacche fermentate.
500|Vireo occhirossi|Vireo olivaceus|Red-eyed Vireo|Bombycillidi e Vireonidi|Accidentale|Isole pelagiche (Lampedusa)|Tier 4 · Rarità|12-13|Passeriforme americano verde oliva dagli occhi rosso rubino. È il vagabondo nordamericano più frequente a raggiungere l'Europa in autunno.
501|Tordo oscuro|Turdus obscurus|Eyebrowed Thrush|Tordi e Muscicapidi|Accidentale|Isole pelagiche, boschi montani|Tier 4 · Rarità|21-23|Tordo siberiano slanciato dal netto sopracciglio bianco, fianchi arancio caldo e testa grigia nel maschio.
502|Usignolo maggiore|Luscinia luscinia|Thrush Nightingale|Tordi e Muscicapidi|Accidentale|Siepi dense, macchie fluviali e costiere|Tier 3 · Raro|16-17|Cugino orientale dell'usignolo comune, più grigio e con petto squamato. Il suo canto è ancora più potente e ritmato, ricco di note scoppiettanti.
503|Codazzurro|Tarsiger cyanurus|Red-flanked Bluetail|Tordi e Muscicapidi|Accidentale|Boschetti costieri, isole tirreniche|Tier 4 · Rarità|13-14|Gioiello della taiga siberiana: coda azzurro brillante e fianchi arancioni. I maschi adulti diventano interamente blu cobalto sopra.
504|Codirosso algerino|Phoenicurus moussieri|Moussier's Redstart|Tordi e Muscicapidi|Accidentale|Isole pelagiche, macchia mediterranea arida|Tier 2 · Accidentale|12-13|Codirosso nordafricano piccolo e sgargiante: il maschio unisce petto arancio fuoco, dorso nero e una fascia bianca a corona sulla testa.
505|Saltimpalo siberiano|Saxicola maurus|Siberian Stonechat|Tordi e Muscicapidi|Accidentale|Isole pelagiche, zone umide costiere|Tier 3 · Raro|12.5|Cugino asiatico del saltimpalo con groppone bianco candido privo di striature e sfumature molto più pallide.
506|Saltimpalo dell'Amur|Saxicola stejnegeri|Amur Stonechat|Tordi e Muscicapidi|Accidentale|Incolti, zone umide planiziali|Tier 4 · Rarità|12.5|Saltimpalo dell'Estremo Oriente asiatico, separato geneticamente dal siberiano. Protagonista di un celebre svernamento a Milano.
507|Culbianco isabellino|Oenanthe isabellina|Isabelline Wheatear|Tordi e Muscicapidi|Accidentale|Isole pelagiche, praterie costiere|Tier 2 · Accidentale|15-16.5|Grande culbianco color sabbia pallida dalla postura eretta e banda nera sulla coda molto ampia. Spesso nidifica nelle tane abbandonate dei roditori.
508|Monachella del deserto|Oenanthe deserti|Desert Wheatear|Tordi e Muscicapidi|Accidentale|Saline, spiagge sabbiose, ambienti aridi|Tier 2 · Accidentale|14.5-15|Unica monachella ad avere la coda quasi interamente nera fino alla base. Il maschio combina dorso sabbia e gola nero corvino.
509|Monachella dell'Atlante|Oenanthe seebohmi|Atlas Wheatear|Tordi e Muscicapidi|Accidentale|Isole pelagiche (Lampedusa)|Tier 3 · Raro|14.5-15.5|Specie nordafricana delle montagne dell'Atlante, simile al culbianco ma con la gola completamente nera nel maschio.
510|Monachella testabianca|Oenanthe leucopyga|White-crowned Wheatear|Tordi e Muscicapidi|Accidentale|Isole pelagiche (Lampedusa)|Tier 4 · Rarità|17-18|Monachella dei deserti rocciosi completamente nera lucida con calotta bianca candida negli adulti e coda bianca.
511|Pigliamosche pettirosso|Ficedula parva|Red-breasted Flycatcher|Tordi e Muscicapidi|M scarso / Irr.|Isole pelagiche, boschetti costieri|Tier 2 · Accidentale|11-12|Piccolo pigliamosche dell'Est Europa che tiene spesso la coda nera e bianca alzata a scatti. Il maschio ha la gola rosso-arancio come un pettirosso.
512|Balia semidalcollare|Ficedula semitorquata|Semicollared Flycatcher|Tordi e Muscicapidi|Accidentale|Coste tirreniche, isole|Tier 3 · Raro|12-13|Balia orientale intermedia tra la nera e quella dal collare, con un mezzo collare bianco sul collo e una barra alare bianca in più.
513|Balia dell'Atlante|Ficedula speculigera|Atlas Flycatcher|Tordi e Muscicapidi|Accidentale|Isole tirreniche (Ventotene)|Tier 4 · Rarità|12-13|Balia nordafricana delle foreste di cedri dell'Atlante, molto simile alla balia nera ma con macchia frontale e specchio alare più ampi.
514|Tordo dorato|Zoothera aurea|White's Thrush|Tordi e Muscicapidi|Accidentale|Boschi maturi e parchi costieri|Tier 4 · Rarità|27-30|Grande tordo siberiano dorato, interamente coperto di squame nere a mezzaluna che lo rendono mimetico tra le foglie morte.
515|Tordo di Swainson|Catharus ustulatus|Swainson's Thrush|Tordi e Muscicapidi|Accidentale|Boschetti costieri e isole tirreniche|Tier 4 · Rarità|16-19|Tordo migratore nordamericano dagli inconfondibili 'occhiali' color camoscio attorno agli occhi. Il suo canto è una spirale flautata ascendente.
516|Tordo guancegrigie|Catharus minimus|Gray-cheeked Thrush|Tordi e Muscicapidi|Accidentale storico|Boschetti costieri|Leggendaria Storica|16-18|Tordo americano schivo delle foreste boreali, dalle guance grigie uniformi prive di anello oculare. Rarità storica pre-1950.
517|Tordo eremita|Catharus guttatus|Hermit Thrush|Tordi e Muscicapidi|Accidentale storico|Boschetti costieri|Leggendaria Storica|15-18|Tordo nordamericano riconoscibile per la coda rosso ruggine che muove lentamente su e giù. Celebre per il suo canto etereo e cristallino.
518|Tordo siberiano|Geokichla sibirica|Siberian Thrush|Tordi e Muscicapidi|Accidentale storico|Boschi montani e collinari|Leggendaria Storica|22-24|Il maschio è grigio ardesia scurissimo attraversato da un sopracciglio bianco candido. Uno dei tordi più rari mai apparsi in Europa.
519|Tordo golarossa|Turdus ruficollis|Red-throated Thrush|Tordi e Muscicapidi|Accidentale|Boschi radi, siepi e frutteti|Tier 4 · Rarità|24-27|Tordo siberiano in cui il maschio sfoggia una vistosa bavaglia rosso mattone su gola e petto.
520|Tordo golanera|Turdus atrogularis|Black-throated Thrush|Tordi e Muscicapidi|Accidentale|Boschi montani, radure con bacche|Tier 3 · Raro|24-27|Tordo della taiga dal petto e dalla gola nero pece nel maschio. Compare sporadicamente sulle Alpi d'inverno in cerca di bacche.
521|Tordo di Naumann|Turdus naumanni|Naumann's Thrush|Tordi e Muscicapidi|Accidentale|Campagne alberate e boschi radi|Tier 4 · Rarità|23-25|Splendido tordo siberiano dal petto coperto di squame rosso-arancio calde e sopracciglio chiaro.
522|Tordo fosco|Turdus eunomus|Dusky Thrush|Tordi e Muscicapidi|Accidentale|Siepi, campagne alberate e boschi|Tier 4 · Rarità|23-25|Tordo dell'Estremo Oriente siberiano con dorso ruggine e petto percorso da una vistosa collana di macchie nere a squame.
523|Calliope|Calliope calliope|Siberian Rubythroat|Tordi e Muscicapidi|Accidentale storico|Sottobosco fitto e siepi|Leggendaria Storica|14-16|Il maschio porta sulla gola una gemma rosso rubino incandescente bordata di nero. Leggendaria rarità siberiana in Italia.
524|Balia mugimaki|Ficedula mugimaki|Mugimaki Flycatcher|Tordi e Muscicapidi|Accidentale|Boschetti costieri e isole|Tier 4 · Rarità|13-13.5|Minuscola balia dell'Asia orientale: il maschio è nero sopra, petto arancio acceso e un trattino bianco dietro l'occhio.
525|Saltimpalo bianconero|Saxicola caprata|Pied Bush Chat|Tordi e Muscicapidi|Accidentale|Incolti, zone arbustive e isole|Tier 4 · Rarità|13-14|Saltimpalo asiatico in cui il maschio è completamente nero corvino tranne il groppone e una fascia alare bianco candido.
526|Monachella dal cappuccio|Oenanthe monacha|Hooded Wheatear|Tordi e Muscicapidi|Accidentale|Ambiente roccioso arido, isole pelagiche|Tier 4 · Rarità|17-18|Grande monachella slanciata dei deserti mediorientali, con corona e ventre bianchi a contrasto con gola e dorso neri.
527|Monachella pica|Oenanthe pleschanka|Pied Wheatear|Tordi e Muscicapidi|Accidentale|Versanti rocciosi, coste e isole|Tier 4 · Rarità|14-15|Elegante monachella euroasiatica dal dorso nero, calotta bianca e coda a T nera strettissima. Nidifica sulle scogliere del Mar Nero.
528|Pagliarolo|Acrocephalus paludicola|Aquatic Warbler|Silvidi e Affini|M scarso / Raro|Canneti e cariceti palustri|Tier 4 · Rarità|12-13|Il passeriforme migratore più minacciato d'Europa continentale. Si distingue dal forapaglie per la netta striscia giallo crema in mezzo alla corona scura.
529|Cannaiola di Jerdon|Acrocephalus agricola|Paddyfield Warbler|Silvidi e Affini|Accidentale|Canneti costieri, isole|Tier 4 · Rarità|12-14|Piccola cannaiola asiatica color ruggine caldo con sopracciglio bianco netto bordato di scuro sopra. Ama i canneti bassi.
530|Canapino pallido occidentale|Iduna opaca|Western Olivaceous Warbler|Silvidi e Affini|Accidentale|Isole pelagiche (Marettimo, Lampedusa)|Tier 3 · Raro|13-14|Più grande e dal becco più pesante rispetto al canapino pallido orientale, proveniente da Spagna e Nord Africa.
531|Bigia padovana|Curruca nisoria|Barred Warbler|Silvidi e Affini|B loc. (Alpi) / M scarso|Siepi spinose, versanti arbustivi alpini|Tier 1 · Ricorrente|15.5-17|Grande silvide dall'occhio giallo acceso e ventre interamente barrato a onde scure. Spesso nidifica vicino alle averle piccole per protezione.
532|Bigia grossa orientale|Curruca crassirostris|Eastern Orphean Warbler|Silvidi e Affini|Accidentale|Macchia mediterranea, uliveti (Puglia)|Tier 4 · Rarità|15-16|Cugina balcanica della bigia grossa, dal becco più lungo e canto più secco e cadenzato.
533|Sterpazzolina occidentale|Curruca iberiae|Western Subalpine Warbler|Silvidi e Affini|M scarso / B loc.|Macchia mediterranea (Liguria, Piemonte)|Tier 2 · Accidentale|12-13|Forma occidentale della sterpazzolina, diffusa in Spagna e Liguria, distinguibile per il richiamo monotono e il petto più uniforme.
534|Silvia di Rüppell|Curruca ruppeli|Rüppell's Warbler|Silvidi e Affini|Accidentale|Isole pelagiche (Linosa)|Tier 3 · Raro|12.5-13.5|Splendida silvia del Mediterraneo orientale: il maschio ha testa e gola nero corvino separate da un mustacchio bianco candido.
535|Sterpazzola del deserto|Curruca deserti|African Desert Warbler|Silvidi e Affini|Accidentale|Isole pelagiche (Linosa)|Tier 4 · Rarità|11-12|Minuscola silvia color sabbia dorata dagli occhi giallo brillante. Segue spesso le monachelle del deserto per catturare gli insetti che smuovono.
536|Luì forestiero|Phylloscopus inornatus|Yellow-browed Warbler|Silvidi e Affini|M scarso / Regolare|Boschetti costieri, parchi, isole|Tier 2 · Accidentale|9.5-10.5|Minuscolo gioiello siberiano verde con due nette barre alari bianche e un lungo sopracciglio giallo. Ogni autunno compie misteriose migrazioni verso l'Europa.
537|Luì di Hume|Phylloscopus humei|Hume's Warbler|Silvidi e Affini|Accidentale|Boschetti lacustri e costieri|Tier 2 · Accidentale|9.5-10.5|Quasi gemello del luì forestiero ma più grigio, con zampe scure e un richiamo bisillabico discendente completamente diverso.
538|Luì di Pallas|Phylloscopus proregulus|Pallas's Leaf Warbler|Silvidi e Affini|Accidentale|Boschetti costieri, macchie ripariali|Tier 3 · Raro|9-9.5|Sembra un regolo siberiano con groppone giallo limone acceso e striscia centrale sulla corona. Sfarfalla davanti ai rami come una farfalla.
539|Luì di Radde|Phylloscopus schwarzi|Radde's Warbler|Silvidi e Affini|Accidentale|Isole pelagiche (Lampedusa)|Tier 4 · Rarità|12-13|Robusto luì siberiano dal becco spesso, zampe forti rosate e sopracciglio lunghissimo color crema. Si muove basso tra i cespugli.
540|Luì scuro|Phylloscopus fuscatus|Dusky Warbler|Silvidi e Affini|Accidentale|Stagni costieri, canneti e siepi|Tier 2 · Accidentale|11-12|Luì asiatico bruno scuro privo di toni verdi, che si tradisce nel fitto dei rovi col suo richiamo secco 'ciac-ciac' simile a due sassi.
541|Luì verdastro|Phylloscopus trochiloides|Greenish Warbler|Silvidi e Affini|Accidentale|Boschi misti, parchi alberati|Tier 3 · Raro|10-11|Piccolo luì verde oliva con una sola barra alare sottile e canto allegro e frettoloso. Esempio celebre di 'specie ad anello' attorno al Tibet.
542|Luì bianco orientale|Phylloscopus orientalis|Eastern Bonelli's Warbler|Silvidi e Affini|Accidentale|Isole tirreniche (Ventotene)|Tier 3 · Raro|11-12|Gemello balcanico del luì bianco, identico alla vista ma tradito dal richiamo secco e metallico 'ciup' simile a un passero.
543|Luì iberico|Phylloscopus ibericus|Iberian Chiffchaff|Silvidi e Affini|Accidentale|Isole tirreniche (Ventotene)|Tier 4 · Rarità|10-12|Quasi identico al luì piccolo ma leggermente più luminoso; il suo canto inconfondibile termina sempre con una rapida cascata di note.
544|Canapino levantino|Hippolais olivetorum|Olive-tree Warbler|Silvidi e Affini|Accidentale|Uliveti, macchia mediterranea e isole|Tier 4 · Rarità|16-18|Gigante tra i canapini, grigio-bruno con becco possente e pannello alare chiaro. Il suo canto è profondo, ritmico e gutturale.
545|Canapino calzato|Iduna caligata|Booted Warbler|Silvidi e Affini|Accidentale|Siepi costiere, tamerici e isole|Tier 4 · Rarità|11-12.5|Minuscolo canapino delle steppe russe, chiaro e pallido con ali corte e un'espressione dolce da piccolo silvide.
546|Cannaiola di Blyth|Acrocephalus dumetorum|Blyth's Reed Warbler|Silvidi e Affini|Accidentale|Siepi dense, canneti e boschetti costieri|Tier 4 · Rarità|12.5-14|Cannaiola nord-orientale grigio-oliva, maestra nell'imitare i canti altrui con un ritmo lento e cadenzato durante le notti estive.
547|Salciaiola fluviatile|Locustella fluviatilis|River Warbler|Silvidi e Affini|Accidentale|Boschetti umidi ripariali e siepi|Tier 4 · Rarità|14.5-16|Il suo canto estivo nei boschetti umidi è un ronzio ritmico meccanico simile a una macchina da cucire ('dze-dze-dze-dze').
548|Luì boreale|Phylloscopus borealis|Arctic Warbler|Silvidi e Affini|Accidentale|Boschetti costieri e isole|Tier 4 · Rarità|11.5-13|Luì della tundra nordica e siberiana con lungo sopracciglio bianco, una barra alare chiara e un richiamo ronzante. Migra fino al Sud-Est asiatico.
549|Sterpazzola nana asiatica|Curruca nana|Asian Desert Warbler|Silvidi e Affini|Accidentale|Isole pelagiche, garighe aride|Tier 4 · Rarità|11-12|Cugina asiatica della sterpazzola del deserto, leggermente più grigia sopra, proveniente dalle steppe dell'Asia centrale.
550|Magnanina dell'Atlante|Curruca deserticola|Tristram's Warbler|Silvidi e Affini|Accidentale|Isole pelagiche (Lampedusa, Linosa)|Tier 4 · Rarità|11.5-12.5|Piccola magnanina nordafricana dalle ali ruggine vivo, gola chiara e coda lunga. Raro visitatore delle isole pelagiche.
551|Sterpazzolina di Ménétries|Curruca mystacea|Menetries's Warbler|Silvidi e Affini|Accidentale|Tamerici, macchia arida costiera|Tier 4 · Rarità|12-13|Simile all'occhiocotto ma con cappuccio grigio scuro opaco che sfuma sul dorso e gola rosata nel maschio.
552|Occhiocotto di Cipro|Curruca melanothorax|Cyprus Warbler|Silvidi e Affini|Accidentale|Macchia mediterranea e isole pelagiche|Tier 4 · Rarità|13-14|Nidificante endemica di Cipro: il maschio ha gola nera e ventre bianco fittamente macchiato di gocce nere a squame.
553|Usignolo del Giappone|Leiothrix lutea|Red-billed Leiothrix|Cince e Affini|Alloctono naturalizzato|Boschi collinari con fitto sottobosco (Toscana/Liguria)|Tier 1 · Ricorrente|15|Variopinto uccello asiatico dal becco rosso corallo, gola giallo-arancio e canto melodioso. Naturalizzato in vari boschi collinari italiani.
554|Panigrebe / Becco a cono golavinosa|Suthora webbiana|Vinous-throated Parrotbill|Cince e Affini|Alloctono localizzato|Canneti e saliceti (Palude Brabbia, Varese)|Tier 1 · Ricorrente|12|Minuscolo uccello asiatico dal becco corto a pappagallo e coda lunga. Unico nucleo europeo consolidato proprio nei canneti di Palude Brabbia.
555|Becco a cono golacenerina|Suthora alphonsiana|Ashy-throated Parrotbill|Cince e Affini|Alloctono localizzato|Canneti e saliceti (Palude Brabbia, Varese)|Tier 1 · Ricorrente|12|Gemello dalla gola grigia del panigrebe, coabita con lui nei canneti del Varesotto muovendosi in rumorosi gruppetti acrobatici.
556|Cinciarella algerina|Cyanistes teneriffae|African Blue Tit|Cince e Affini|SB (Pantelleria)|Macchia mediterranea e pinete (Pantelleria)|Tier 1 · Ricorrente|10.5-12|Versione nordafricana della cinciarella con cappuccio blu scuro quasi nero e dorso grigio-blu. In Italia nidifica solo a Pantelleria.
557|Cincia dalmatina|Poecile lugubris|Sombre Tit|Cince e Affini|Accidentale storico|Boschi radi e macchie montane (Alpi Orientali)|Leggendaria Storica|14|Grande cincia balcanica robusta e bruno-grigia con ampio bavaglino nero opaco. Rarità storica del Nord-Est italiano.
558|Averla maggiore meridionale|Lanius meridionalis|Iberian Gray Shrike|Rigogoli e Averle|Accidentale|Campagne alberate, brughiere|Tier 3 · Raro|24-25|Cugina mediterranea occidentale dell'averla maggiore, più scura sul dorso e con petto delicatamente sfumato di rosa.
559|Averla isabellina|Lanius isabellinus|Isabelline Shrike|Rigogoli e Averle|Accidentale|Foci fluviali, siepi costiere|Tier 4 · Rarità|16-18|Elegante averla centro-asiatica color sabbia pallida con coda color ruggine acceso e mascherina scura.
560|Averla del Turkestan|Lanius phoenicuroides|Red-tailed Shrike|Rigogoli e Averle|Accidentale|Zone umide costiere, siepi|Tier 3 · Raro|16-18|Averla del Turkestan dalla corona e coda rosso ruggine e nette parti inferiori biancastre. Preda grossi insetti nelle steppe.
561|Averla bruna|Lanius cristatus|Brown Shrike|Rigogoli e Averle|Accidentale|Zone umide costiere, macchie|Tier 4 · Rarità|17-20|Averla dell'Asia orientale interamente bruno calda sopra, con fronte bianca e forte mascherina nera sugli occhi.
562|Averla mascherata|Lanius nubicus|Masked Shrike|Rigogoli e Averle|Accidentale|Macchia mediterranea, isole pelagiche|Tier 4 · Rarità|17-18|La più piccola e snella delle averle, bianco e nero sopra con fianchi arancioni. A differenza delle altre, caccia spesso dentro le chiome.
563|Corvo collobruno|Corvus ruficollis|Brown-necked Raven|Corvidi e Storni|Accidentale|Isole pelagiche (Lampedusa)|Tier 4 · Rarità|52-56|Corvo dei deserti africani e mediorientali, più snello del corvo imperiale e con nuca e collo dai riflessi color bronzo-cioccolato.
564|Maina comune|Acridotheres tristis|Common Myna|Corvidi e Storni|Alloctono provvisorio|Aree costiere, parchi e zone antropizzate|Tier 3 · Raro|23-26|Storno asiatico bruno con testa nera e pelle gialla nuda attorno all'occhio. Opportunista e rumoroso, capace di imitare la voce umana.
565|Becco d'argento indiano|Euodice malabarica|Indian Silverbill|Passeri e Fringillidi|Alloctono naturalizzato|Giardini, parchi costieri, incolti (Liguria)|Tier 1 · Ricorrente|11|Piccolo estrildide color sabbia dal becco argenteo e groppone bianco. Introdotto e naturalizzato lungo la Riviera Ligure.
566|Bengali comune|Amandava amandava|Red Avadavat|Passeri e Fringillidi|Alloctono naturalizzato|Canneti, zone umide (Toscana, Lazio, Campania)|Tier 1 · Ricorrente|9-10|In abito nuziale il maschio è uno splendore rosso fragola punteggiato di bianco. Piccole colonie stabili vivono nei canneti tirrenici.
567|Fringuello africano|Fringilla spodiogenys|African Chaffinch|Passeri e Fringillidi|Accidentale|Isole pelagiche (Pantelleria, Lampedusa)|Tier 3 · Raro|14-16|Cugino nordafricano del fringuello, con dorso verde brillante, testa blu ardesia e petto delicatamente rosato.
568|Fanello nordico|Linaria flavirostris|Twite|Passeri e Fringillidi|Accidentale|Zone umide costiere, praterie|Tier 4 · Rarità|13-13.5|Simile al fanello ma dal becco giallo in inverno e groppone rosato nel maschio. Abita le brughiere ventose del Nord Europa.
569|Ciuffolotto delle pinete|Pinicola enucleator|Pine Grosbeak|Passeri e Fringillidi|Accidentale|Foreste di conifere alpine|Tier 4 · Rarità|19-22|Enorme fringillide della taiga boreale, il maschio è rosso lampone con due barre alari bianche. Così confidente da lasciarsi avvicinare a pochi metri.
570|Crociere fasciato|Loxia leucoptera|Two-barred Crossbill|Passeri e Fringillidi|Accidentale|Foreste montane di larice e abete|Tier 3 · Raro|14.5-16|Crociere nordico dalle punte del becco incrociate, riconoscibile per le due vistose fasce alari bianche candide.
571|Crociere delle pinete|Loxia pytyopsittacus|Parrot Crossbill|Passeri e Fringillidi|Accidentale|Pinete montane e alpestri|Tier 4 · Rarità|16-18|Il più robusto dei crocieri, armato di un becco enorme e tozzo da pappagallo specializzato nell'aprire le dure pigne di pino silvestre.
572|Zigolo golarossa|Emberiza leucocephalos|Pine Bunting|Zigoli|Accidentale / W irr.|Greti fluviali, campagne alberate|Tier 2 · Accidentale|16-17.5|Gemello siberiano dello zigolo giallo, ma sostituisce tutto il giallo con bianco puro e castano caldo sulla faccia.
573|Zigolo boschereccio|Emberiza rustica|Rustic Bunting|Zigoli|Accidentale|Greti fluviali, siepi, campagne|Tier 2 · Accidentale|14.5|Elegante zigolo della taiga con piccolo ciuffo sulla nuca, banda pettorale castana e testa bianca e nera nel maschio.
574|Zigolo minore|Emberiza pusilla|Little Bunting|Zigoli|Accidentale|Isole pelagiche, campagne costiere|Tier 2 · Accidentale|12-13.5|Minuscolo zigolo artico dalle guance castane bordate di nero e un fine anello oculare bianco. Il suo richiamo è un secco 'tic'.
575|Zigolo dal collare|Emberiza aureola|Yellow-breasted Bunting|Zigoli|Accidentale|Isole pelagiche (Linosa)|Tier 4 · Rarità|14-15.5|Un tempo tra gli zigoli più comuni d'Eurasia, oggi in pericolo critico. Il maschio è giallo oro sotto con maschera nera e dorso castano.
576|Zigolo mascherato|Emberiza spodocephala|Black-faced Bunting|Zigoli|Accidentale|Canneti e zone umide (Lombardia)|Tier 4 · Rarità|13.5-15|Zigolo asiatico dal ventre giallastro e testa verde-grigia con maschera nera attorno al becco. Raro visitatore invernale in Europa.
577|Migliarino di Pallas|Emberiza pallasi|Pallas's Bunting|Zigoli|Accidentale|Isole pelagiche (Linosa)|Tier 4 · Rarità|13-14.5|Versione siberiana più piccola e pallida del migliarino di palude, dal groppone chiarissimo e richiamo simile a un passero.
578|Zigolo delle nevi|Plectrophenax nivalis|Snow Bunting|Zigoli|W scarso / Irr.|Spiagge sabbiose, dune costiere, vette|Tier 1 · Ricorrente|16-17|In volo sembra un fiocco di neve grazie alle enormi fasce alari bianche. Sverna lungo le spiagge sabbiose e le dune invernali.
579|Zigolo di Lapponia|Calcarius lapponicus|Lapland Longspur|Zigoli|Accidentale|Praterie costiere, aeroporti, incolti|Tier 4 · Rarità|15-16|Zigolo della tundra artica dal collo castano e faccia nera in estate. Corre velocissimo a terra invece di saltellare.
580|Zigolo testarossa|Emberiza bruniceps|Red-headed Bunting|Zigoli|Accidentale|Campagne aperte, isole pelagiche|Tier 3 · Raro|16-17|Cugino centro-asiatico dello zigolo capinero, in cui il maschio sostituisce il cappuccio nero con una splendida testa rosso mattone.
581|Ortolano grigio|Emberiza caesia|Cretzschmar's Bunting|Zigoli|Accidentale|Isole pelagiche, pendii aridi sassosi|Tier 3 · Raro|15-16|Elegante cugino orientale dell'ortolano, con testa blu ardesia, gola ruggine e ventre color terracotta.
582|Bobolink|Dolichonyx oryzivorus|Bobolink|Itteridi (Passeriformi)|Accidentale|Isole pelagiche e praterie costiere|Tier 4 · Rarità|16-18|Itteride nordamericano in cui il maschio sembra indossare uno smoking al contrario: nero sotto e bianco-oro sul dorso. Migra fino all'Argentina.
583|Tortora orientale|Streptopelia orientalis|Oriental Turtle-Dove|Columbiformi|Accidentale|Campagne alberate, giardini, parchi|Tier 3 · Raro|32-34|Versione asiatica più grande e scura della tortora selvatica, con centro delle piume alari nero bordato di caldo color ruggine.
584|Tortora delle palme|Spilopelia senegalensis|Laughing Dove|Columbiformi|Accidentale / B loc.|Isole pelagiche (Pantelleria, Lampedusa)|Tier 2 · Accidentale|25-27|Piccola tortora africana dal petto rosato punteggiato di nero e ali grigio-blu. Il suo tubare ritmico ricorda una breve risata sommessa.`;

/**
 * ============================================================================
 * 2. PARSING CATALOGHI BIRDDEX (REGIONALE 264 · NAZIONALE 337 · MISTERIOSI 247)
 * ============================================================================
 */
function parseAvgLengthCm(sizeRaw) {
  if (!sizeRaw) return null;
  const cleaned = String(sizeRaw).replace(/,/g, '.').trim();
  const parts = cleaned.split('-').map(p => parseFloat(p.trim())).filter(n => !Number.isNaN(n));
  if (!parts.length) return null;
  const avg = parts.length >= 2 ? (parts[0] + parts[1]) / 2 : parts[0];
  return Math.round(avg * 10) / 10;
}

function buildEmbeddedNationalDex() {
  const spBySci = new Map(SPECIES_DB.map(s => [s.sci.toLowerCase(), s]));
  return EMBEDDED_DEX_RAW.trim().split('\n').map(line => {
    const [idStr, it, sci, en, group, fenologia, habitat, rarity] = line.split('|');
    const dexId = parseInt(idStr, 10);
    const sciNorm = (sci || '').trim().toLowerCase();
    const base = spBySci.get(sciNorm);
    const meta = DEX_META_BY_ID[dexId];
    const code = EBIRD_CODE_BY_SCI[sciNorm] || (base ? base.code : `nat_${dexId}`);
    const lengthCm = (meta && parseAvgLengthCm(meta[0])) || (base ? base.lengthCm : 22);

    return {
      dexId,
      dexNum: `#${String(dexId).padStart(3, '0')}`,
      code,
      it: (it || '').trim(),
      sci: (sci || '').trim(),
      en: (en || '').trim(),
      order: base ? base.order : '',
      family: (group || '').trim(),
      group: (group || '').trim(),
      fenologia: (fenologia || '').trim(),
      habitat: (habitat || '').trim(),
      rarity: (rarity || 'Standard').trim(),
      lengthCm,
      dexEntry: meta ? meta[1] : '',
      lombardia: dexId <= 264
    };
  });
}

const EMBEDDED_NATIONAL_DEX = buildEmbeddedNationalDex();
const EMBEDDED_REGIONAL_DEX = EMBEDDED_NATIONAL_DEX.filter(s => s.dexId <= 264);

function buildEmbeddedMysteryDex() {
  const startId = EMBEDDED_NATIONAL_DEX.length + 1; // 338
  return EMBEDDED_MYSTERY_RAW.trim().split('\n').map((line, idx) => {
    const [, it, sci, en, group, fenologia, habitat, rarity, sizeRaw, dexEntry] = line.split('|');
    const dexId = startId + idx;
    const sciNorm = (sci || '').trim().toLowerCase();
    const code = EBIRD_CODE_BY_SCI[sciNorm] || `mys_${dexId}`;

    return {
      dexId,
      dexNum: `#${String(dexId).padStart(3, '0')}`,
      code,
      it: (it || '').trim(),
      sci: (sci || '').trim(),
      en: (en || '').trim(),
      order: '',
      family: (group || '').trim(),
      group: (group || '').trim(),
      fenologia: (fenologia || '').trim(),
      habitat: (habitat || '').trim(),
      rarity: (rarity || 'Accidentale').trim(),
      lengthCm: parseAvgLengthCm(sizeRaw) || 24,
      dexEntry: (dexEntry || '').trim(),
      lombardia: false
    };
  });
}

const EMBEDDED_MYSTERY_DEX = buildEmbeddedMysteryDex();
const ALL_EMBEDDED_DEX = [...EMBEDDED_NATIONAL_DEX, ...EMBEDDED_MYSTERY_DEX];

// Indici rapidi per lookup istantaneo
const DEX_BY_CODE = new Map();
const DEX_BY_SCI = new Map();
ALL_EMBEDDED_DEX.forEach(sp => {
  DEX_BY_CODE.set(sp.code, sp);
  DEX_BY_SCI.set(sp.sci.toLowerCase(), sp);
});

// Specie più comuni per il simulatore acustico Live dal davanzale
const SIMULATOR_CODES = [
  'eurrob1', 'eurbla', 'gretit1', 'blutit', 'blackc1', 'comcha',
  'eurgol', 'eurser1', 'winwre4', 'comchi1', 'lottit1', 'eurnut2',
  'grswoo', 'eugwoo2', 'eurjay1', 'eurmag1', 'hoocro1', 'eucdov',
  'cowpig1', 'rocpig', 'itaspa1', 'eursta', 'comswi', 'barswa',
  'whiwag', 'firecr1', 'goldcr1', 'eurkes', 'combuz1', 'graher1'
];

// Lista Demo eBird preimpostata per test immediato
const DEMO_LIFE_LIST = [
  'Cygnus olor', 'Anser anser', 'Anas platyrhynchos', 'Tachybaptus ruficollis', 'Podiceps cristatus',
  'Ardea cinerea', 'Ardea alba', 'Egretta garzetta', 'Bubulcus ibis', 'Phalacrocorax carbo',
  'Gallinula chloropus', 'Fulica atra', 'Chroicocephalus ridibundus', 'Larus michahellis',
  'Buteo buteo', 'Falco tinnunculus', 'Columba livia', 'Columba palumbus', 'Streptopelia decaocto',
  'Apus apus', 'Alcedo atthis', 'Picus viridis', 'Dendrocopos major', 'Hirundo rustica',
  'Delichon urbicum', 'Motacilla alba', 'Troglodytes troglodytes', 'Erithacus rubecula',
  'Phoenicurus ochruros', 'Turdus merula', 'Sylvia atricapilla', 'Phylloscopus collybita',
  'Regulus regulus', 'Aegithalos caudatus', 'Cyanistes caeruleus', 'Parus major',
  'Garrulus glandarius', 'Pica pica', 'Corvus cornix', 'Sturnus vulgaris',
  'Passer italiae', 'Fringilla coelebs', 'Carduelis carduelis', 'Serinus serinus',
  'Phoenicopterus roseus', 'Emberiza schoeniclus'
];



/**
 * ============================================================================
 * 2B. SINONIMI TASSONOMICI BIDIREZIONALI (eBird/Clements <-> IOC/Europa)
 * ============================================================================
 */
const TAXON_SYNONYM_PAIRS = [
  ['emberiza schoeniclus', 'schoeniclus schoeniclus'],   // Migliarino di palude
  ['botaurus minutus', 'ixobrychus minutus'],            // Tarabusino
  ['ardea ibis', 'bubulcus ibis'],                       // Airone guardabuoi
  ['troglodytes troglodytes', 'nannus troglodytes'],     // Scricciolo
  ['ardea alba', 'casmerodius albus'],                   // Airone bianco maggiore
  ['spatula clypeata', 'anas clypeata'],                 // Mestolone
  ['spatula querquedula', 'anas querquedula'],           // Marzaiola
  ['mareca penelope', 'anas penelope'],                  // Fischione
  ['mareca strepera', 'anas strepera'],                  // Canapiglia
  ['microcarbo pygmaeus', 'phalacrocorax pygmaeus'],     // Marangone minore
  ['chroicocephalus ridibundus', 'larus ridibundus'],    // Gabbiano comune
  ['ichthyaetus melanocephalus', 'larus melanocephalus'],// Gabbiano corallino
  ['hydrocoloeus minutus', 'larus minutus'],             // Gabbianello
  ['chloris chloris', 'carduelis chloris'],              // Verdone
  ['spinus spinus', 'carduelis spinus'],                 // Lucherino
  ['linaria cannabina', 'carduelis cannabina'],          // Fanello
  ['acanthis flammea', 'carduelis flammea'],             // Organetto
  ['curruca melanocephala', 'sylvia melanocephala'],     // Occhiocotto
  ['curruca communis', 'sylvia communis'],               // Sterpazzola
  ['curruca curruca', 'sylvia curruca'],                 // Bigiarella
  ['curruca cantillans', 'sylvia cantillans'],           // Sterpazzolina
  ['curruca nisoria', 'sylvia nisoria'],                 // Bigia padovana
  ['curruca hortensis', 'sylvia hortensis'],             // Bigia grossa
  ['astur gentilis', 'accipiter gentilis'],              // Astore
  ['dryobates minor', 'dendrocopos minor'],              // Picchio rosso minore
  ['leiopicus medius', 'dendrocopos medius'],            // Picchio rosso mezzano
  ['cyanistes caeruleus', 'parus caeruleus'],            // Cinciarella
  ['periparus ater', 'parus ater'],                      // Cincia mora
  ['poecile palustris', 'parus palustris'],              // Cincia bigia
  ['poecile montanus', 'parus montanus'],                // Cincia alpestre
  ['lophophanes cristatus', 'parus cristatus'],          // Cincia dal ciuffo
  ['coloeus monedula', 'corvus monedula'],               // Taccola
  ['corvus cornix', 'corvus corone'],                    // Cornacchia grigia
  ['calidris pugnax', 'philomachus pugnax'],             // Combattente
  ['zapornia parva', 'porzana parva'],                   // Schiribilla
  ['zapornia pusilla', 'porzana pusilla'],               // Schiribilla grigiata
  ['delichon urbicum', 'delichon urbica'],               // Balestruccio
  ['cecropis daurica', 'hirundo daurica'],               // Rondine rossiccia
  ['ptyonoprogne rupestris', 'hirundo rupestris'],       // Rondine montana
  ['regulus ignicapilla', 'regulus ignicapillus'],       // Fiorrancino
  ['saxicola rubicola', 'saxicola torquatus'],           // Saltimpalo
  ['thalasseus sandvicensis', 'sterna sandvicensis'],    // Beccapesci
  ['sternula albifrons', 'sterna albifrons'],            // Fraticello
  ['clanga pomarina', 'aquila pomarina'],                // Aquila anatraia minore
  ['clanga clanga', 'aquila clanga'],                    // Aquila anatraia maggiore
  ['lyrurus tetrix', 'tetrao tetrix']                    // Fagiano di monte
];

const TAXON_SYNONYMS = new Map();
TAXON_SYNONYM_PAIRS.forEach(([a, b]) => {
  TAXON_SYNONYMS.set(a, b);
  TAXON_SYNONYMS.set(b, a);
});

const WB_STORAGE_KEYS = {
  EBIRD_KEY: 'wb_ebird_api_key',
  BOX_LIFERS: 'wb_box_lifers_geo_v1',
  SQUADRA: 'wb_squadra_v1',
  LIFELIST: 'wb_lifelist_sci',
  THEME: 'wb_theme',
  AUTOPLAY_CRY: 'wb_autoplay_cry',
  AUTOPLAY_VOICE: 'wb_autoplay_voice',
  SFX_ENABLED: 'wb_sfx_enabled',
  GEMINI_KEY: 'wb_gemini_api_key',
  XC_KEY: 'wb_xenocanto_api_key',
  PRO_AUDIO: 'wb_pro_audio_only',
  BIRDER_STATS: 'wb_birder_stats_v1',
  MASTER_MODE: 'wb_master_mode_v1',
  BIRDNET_URL: 'wb_birdnet_go_url',
  TARGETS: 'wb_target_species_v1'
};

/**
 * ============================================================================
 * 3. STATO APPLICATIVO CONDIVISO
 * ============================================================================
 */
const state = {
  activeView: 'live',        // 'live' | 'dex'
  layoutMode: 'size',        // 'size' | 'family'
  isLive: true,
  birdnetUrl: '',
  birdnetConnected: false,
  birdnetConnecting: false,
  birdnetMicActive: false,
  birdnetLastError: '',
  useLocalStickers: false,
  localStickerPath: './stickers/',
  huashuCdn: 'https://cdn.jsdelivr.net/gh/alchaincyf/huashu-bird-sticker@main/',
  huashuBySci: new Map(),
  huashuByEn: new Map(),
  huashuLoaded: false,
  autoplayCry: true,
  autoplayVoice: true,
  sfxEnabled: true,
  proAudioOnly: true,
  masterMode: false,
  voiceAudioDir: './audio_birdex/',
  voiceIndexByName: new Map(),
  voiceIndexLoaded: false,
  detections: [],            // { id, code, time, confidence, durationSec }
  expandedLogs: new Set(),
  lifeListSci: new Set(),
  lifeListLoaded: false,
  dexScope: 'national',      // 'regional' | 'national' | 'mystery'
  dexFilter: 'all',          // 'all' | 'seen' | 'missing' | 'heard'
  dexSearch: '',
  dexVisibleLimit: 60,
  customNationalDex: null,
  customRegionalDex: null,
  activeSheetCode: null,
  activeSheetMode: 'live',   // 'live' | 'dex'
  revealedInSheet: false,
  dexNavList: [],
  dexNavIndex: -1,
  dexWheelVisualOffset: 0,
  liveTimer: null,
  lastPulsedCode: null
};

let toastTimer = null;

/**
 * ============================================================================
 * 4. UTILITY & LOOKUP CONDIVISI
 * ============================================================================
 */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function normSci(s) {
  return (s || '').toLowerCase().trim().split(/\s+/).slice(0, 2).join(' ');
}

function getPool() {
  if (typeof ALL_EMBEDDED_DEX !== 'undefined' && ALL_EMBEDDED_DEX.length) return ALL_EMBEDDED_DEX;
  if (typeof SPECIES_DB !== 'undefined' && SPECIES_DB.length) return SPECIES_DB;
  return [];
}

function getAllSciVariants(sci) {
  const norm = (sci || '').trim().toLowerCase();
  if (!norm) return [];
  const set = new Set([norm]);
  const binomial = normSci(norm);
  if (binomial) set.add(binomial);

  if (SCI_ALIASES[norm]) SCI_ALIASES[norm].forEach(a => set.add(a));
  if (binomial && SCI_ALIASES[binomial]) SCI_ALIASES[binomial].forEach(a => set.add(a));

  for (const [k, list] of Object.entries(SCI_ALIASES)) {
    if (list.includes(norm) || (binomial && list.includes(binomial))) {
      set.add(k);
      list.forEach(a => set.add(a));
    }
  }

  if (TAXON_SYNONYMS.has(norm)) set.add(TAXON_SYNONYMS.get(norm));
  if (binomial && TAXON_SYNONYMS.has(binomial)) set.add(TAXON_SYNONYMS.get(binomial));

  return Array.from(set);
}

function getSpeciesByCode(code) {
  if (!code) return null;
  if (DEX_BY_CODE.has(code)) return DEX_BY_CODE.get(code);
  if (state.customNationalDex) {
    const found = state.customNationalDex.find(s => s.code === code);
    if (found) return found;
  }
  if (state.customRegionalDex) {
    const found = state.customRegionalDex.find(s => s.code === code);
    if (found) return found;
  }
  return SPECIES_DB.find(s => s.code === code) || null;
}

function getSpeciesBySci(sci) {
  if (!sci) return null;
  const norm = sci.trim().toLowerCase();
  if (DEX_BY_SCI.has(norm)) return DEX_BY_SCI.get(norm);
  for (const variant of getAllSciVariants(norm)) {
    if (DEX_BY_SCI.has(variant)) return DEX_BY_SCI.get(variant);
  }
  return null;
}

function findSpeciesBySci(sci) {
  const clean = normSci(sci);
  if (!clean) return null;
  const candidates = [clean];
  if (TAXON_SYNONYMS.has(clean)) candidates.push(TAXON_SYNONYMS.get(clean));
  getAllSciVariants(clean).forEach(v => {
    if (!candidates.includes(v)) candidates.push(v);
  });

  const pool = getPool();
  for (const c of candidates) {
    if (DEX_BY_SCI.has(c)) return DEX_BY_SCI.get(c);
    const found = pool.find(s => (s.sci || '').toLowerCase().trim() === c);
    if (found) return found;
  }
  return null;
}

function findSpeciesAnywhere(key) {
  return getSpeciesByCode(key) || getSpeciesBySci(key);
}

function getDexCatalogForScope(scope) {
  if (scope === 'regional') return state.customRegionalDex || EMBEDDED_REGIONAL_DEX;
  if (scope === 'mystery') return EMBEDDED_MYSTERY_DEX;
  return state.customNationalDex || EMBEDDED_NATIONAL_DEX;
}

function getAllCatalogSpeciesUnique() {
  const bySci = new Map();
  const pools = [
    EMBEDDED_REGIONAL_DEX,
    EMBEDDED_NATIONAL_DEX,
    EMBEDDED_MYSTERY_DEX,
    state.customNationalDex || [],
    state.customRegionalDex || []
  ];
  pools.forEach(list => {
    list.forEach(sp => {
      if (!sp || !sp.sci) return;
      const k = normSci(sp.sci);
      if (k && !bySci.has(k)) bySci.set(k, sp);
    });
  });
  return Array.from(bySci.values());
}

function isSpeciesInLifeList(sp) {
  if (!sp) return false;
  if (state.masterMode) return true;
  if (!state.lifeListSci.size) return false;
  const variants = getAllSciVariants(sp.sci);
  return variants.some(v => state.lifeListSci.has(v));
}

function isSpeciesLifer(sp) {
  if (state.masterMode) return false;
  if (!state.lifeListLoaded || !sp) return false;
  return !isSpeciesInLifeList(sp);
}

function getSeenSet() {
  const seen = new Set();
  if (state.masterMode) {
    getAllCatalogSpeciesUnique().forEach(sp => {
      const k = normSci(sp.sci);
      if (k) {
        seen.add(k);
        getAllSciVariants(k).forEach(v => seen.add(normSci(v)));
      }
    });
    return seen;
  }
  if (state.lifeListSci) {
    state.lifeListSci.forEach(s => {
      const k = normSci(s);
      if (k) {
        seen.add(k);
        getAllSciVariants(k).forEach(v => seen.add(normSci(v)));
      }
    });
  }
  try {
    const box = JSON.parse(localStorage.getItem(WB_STORAGE_KEYS.BOX_LIFERS) || '[]');
    box.forEach(item => {
      if (item && item.sci) {
        const k = normSci(item.sci);
        if (k) {
          seen.add(k);
          getAllSciVariants(k).forEach(v => seen.add(normSci(v)));
        }
      }
    });
  } catch (_) {}
  return seen;
}

function getSeenMapWithDates() {
  const map = new Map();
  try {
    const box = JSON.parse(localStorage.getItem(WB_STORAGE_KEYS.BOX_LIFERS) || '[]');
    box.forEach(item => {
      const k = normSci(item.sci);
      if (k) map.set(k, item.date || '');
    });
  } catch (_) {}
  if (state.lifeListSci) {
    state.lifeListSci.forEach(s => {
      const k = normSci(s);
      if (k && !map.has(k)) map.set(k, '');
    });
  }
  if (state.masterMode) {
    getAllCatalogSpeciesUnique().forEach(sp => {
      const k = normSci(sp.sci);
      if (k && !map.has(k)) map.set(k, 'Master');
      getAllSciVariants(k).forEach(v => {
        const vk = normSci(v);
        if (vk && !map.has(vk)) map.set(vk, 'Master');
      });
    });
  }
  return map;
}

function getLifeListEntries() {
  const bySci = new Map();
  try {
    const box = JSON.parse(localStorage.getItem(WB_STORAGE_KEYS.BOX_LIFERS) || '[]');
    box.forEach(item => {
      const k = normSci(item.sci);
      if (!k) return;
      const sp = findSpeciesBySci(item.sci) || { sci: item.sci, it: item.sci, en: item.sci, code: '' };
      bySci.set(k, {
        sci: sp.sci || item.sci,
        it: sp.it || item.sci,
        lat: item.lat,
        lon: item.lon,
        loc: item.loc || '',
        date: item.date || ''
      });
    });
  } catch (_) {}

  if (state.lifeListSci) {
    state.lifeListSci.forEach(s => {
      const k = normSci(s);
      if (!k || bySci.has(k)) return;
      const sp = findSpeciesBySci(s) || { sci: s, it: s, en: s, code: '' };
      bySci.set(k, { sci: sp.sci || s, it: sp.it || s, lat: null, lon: null, loc: '', date: '' });
    });
  }
  if (state.masterMode) {
    getAllCatalogSpeciesUnique().forEach(sp => {
      const k = normSci(sp.sci);
      if (!k || bySci.has(k)) return;
      bySci.set(k, { sci: sp.sci, it: sp.it || sp.sci, lat: null, lon: null, loc: 'Master Control', date: 'Master' });
    });
  }
  return Array.from(bySci.values()).sort((a, b) => a.it.localeCompare(b.it));
}

function formatTime(date) {
  return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatShortTime(date) {
  return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r > 0 ? `${m}m ${r}s` : `${m}m`;
}

function getPxPerCm() {
  return window.innerWidth < 640 ? 2.6 : 3.4;
}

function getEbirdSpeciesCode(sp) {
  if (!sp) return null;
  const sciRaw = (sp.sci || '').trim();
  const sciLow = sciRaw.toLowerCase();
  const code = EBIRD_CODE_BY_SCI[sciLow] || sp.ebirdCode || sp.code || '';
  return (typeof code === 'string' && /[a-z]/i.test(code) && !code.startsWith('nat_') && !code.startsWith('mys_') && !code.startsWith('csv_')) ? code : null;
}

function getEbirdSpeciesUrl(sp) {
  if (!sp) return 'https://ebird.org/explore';
  const sciNorm = (sp.sci || '').trim().toLowerCase();
  const code = EBIRD_CODE_BY_SCI[sciNorm] || (sp.code && !sp.code.startsWith('nat_') && !sp.code.startsWith('mys_') && !sp.code.startsWith('csv_') ? sp.code : null);
  if (code) return `https://ebird.org/species/${encodeURIComponent(code)}`;
  return `https://ebird.org/species/${encodeURIComponent(sciNorm)}`;
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  const iconMoon = document.getElementById('iconMoon');
  const iconSun = document.getElementById('iconSun');
  if (iconMoon) iconMoon.classList.toggle('hidden', isDark);
  if (iconSun) iconSun.classList.toggle('hidden', !isDark);
  try {
    localStorage.setItem(WB_STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
  } catch (e) {}
}

/**
 * ============================================================================
 * 5. STICKER ENGINE (EVERYBIRD-STICKERS + HUASHU-BIRD-STICKER + FALLBACK SVG)
 * ============================================================================
 */
const FALLBACK_BIRD_SVG = `<svg viewBox="0 0 120 120" class="w-4/5 h-4/5 dex-silhouette" fill="currentColor" aria-hidden="true"><path d="M88 38c-5-7-14-10-22-8-6 1-11 5-15 10-9 10-16 17-31 24-3 1-5 3-5 5 0 2 3 3 7 3 8 0 16-1 23-3-1 5 0 11 4 16 3 4 7 7 12 8l-3 12h-8c-1 0-2 1-2 2s1 2 2 2h19c1 0 2-1 2-2s-1-2-2-2h-5l3-11c8-1 15-6 19-14 4-8 6-18 4-28l11-4c2-1 2-3 0-4l-11-6z"/></svg>`;

const DIRECT_STICKER_PATHS = {
  'anas crecca':                   ['stickers/Anseriformes/Anatidae/Anas_crecca.webp'],
  'glaucidium passerinum':         ['stickers/Strigiformes/Strigidae/Glaucidium_passerinum.webp'],
  'lagopus muta':                  ['stickers/Galliformes/Phasianidae/Lagopus_muta.webp'],
  'saxicola rubicola':             ['stickers/Passeriformes/Muscicapidae/Saxicola_rubicola.webp'],
  'curruca hortensis':             ['stickers/Passeriformes/Sylviidae/Curruca_hortensis.webp'],
  'curruca melanocephala':         ['stickers/Passeriformes/Sylviidae/Curruca_melanocephala.webp'],
  'phylloscopus bonelli':          ['stickers/Passeriformes/Phylloscopidae/Phylloscopus_bonelli.webp'],
  'ficedula albicollis':           ['stickers/Passeriformes/Muscicapidae/Ficedula_albicollis.webp'],
  'corvus cornix':                 ['stickers/Passeriformes/Corvidae/Corvus_corone.cornix.webp', 'https://cdn.jsdelivr.net/gh/yusuftaleb/everybird-stickers@main/v1/384/hoocro1.webp'],
  'montifringilla nivalis':        ['stickers/Passeriformes/Passeridae/Montifringilla_nivalis.webp'],
  'chloris chloris':               ['stickers/Passeriformes/Fringillidae/Chloris_chloris.webp'],
  'coccothraustes coccothraustes': ['stickers/Passeriformes/Fringillidae/Coccothraustes_coccothraustes.webp'],
  'emberiza cirlus':               ['stickers/Passeriformes/Emberizidae/Emberiza_cirlus.webp'],
  'puffinus yelkouan':             ['stickers/Procellariiformes/Procellariidae/Puffinus_yelkouan.webp'],
  'curruca sarda':                 ['stickers/Passeriformes/Sylviidae/Curruca_sarda.webp'],
  'sturnus unicolor':              ['stickers/Passeriformes/Sturnidae/Sturnus_unicolor.webp'],
  'cygnus columbianus':            ['stickers/Anseriformes/Anatidae/Cygnus_columbianus.webp'],
  'mareca americana':              ['stickers/Anseriformes/Anatidae/Mareca_americana.webp'],
  'puffinus mauretanicus':         ['stickers/Procellariiformes/Procellariidae/Puffinus_yelkouan.mauretanicus.webp', 'stickers/Procellariiformes/Procellariidae/Puffinus_mauretanicus.webp', 'https://cdn.jsdelivr.net/gh/yusuftaleb/everybird-stickers@main/v1/384/balshe1.webp'],
  'francolinus francolinus':       ['stickers/Galliformes/Phasianidae/Francolinus_francolinus.webp'],
  'pterocles alchata':             ['stickers/Pterocliformes/Pteroclidae/Pterocles_alchata.webp'],
  'pterocles senegallus':          ['stickers/Pterocliformes/Pteroclidae/Pterocles_senegallus.webp'],
  'vanellus leucurus':             ['stickers/Charadriiformes/Charadriidae/Vanellus_leucurus.webp'],
  'pluvialis dominica':            ['stickers/Charadriiformes/Charadriidae/Pluvialis_dominica.webp'],
  'anarhynchus leschenaultii':     ['stickers/Charadriiformes/Charadriidae/Anarhynchus_leschenaultii.webp'],
  'calidris melanotos':            ['stickers/Charadriiformes/Scolopacidae/Calidris_melanotos.webp'],
  'gyps rueppelli':                ['stickers/Accipitriformes/Accipitridae/Gyps_rueppelli.webp'],
  'coccyzus erythropthalmus':      ['stickers/Cuculiformes/Cuculidae/Coccyzus_erythropthalmus.webp'],
  'emberiza rustica':              ['stickers/Passeriformes/Emberizidae/Emberiza_rustica.webp']
};

function normalizeEnKey(str) {
  return (str || '')
    .trim()
    .toLowerCase()
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ');
}

function getStickerUrls(sp) {
  if (!sp) return [];
  const urls = [];
  const addUrl = u => {
    if (u && !urls.includes(u)) urls.push(u);
  };
  const sciNorm = (sp.sci || '').trim().toLowerCase();
  const ebirdCode = EBIRD_CODE_BY_SCI[sciNorm] || (sp.code && !sp.code.includes('_') ? sp.code : null);

  if (state.useLocalStickers && ebirdCode) {
    addUrl(`${state.localStickerPath}${ebirdCode}.webp`);
  }

  if (DIRECT_STICKER_PATHS[sciNorm]) {
    DIRECT_STICKER_PATHS[sciNorm].forEach(p => {
      addUrl(p.startsWith('http') ? p : `${state.huashuCdn}${p}`);
    });
  }

  const variants = getAllSciVariants(sp.sci);
  for (const v of variants) {
    const hit = state.huashuBySci.get(v);
    if (hit && hit.file) {
      addUrl(hit.file.startsWith('http') ? hit.file : `${state.huashuCdn}${hit.file}`);
      break;
    }
  }

  if (ebirdCode) {
    addUrl(`https://cdn.jsdelivr.net/gh/yusuftaleb/everybird-stickers@main/v1/384/${ebirdCode}.webp`);
  }

  if (sp.en) {
    const hitEn = state.huashuByEn.get(normalizeEnKey(sp.en));
    if (hitEn && hitEn.file) {
      addUrl(hitEn.file.startsWith('http') ? hitEn.file : `${state.huashuCdn}${hitEn.file}`);
    }
  }

  return urls;
}

window.handleStickerImgError = function (imgEl) {
  const list = (imgEl.dataset.fallbacks || '').split('|').filter(Boolean);
  const nextIdx = parseInt(imgEl.dataset.fbIdx || '0', 10) + 1;
  if (nextIdx < list.length) {
    imgEl.dataset.fbIdx = String(nextIdx);
    imgEl.src = list[nextIdx];
  } else {
    const parent = imgEl.parentElement;
    if (parent) {
      parent.innerHTML = FALLBACK_BIRD_SVG;
    }
  }
};

function buildStickerImgHTML(sp, extraClass = '', styleAttr = '') {
  const urls = getStickerUrls(sp);
  if (!urls.length) return FALLBACK_BIRD_SVG;
  const safeUrls = urls.map(u => escapeHtml(u)).join('|');
  return `<img src="${escapeHtml(urls[0])}" data-fallbacks="${safeUrls}" data-fb-idx="0" onerror="window.handleStickerImgError(this)" alt="${escapeHtml(sp.it)}" loading="lazy" decoding="async" class="sticker-graphic ${extraClass}" ${styleAttr ? `style="${styleAttr}"` : ''} />`;
}

async function loadHuashuIndex() {
  try {
    const res = await fetch(`${state.huashuCdn}data/stickers.json`);
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data.cdn === 'string' && data.cdn.startsWith('http')) {
      state.huashuCdn = data.cdn.endsWith('/') ? data.cdn : `${data.cdn}/`;
    }
    const items = Array.isArray(data) ? data : (data.stickers || data.birds || Object.values(data));
    items.forEach(entry => {
      if (!entry || typeof entry !== 'object') return;
      const file = entry.file || entry.path || entry.url;
      if (!file) return;

      let sci = (entry.sci || entry.scientific || entry.scientificName || entry.scientific_name || entry.latin || '').trim().toLowerCase();
      if (!sci && typeof entry.id === 'string' && entry.id.includes('_')) {
        sci = entry.id.replace(/_/g, ' ').trim().toLowerCase();
      }
      if (!sci && typeof file === 'string') {
        const fname = file.split('/').pop().replace(/\.webp$/i, '');
        if (fname && !fname.includes('.')) {
          sci = fname.replace(/_/g, ' ').trim().toLowerCase();
        }
      }

      const en = normalizeEnKey(entry.en || entry.english || entry.common_name || entry.commonName || entry.name || '');
      if (sci) state.huashuBySci.set(sci, { file });
      if (en) state.huashuByEn.set(en, { file });
    });
    state.huashuLoaded = true;
    if (typeof window.renderAll === 'function') window.renderAll(true);
    if (state.activeSheetCode && typeof window.populateStickerSheet === 'function') {
      const sp = findSpeciesAnywhere(state.activeSheetCode);
      if (sp) window.populateStickerSheet(sp, false);
    }
  } catch (err) {
    // Fallback silenzioso offline
  }
}

/**
 * ============================================================================
 * 6. EFFETTI SONORI INTERFACCIA BIRDDEX (WEB AUDIO API · STILE 5ª GEN)
 * ============================================================================
 */
let sfxAudioCtx = null;
let lastTickSfxTime = 0;

function getSfxContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sfxAudioCtx) {
    sfxAudioCtx = new AudioCtx();
  }
  if (sfxAudioCtx.state === 'suspended') {
    sfxAudioCtx.resume().catch(() => {});
  }
  return sfxAudioCtx;
}

function playTone(ctx, { freq, endFreq = null, type = 'triangle', start = 0, duration = 0.06, volume = 0.08 }) {
  const now = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.01);
}

function playDexSfx(kind) {
  if (!state.sfxEnabled) return;
  const ctx = getSfxContext();
  if (!ctx) return;

  if (kind === 'tick') {
    const nowMs = performance.now();
    if (nowMs - lastTickSfxTime < 28) return;
    lastTickSfxTime = nowMs;
    playTone(ctx, { freq: 1220, endFreq: 680, type: 'triangle', start: 0, duration: 0.024, volume: 0.065 });
    playTone(ctx, { freq: 2450, endFreq: 1650, type: 'sine', start: 0, duration: 0.014, volume: 0.025 });
  } else if (kind === 'open') {
    playTone(ctx, { freq: 659.25, type: 'triangle', start: 0, duration: 0.065, volume: 0.075 });
    playTone(ctx, { freq: 987.77, type: 'triangle', start: 0.055, duration: 0.095, volume: 0.08 });
    playTone(ctx, { freq: 1318.5, type: 'sine', start: 0.055, duration: 0.08, volume: 0.03 });
  } else if (kind === 'close') {
    playTone(ctx, { freq: 880, type: 'triangle', start: 0, duration: 0.055, volume: 0.07 });
    playTone(ctx, { freq: 587.33, type: 'triangle', start: 0.048, duration: 0.085, volume: 0.065 });
  } else if (kind === 'reveal') {
    playTone(ctx, { freq: 783.99, type: 'triangle', start: 0, duration: 0.075, volume: 0.075 });
    playTone(ctx, { freq: 1046.5, type: 'triangle', start: 0.065, duration: 0.08, volume: 0.08 });
    playTone(ctx, { freq: 1567.98, type: 'sine', start: 0.13, duration: 0.16, volume: 0.075 });
  } else if (kind === 'select') {
    playTone(ctx, { freq: 920, endFreq: 1120, type: 'sine', start: 0, duration: 0.042, volume: 0.055 });
  }
}

function syncSfxUI() {
  const btn = document.getElementById('sfxToggleBtn');
  if (!btn) return;
  btn.classList.toggle('pill-inverted', state.sfxEnabled);
  btn.classList.toggle('pill-outline', !state.sfxEnabled);
  btn.classList.toggle('opacity-60', !state.sfxEnabled);
}

function toggleSfx() {
  state.sfxEnabled = !state.sfxEnabled;
  try {
    localStorage.setItem(WB_STORAGE_KEYS.SFX_ENABLED, state.sfxEnabled ? '1' : '0');
  } catch (e) {}
  syncSfxUI();
  if (state.sfxEnabled) playDexSfx('select');
  showToast(state.sfxEnabled ? 'Effetti sonori BirdDex: ATTIVI' : 'Effetti sonori BirdDex: DISATTIVI');
}

/**
 * ============================================================================
 * 7. CSV PARSER & STORAGE UNIFICATO (MyEBirdData.csv -> TUTTI I MODULI)
 * ============================================================================
 */
function parseCSVLine(line, delimiter = ',') {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(headerLine) {
  const tabs = (headerLine.match(/\t/g) || []).length;
  const semis = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  if (tabs >= commas && tabs >= semis && tabs > 0) return '\t';
  if (semis > commas) return ';';
  return ',';
}

function notifyLifeListUpdated() {
  window.dispatchEvent(new CustomEvent('wb:lifelist-updated'));
}

function saveLifeList() {
  try {
    localStorage.setItem(WB_STORAGE_KEYS.LIFELIST, JSON.stringify(Array.from(state.lifeListSci)));
  } catch (e) {}
  updateLifeListUI();
  notifyLifeListUpdated();
}

function updateLifeListUI() {
  const badgeDot = document.getElementById('ebirdBadgeDot');
  const statusText = document.getElementById('lifeListStatusText');
  const count = state.lifeListSci.size;

  if (badgeDot) badgeDot.classList.toggle('hidden', !state.masterMode && count === 0);
  if (statusText) {
    if (state.masterMode) {
      const tot = getAllCatalogSpeciesUnique().length;
      statusText.textContent = `Master Control attivo: tutte le ${tot} specie e le 8 medaglie sbloccate${count > 0 ? ` (CSV salvato: ${count} specie)` : ''}.`;
    } else {
      statusText.textContent = count > 0
        ? `Life List attiva: ${count} specie salvate nel browser.`
        : 'Nessuna Life List caricata. Importa il tuo CSV di eBird oppure prova la lista demo.';
    }
  }
}

function normalizeCsvDateToIso(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]);
    // Se il primo valore supera 12 è sicuramente DD/MM/YYYY, altrimenti assume DD/MM/YYYY se b<=12 in contesto IT (o MM/DD se b>12)
    const day = b > 12 ? m[2] : m[1];
    const mon = b > 12 ? m[1] : m[2];
    return `${m[3]}-${mon.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return '';
}

function getBirderStatsFromStorage() {
  const currentYear = new Date().getFullYear();
  const yearPrefix = `${currentYear}-`;
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(WB_STORAGE_KEYS.BIRDER_STATS) || 'null');
  } catch (_) {}

  let firstDate = saved && typeof saved.firstDate === 'string' ? saved.firstDate : '';
  let bigYearCount = saved && saved.bigYearYear === currentYear && typeof saved.bigYearCount === 'number'
    ? saved.bigYearCount
    : null;
  let fromFallbackBox = false;

  if (!firstDate || bigYearCount === null) {
    try {
      const box = JSON.parse(localStorage.getItem(WB_STORAGE_KEYS.BOX_LIFERS) || '[]');
      if (Array.isArray(box) && box.length) {
        let minD = '';
        const bySet = new Set();
        box.forEach(item => {
          const iso = normalizeCsvDateToIso(item?.date);
          if (!iso) return;
          if (!minD || iso < minD) minD = iso;
          if (iso.startsWith(yearPrefix) && item?.sci) bySet.add(String(item.sci).toLowerCase());
        });
        if (!firstDate && minD) firstDate = minD;
        if (bigYearCount === null) {
          bigYearCount = bySet.size;
          fromFallbackBox = true;
        }
      }
    } catch (_) {}
  }

  let playDays = null;
  if (firstDate) {
    const startMs = Date.parse(`${firstDate}T00:00:00`);
    if (Number.isFinite(startMs)) {
      playDays = Math.max(1, Math.floor((Date.now() - startMs) / 86400000));
    }
  }

  const allCount = state.masterMode ? getAllCatalogSpeciesUnique().length : 0;
  return {
    birddexCount: state.masterMode ? allCount : (state.lifeListSci ? state.lifeListSci.size : 0),
    bigYearYear: currentYear,
    bigYearCount: state.masterMode ? allCount : (bigYearCount !== null ? bigYearCount : 0),
    firstDate,
    playDays,
    hasLifeList: Boolean(state.masterMode || state.lifeListLoaded || (state.lifeListSci && state.lifeListSci.size > 0)),
    fromFallbackBox
  };
}

function importEBirdCSV(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').filter(l => l.trim().length > 0);
  if (lines.length < 2) {
    showToast('CSV non valido o vuoto');
    return false;
  }

  const delim = detectDelimiter(lines[0]);
  const headers = parseCSVLine(lines[0], delim).map(h => h.toLowerCase());
  const sciIdx = headers.findIndex(h => h.includes('scientific') || h.includes('scientifico') || h === 'sci');

  if (sciIdx === -1) {
    showToast('Colonna "Scientific Name" non trovata');
    return false;
  }

  const iLat = headers.findIndex(h => h === 'latitude');
  const iLon = headers.findIndex(h => h === 'longitude');
  const iLoc = headers.findIndex(h => h === 'location');
  const iDate = headers.findIndex(h => h === 'date' || h === 'data');
  const iCount = headers.findIndex(h => h === 'count');
  const hasGeoCols = iLat !== -1 && iLon !== -1;

  const currentYear = new Date().getFullYear();
  const yearPrefix = `${currentYear}-`;
  const newSet = new Set();
  const bigYearSet = new Set();
  const firstBySci = new Map();
  let earliestDateIso = '';

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i], delim);
    const sciRaw = (cols[sciIdx] || '').trim();
    if (!sciRaw) continue;
    const words = sciRaw.split(/\s+/);
    if (words.length >= 2 && !/sp\.|\/|x/i.test(words[1])) {
      const binomial = `${words[0]} ${words[1]}`;
      const binNorm = binomial.toLowerCase();
      newSet.add(binNorm);

      const rawDate = iDate !== -1 ? (cols[iDate] || '') : '';
      const isoDate = normalizeCsvDateToIso(rawDate);
      if (isoDate) {
        if (!earliestDateIso || isoDate < earliestDateIso) earliestDateIso = isoDate;
        if (isoDate.startsWith(yearPrefix)) bigYearSet.add(binNorm);
      }

      if (hasGeoCols) {
        const lat = parseFloat(cols[iLat]);
        const lon = parseFloat(cols[iLon]);
        if (!isNaN(lat) && !isNaN(lon)) {
          const prev = firstBySci.get(binomial);
          if (!prev || (isoDate && prev.date && isoDate < prev.date)) {
            firstBySci.set(binomial, {
              sci: binomial,
              lat,
              lon,
              loc: iLoc !== -1 ? (cols[iLoc] || '') : '',
              date: isoDate || rawDate,
              count: iCount !== -1 ? (cols[iCount] || '') : ''
            });
          }
        }
      }
    }
  }

  if (!newSet.size) {
    showToast('Nessuna specie valida trovata nel CSV');
    return false;
  }

  if (hasGeoCols && firstBySci.size > 0) {
    try {
      localStorage.setItem(WB_STORAGE_KEYS.BOX_LIFERS, JSON.stringify(Array.from(firstBySci.values())));
    } catch (e) {}
  }

  try {
    localStorage.setItem(WB_STORAGE_KEYS.BIRDER_STATS, JSON.stringify({
      firstDate: earliestDateIso,
      bigYearYear: currentYear,
      bigYearCount: bigYearSet.size
    }));
  } catch (e) {}

  state.lifeListSci = newSet;
  state.lifeListLoaded = true;
  saveLifeList();
  if (typeof window.renderAll === 'function') window.renderAll(true);
  showToast(`Life List importata: ${newSet.size} specie`);
  return true;
}

function importEbirdCsvFile(file, onDone) {
  if (!file || !/\.csv$/i.test(file.name)) return;
  const reader = new FileReader();
  reader.onload = () => {
    const ok = importEBirdCSV(String(reader.result || ''));
    if (ok && typeof onDone === 'function') onDone();
  };
  reader.readAsText(file);
}

function importCustomDexCSV(text, scope) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').filter(l => l.trim().length > 0);
  if (lines.length < 2) {
    showToast('CSV catalogo non valido');
    return;
  }

  const delim = detectDelimiter(lines[0]);
  const headers = parseCSVLine(lines[0], delim).map(h => h.toLowerCase());
  const idIdx = headers.findIndex(h => h.includes('id') || h === '#');
  const itIdx = headers.findIndex(h => h.includes('italiano') || h === 'it' || h === 'nome');
  const sciIdx = headers.findIndex(h => h.includes('scientific'));
  const enIdx = headers.findIndex(h => h.includes('inglese') || h.includes('english') || h === 'en');
  const grpIdx = headers.findIndex(h => h.includes('gruppo') || h.includes('famiglia') || h.includes('family'));
  const fenIdx = headers.findIndex(h => h.includes('fenolog'));
  const habIdx = headers.findIndex(h => h.includes('habitat'));
  const rarIdx = headers.findIndex(h => h.includes('rarit') || h.includes('tier'));
  const sizeIdx = headers.findIndex(h => h.includes('taglia') || h.includes('cm'));
  const descIdx = headers.findIndex(h => h.includes('dex_entry') || h.includes('descriz'));

  if (sciIdx === -1) {
    showToast('Colonna Nome_Scientifico mancante');
    return;
  }

  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i], delim);
    const sci = (cols[sciIdx] || '').trim();
    if (!sci) continue;
    const dexId = idIdx !== -1 && parseInt(cols[idIdx], 10) ? parseInt(cols[idIdx], 10) : items.length + 1;
    const sciNorm = sci.toLowerCase();
    const existing = getSpeciesBySci(sci);
    const code = EBIRD_CODE_BY_SCI[sciNorm] || (existing ? existing.code : `csv_${scope}_${dexId}`);

    items.push({
      dexId,
      dexNum: `#${String(dexId).padStart(3, '0')}`,
      code,
      it: (itIdx !== -1 ? cols[itIdx] : '') || (existing ? existing.it : sci),
      sci,
      en: (enIdx !== -1 ? cols[enIdx] : '') || (existing ? existing.en : ''),
      order: existing ? existing.order : '',
      family: (grpIdx !== -1 ? cols[grpIdx] : '') || (existing ? existing.group : ''),
      group: (grpIdx !== -1 ? cols[grpIdx] : '') || (existing ? existing.group : ''),
      fenologia: (fenIdx !== -1 ? cols[fenIdx] : '') || (existing ? existing.fenologia : ''),
      habitat: (habIdx !== -1 ? cols[habIdx] : '') || (existing ? existing.habitat : ''),
      rarity: (rarIdx !== -1 ? cols[rarIdx] : '') || (existing ? existing.rarity : 'Standard'),
      lengthCm: (sizeIdx !== -1 ? parseAvgLengthCm(cols[sizeIdx]) : null) || (existing ? existing.lengthCm : 22),
      dexEntry: (descIdx !== -1 ? cols[descIdx] : '') || (existing ? existing.dexEntry : '')
    });
  }

  if (!items.length) {
    showToast('Nessuna voce importata');
    return;
  }

  if (scope === 'regional') {
    state.customRegionalDex = items;
    state.dexScope = 'regional';
  } else {
    state.customNationalDex = items;
    state.dexScope = 'national';
  }
  if (typeof window.renderBirdDex === 'function') window.renderBirdDex(true);
  showToast(`Catalogo ${scope === 'regional' ? 'Regionale' : 'Nazionale'} aggiornato (${items.length} specie)`);
}


/**
 * ============================================================================
 * 8. MOTORE SELEZIONE AUDIO PULITO & PROFESSIONALE (XENO-CANTO q:A + iNATURALIST)
 * ============================================================================
 */
function scoreInatAudioObservation(obs, snd) {
  let score = 0;
  if (obs.quality_grade === 'research') score += 50;
  else if (obs.quality_grade === 'needs_id') score += 10;
  else score -= 25;

  if (obs.captive === true) score -= 50;
  score += Math.min(30, (Number(obs.faves_count) || 0) * 6);
  score += Math.min(20, (Number(obs.num_identification_agreements) || 0) * 5);
  if (Array.isArray(obs.photos) && obs.photos.length > 0) score += 5;

  const url = String(snd?.file_url || '');
  if (/\.(mp3|m4a|wav)(\?|$)/i.test(url)) score += 20;
  else if (/\.(ogg|oga)(\?|$)/i.test(url)) score -= 12;
  else if (/\.(amr|3gp)(\?|$)/i.test(url)) score -= 30;

  const notes = [
    obs.description || '',
    Array.isArray(obs.tags) ? obs.tags.join(' ') : '',
    Array.isArray(obs.observation_field_values)
      ? obs.observation_field_values.map(f => `${f.name || ''} ${f.value || ''}`).join(' ')
      : ''
  ].join(' ').toLowerCase();

  if (/(parabolic|parabola|sennheiser|telinga|zoom\s*h|marantz|sony\s*pcm|rode|olympus|clean|isolated|clear|nitid|pulit|solo\s+canto)/i.test(notes)) {
    score += 18;
  }
  if (/(background|noise|noisy|traffic|wind|rumore|vento|traffico|distant|faint|lontano|other\s+birds|voices|voci|cani|aereo|machin)/i.test(notes)) {
    score -= 22;
  }

  const soundCount = Array.isArray(obs.sounds) ? obs.sounds.length : 1;
  if (soundCount === 1) score += 6;
  else if (soundCount > 4) score -= 5;

  return score;
}

function extractXenoCantoDirectUrl(r) {
  const sonoUrl = String(r?.sono?.small || r?.sono?.med || '');
  const fname = String(r?.['file-name'] || '').trim();
  const m = sonoUrl.match(/(\/\/|https?:\/\/)([^/]+\/sounds\/uploaded\/[^/]+)\/ffts\//i);
  if (m && fname) {
    return `https://${m[2]}/${encodeURIComponent(fname)}`;
  }
  return null;
}

async function verifyXenoCantoKey(xcKey) {
  const k = String(xcKey || '').trim();
  if (!k) return { ok: false, msg: 'Chiave vuota' };
  try {
    const url = `https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent('gen:Erithacus sp:rubecula q:A')}&page=1&key=${encodeURIComponent(k)}`;
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, msg: data?.message || `HTTP ${res.status}` };
    }
    const n = Number(data?.numRecordings || (data?.recordings || []).length || 0);
    return { ok: true, msg: `Chiave attiva (${n} reg. q:A trovate per Erithacus rubecula)` };
  } catch (err) {
    return { ok: false, msg: err?.message || 'Errore di rete/CORS' };
  }
}

async function fetchJsonWithTimeout(url, timeoutMs = 3500) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const localXcIndexCache = new Map(); // baseUrl -> { map, loadedAt }

async function loadLocalXcIndex(baseUrl) {
  const cached = localXcIndexCache.get(baseUrl);
  if (cached && (Date.now() - cached.loadedAt) < 120000) return cached.map;
  try {
    const { ok, data } = await fetchJsonWithTimeout(`${baseUrl}/index.json`, 1500);
    const out = (ok && data && typeof data === 'object') ? data : null;
    localXcIndexCache.set(baseUrl, { map: out, loadedAt: Date.now() });
    return out;
  } catch (_) {
    localXcIndexCache.set(baseUrl, { map: null, loadedAt: Date.now() });
    return null;
  }
}

async function resolveLocalXcCandidate(spOrSci) {
  const spObj = (spOrSci && typeof spOrSci === 'object') ? spOrSci : findSpeciesBySci(String(spOrSci || ''));
  const code = spObj?.code || '';
  if (!code) return null;

  const bases = [];
  if (state.birdnetUrl) bases.push(`${state.birdnetUrl.replace(/\/+$/, '')}/xc_audio`);
  bases.push('./audio_xc');

  for (const base of bases) {
    const idxMap = await loadLocalXcIndex(base);
    const hit = idxMap && idxMap[code];
    if (hit && hit.file) {
      return {
        url: `${base}/${encodeURIComponent(hit.file)}`,
        score: 300,
        isPro: true,
        source: `XC Locale ${hit.q ? `[${hit.q}] ` : ''}· ${hit.rec || 'Offline'}`
      };
    }
  }
  return null;
}

async function fetchBestBirdAudioCandidates(spOrSci, opts = {}) {
  const proOnly = opts.proOnly !== undefined ? Boolean(opts.proOnly) : state.proAudioOnly;
  const rawSci = typeof spOrSci === 'string' ? spOrSci : (spOrSci?.sci || '');
  if (!rawSci) return [];

  const localXcCand = await resolveLocalXcCandidate(spOrSci);
  if (localXcCand && typeof opts.onQuickBatch === 'function') {
    opts.onQuickBatch([localXcCand]);
  }

  const variants = getAllSciVariants(rawSci).slice(0, 2);
  const xcCandidates = [];
  const inatCandidates = [];
  const seenUrls = new Set();
  const addXcCand = (cand) => {
    if (!cand?.url || seenUrls.has(cand.url)) return;
    seenUrls.add(cand.url);
    xcCandidates.push(cand);
  };
  if (localXcCand) addXcCand(localXcCand);
  const addInatCand = (cand) => {
    if (!cand?.url || seenUrls.has(cand.url)) return;
    seenUrls.add(cand.url);
    inatCandidates.push(cand);
  };

  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  const isAppleWebKit = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && !/Chrome|Firefox|Edg/i.test(ua));
  const getAudioExtScore = (filenameOrUrl) => {
    const clean = String(filenameOrUrl || '').split('?')[0].toLowerCase();
    if (/\.(mp3|m4a)$/.test(clean)) return 24;
    if (/\.wav$/.test(clean)) return -35;
    if (/\.(ogg|oga|flac|opus|webm)$/.test(clean)) return isAppleWebKit ? -999 : -28;
    return 0;
  };

  const xcKey = (localStorage.getItem(WB_STORAGE_KEYS.XC_KEY) || '').trim();

  const queryXcVariant = async (sciName) => {
    if (!xcKey || !sciName) return;
    const parts = sciName.trim().split(/\s+/);
    if (parts.length < 2) return;
    const [gen, spEp] = parts;
    state.lastXcError = '';
    // Una sola chiamata API (niente doppia attesa q:A -> fallback): ordiniamo localmente q:A in cima
    const xcUrl = `https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent(`gen:${gen} sp:${spEp}`)}&per_page=15&page=1&key=${encodeURIComponent(xcKey)}`;

    try {
      const { ok, status, data } = await fetchJsonWithTimeout(xcUrl, 4500);
      if (!ok) {
        state.lastXcError = data?.message || `Xeno-Canto HTTP ${status}`;
        return;
      }
      const recs = Array.isArray(data?.recordings) ? data.recordings : [];
      recs.forEach(r => {
        const fname = String(r['file-name'] || '');
        const extBonus = getAudioExtScore(fname);
        if (extBonus <= -500) return;

        let fallbackUrl = r.file || '';
        if (fallbackUrl.startsWith('//')) fallbackUrl = 'https:' + fallbackUrl;
        const directUrl = extractXenoCantoDirectUrl(r);
        const primaryUrl = (directUrl && /^https?:\/\//i.test(directUrl))
          ? directUrl
          : (/^https?:\/\//i.test(fallbackUrl) ? fallbackUrl : '');
        if (!primaryUrl) return;

        // Penalizza file molto lunghi (lenti da scaricare su mobile) e premia clip brevi e puliti (5s-45s)
        const lenParts = String(r.length || '').trim().split(':').map(Number);
        const durSec = lenParts.length === 2 && !lenParts.some(Number.isNaN)
          ? (lenParts[0] * 60 + lenParts[1])
          : (lenParts.length === 1 && !Number.isNaN(lenParts[0]) ? lenParts[0] : 0);
        const durBonus = durSec > 0 ? (durSec <= 45 ? 16 : (durSec > 90 ? -24 : 0)) : 0;

        const qRating = String(r.q || '').toUpperCase();
        const qBonus = qRating === 'A' ? 140 : (qRating === 'B' ? 105 : 60);
        const bgList = Array.isArray(r.also) ? r.also.filter(Boolean) : [];
        const bgPenalty = bgList.length > 0 ? Math.min(28, bgList.length * 8) : 12;
        const typeBonus = /song|call/i.test(r.type || '') ? 8 : 0;
        const euBonus = /italy|france|spain|germany|switzerland|austria|united kingdom|netherlands|sweden|norway|poland|greece|hungary|portugal/i.test(r.cnt || '') ? 10 : 0;
        const score = qBonus + typeBonus + euBonus + extBonus + durBonus - bgPenalty;
        const source = `Xeno-Canto ${qRating ? `[${qRating}] ` : ''}· ${r.rec || 'Pro'}`;
        addXcCand({ url: primaryUrl, score, isPro: qRating === 'A' || qRating === 'B', source });
        // Riserva /download sotto i diretti nel caso il path FFT fosse diverso
        if (directUrl && fallbackUrl && fallbackUrl !== directUrl && /^https?:\/\//i.test(fallbackUrl)) {
          addXcCand({ url: fallbackUrl, score: score - 35, isPro: qRating === 'A' || qRating === 'B', source });
        }
      });
    } catch (err) {
      state.lastXcError = err?.message || 'Timeout/CORS Xeno-Canto';
    }
  };

  const queryInatVariant = async (sciName, researchOnly) => {
    if (!sciName) return;
    try {
      const qGrade = researchOnly ? '&quality_grade=research&captive=false' : '';
      const url = `https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(sciName)}&sounds=true${qGrade}&per_page=8&order_by=votes&order=desc`;
      const { ok, data } = await fetchJsonWithTimeout(url, 3200);
      if (!ok || !data) return;
      const results = Array.isArray(data.results) ? data.results : [];
      for (const obs of results) {
        const sounds = Array.isArray(obs.sounds) ? obs.sounds : [];
        for (const snd of sounds) {
          const fileUrl = snd.file_url;
          if (!fileUrl || !/^https?:\/\//i.test(fileUrl)) continue;
          if (isAppleWebKit && /\.(ogg|oga|flac|opus)(\?|$)/i.test(fileUrl)) continue;
          const sc = scoreInatAudioObservation(obs, snd);
          const faves = Number(obs.faves_count) || 0;
          const gradeBadge = obs.quality_grade === 'research' ? 'RG' : 'ID?';
          const faveBadge = faves > 0 ? ` ★${faves}` : '';
          const who = obs.user && obs.user.login ? `@${obs.user.login}` : 'iNaturalist';
          addInatCand({
            url: fileUrl,
            score: sc,
            isPro: obs.quality_grade === 'research' && sc >= 65,
            source: `iNat (${gradeBadge}${faveBadge}) · ${who}`
          });
        }
      }
    } catch (_) {}
  };

  const buildRankedList = () => {
    const xcSorted = xcCandidates.slice().sort((a, b) => b.score - a.score);
    const inatSorted = inatCandidates.slice().sort((a, b) => b.score - a.score);
    const xcFiltered = proOnly ? xcSorted.filter(c => c.isPro || c.score >= 55) : xcSorted;
    const inatClean = proOnly ? inatSorted.filter(c => c.score >= 55) : inatSorted;
    const inatPool = inatClean.length > 0 ? inatClean : inatSorted;
    const xcTop = (xcFiltered.length > 0 ? xcFiltered : xcSorted).slice(0, 3);
    const inatTop = inatPool.slice(0, 3);
    // Priorità assoluta a Xeno-Canto quando disponibile; iNaturalist resta in coda come fallback
    return [...xcTop, ...inatTop].slice(0, 6);
  };

  const onQuickBatch = typeof opts.onQuickBatch === 'function' ? opts.onQuickBatch : null;
  let quickFired = false;
  const emitQuickList = (list) => {
    if (!onQuickBatch || quickFired || !list.length) return;
    quickFired = true;
    onQuickBatch(list);
  };

  // Xeno-Canto ha sempre priorità quando c'è una chiave XC:
  // lancia entrambi in parallelo ma NON avvia iNaturalist finché Xeno-Canto non ha finito con 0 risultati.
  if (xcKey) {
    let xcDone = false;
    const inatTask = queryInatVariant(variants[0], true).then(() => {
      if (xcDone && xcCandidates.length === 0 && inatCandidates.length > 0) {
        emitQuickList(buildRankedList());
      }
    });
    const xcTask = queryXcVariant(variants[0]).then(() => {
      xcDone = true;
      if (xcCandidates.length > 0) {
        emitQuickList(buildRankedList());
      } else if (inatCandidates.length > 0) {
        emitQuickList(buildRankedList());
      }
    });
    await Promise.all([xcTask, inatTask]);
  } else {
    await queryInatVariant(variants[0], true);
    if (inatCandidates.length > 0) emitQuickList(buildRankedList());
  }

  // Fallback parallelo su sinonimi / grado non-RG solo se non abbiamo trovato quasi nulla
  if (xcCandidates.length + inatCandidates.length < 2) {
    const fallbackTasks = [];
    if (variants[1]) {
      fallbackTasks.push(queryInatVariant(variants[1], true));
      if (xcKey) fallbackTasks.push(queryXcVariant(variants[1]));
    }
    if (inatCandidates.length === 0) {
      fallbackTasks.push(queryInatVariant(variants[0], false));
    }
    if (fallbackTasks.length) await Promise.all(fallbackTasks);
  }

  return buildRankedList();
}

/* === UTILITY GEOGRAFICA CONDIVISA + SPECIE TARGET === */
function wbHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getTargetSet() {
  try {
    const raw = localStorage.getItem(WB_STORAGE_KEYS.TARGETS);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(s => normSci(s)).filter(Boolean)) : new Set();
  } catch (_) {
    return new Set();
  }
}

function isTargetSpecies(spOrSci) {
  if (!spOrSci) return false;
  const sci = typeof spOrSci === 'string' ? spOrSci : spOrSci.sci;
  const k = normSci(sci);
  return Boolean(k && getTargetSet().has(k));
}

function toggleTargetSpecies(spOrSci) {
  const sci = typeof spOrSci === 'string' ? spOrSci : spOrSci?.sci;
  const k = normSci(sci);
  if (!k) return false;
  const set = getTargetSet();
  let added = false;
  if (set.has(k)) {
    set.delete(k);
  } else {
    set.add(k);
    added = true;
  }
  try {
    localStorage.setItem(WB_STORAGE_KEYS.TARGETS, JSON.stringify(Array.from(set)));
  } catch (_) {}
  try {
    window.dispatchEvent(new CustomEvent('wb:targets-updated', { detail: { sciKey: k, isTarget: added } }));
  } catch (_) {}
  return added;
}
