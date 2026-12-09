'use strict';

/**
 * ============================================================================
 * GUIDA RICCA 4ª ED. — INDICE PERSONALE (NOME SCIENTIFICO -> PAGINA / TAVOLA)
 * ============================================================================
 * Tabella personale per "Guida agli uccelli d'Europa, Nord Africa e Vicino
 * Oriente" (4ª ed., Ricca Editore).
 *
 * Puoi popolare RICCA4_BASE_INDEX qui sotto oppure importare/modificare i
 * numeri di pagina direttamente dall'app (salvati in localStorage).
 *
 * Formato accettato in RICCA4_BASE_INDEX:
 *   'erithacus rubecula': { page: 276, plate: '' },
 *   // oppure solo numero di pagina: 'erithacus rubecula': 276
 */
const RICCA4_BASE_INDEX = {
  // === NON-PASSERIFORMI: Anseriformi (Oche, Cigni, Anatre) ===
  'cygnus olor': '14',
  'cygnus cygnus': '14',
  'cygnus columbianus': '14',
  'cygnus atratus': '446',
  'anser caerulescens': '14',
  'anser albifrons': '16',
  'anser erythropus': '16',
  'anser anser': '18',
  'anser fabalis': '18',
  'anser serrirostris': '18',
  'anser brachyrhynchus': '18',
  'branta bernicla': '20',
  'branta canadensis': '20',
  'branta leucopsis': '20',
  'branta ruficollis': '22',
  'alopochen aegyptiaca': '22',
  'tadorna ferruginea': '22',
  'tadorna tadorna': '22',
  'anas platyrhynchos': '24',
  'anas acuta': '24',
  'mareca strepera': '24',
  'mareca penelope': '26',
  'mareca americana': '26',
  'spatula clypeata': '26',
  'marmaronetta angustirostris': '26',
  'anas crecca': '28',
  'sibirionetta formosa': '28',
  'spatula querquedula': '28',
  'spatula discors': '28',
  'netta rufina': '30',
  'aythya ferina': '30, 34',
  'aythya nyroca': '30, 35',
  'aythya fuligula': '32, 34',
  'aythya marila': '32, 34',
  'aythya collaris': '32, 34',
  'somateria mollissima': '36',
  'somateria spectabilis': '36',
  'melanitta nigra': '38, 40',
  'melanitta fusca': '38, 40',
  'melanitta stejnegeri': '38, 46',
  'clangula hyemalis': '40',
  'histrionicus histrionicus': '40',
  'bucephala clangula': '42',
  'mergellus albellus': '42',
  'mergus merganser': '44',
  'mergus serrator': '44',
  'oxyura leucocephala': '44',
  'oxyura jamaicensis': '446',
  'aix galericulata': '447',

  // === Galliformi ===
  'lagopus muta': '48',
  'lyrurus tetrix': '50',
  'tetrao urogallus': '50',
  'tetrastes bonasia': '50',
  'francolinus francolinus': '52',
  'phasianus colchicus': '54, 448',
  'alectoris barbara': '56',
  'alectoris chukar': '56',
  'alectoris graeca': '56',
  'alectoris rufa': '56',
  'perdix perdix': '58',
  'coturnix coturnix': '58',
  'pternistis erckelii': '448',
  'colinus virginianus': '448',

  // === Strolaghe, Svassi, Tubinari ===
  'gavia adamsii': '60',
  'gavia immer': '60',
  'gavia arctica': '62',
  'gavia stellata': '62',
  'tachybaptus ruficollis': '64',
  'podiceps auritus': '64',
  'podiceps nigricollis': '64',
  'podiceps cristatus': '66',
  'podiceps grisegena': '66',
  'fulmarus glacialis': '68',
  'calonectris diomedea': '68',
  'calonectris borealis': '68',
  'ardenna gravis': '68',
  'puffinus baroli': '70',
  'puffinus mauretanicus': '70',
  'puffinus yelkouan': '70',
  'ardenna grisea': '72',
  'bulweria bulwerii': '72',
  'hydrobates pelagicus': '74',
  'hydrobates leucorhous': '74',
  'hydrobates monorhis': '74',
  'oceanites oceanicus': '74',
  'daption capense': '440',
  'diomedea dabbenena': '440',
  'thalassarche melanophris': '76',
  'thalassarche chlororhynchos': '423',

  // === Pelecaniformi, Ciconiiformi, Fenicotteri ===
  'morus bassanus': '76',
  'sula leucogaster': '76, 424',
  'sula sula': '424',
  'pelecanus onocrotalus': '76',
  'pelecanus crispus': '76',
  'phalacrocorax carbo': '78',
  'gulosus aristotelis': '78',
  'microcarbo pygmaeus': '78',
  'botaurus stellaris': '80',
  'ixobrychus minutus': '80',
  'botaurus eurhythmus': '441',
  'nycticorax nycticorax': '80',
  'ardeola ralloides': '82',
  'bubulcus ibis': '82',
  'egretta garzetta': '82',
  'egretta gularis': '82',
  'egretta ardesiaca': '441',
  'ardea alba': '82',
  'ardea cinerea': '84',
  'ardea purpurea': '84',
  'ardea brachyrhyncha': '426',
  'ciconia ciconia': '84',
  'ciconia nigra': '84',
  'geronticus eremita': '86',
  'plegadis falcinellus': '86',
  'platalea leucorodia': '86',
  'threskiornis aethiopicus': '441, 450',
  'phoenicopterus roseus': '86',
  'phoenicopterus ruber': '450',
  'phoeniconaias minor': '86',

  // === Rapaci diurni ===
  'pandion haliaetus': '89',
  'gypaetus barbatus': '90',
  'gyps fulvus': '92',
  'gyps rueppelli': '92',
  'aegypius monachus': '92',
  'neophron percnopterus': '94',
  'haliaeetus albicilla': '94',
  'aquila adalberti': '96',
  'aquila chrysaetos': '96',
  'aquila heliaca': '96',
  'clanga clanga': '98',
  'clanga pomarina': '98',
  'aquila nipalensis': '100',
  'aquila rapax': '100',
  'aquila fasciata': '102',
  'hieraaetus pennatus': '102',
  'circaetus gallicus': '102',
  'elanus caeruleus': '104',
  'milvus migrans': '104',
  'milvus milvus': '104',
  'circus aeruginosus': '106',
  'circus cyaneus': '106',
  'circus macrourus': '108',
  'circus pygargus': '108',
  'buteo buteo': '106, 110',
  'buteo lagopus': '110',
  'buteo rufinus': '112',
  'pernis apivorus': '114',
  'pernis ptilorhynchus': '114',
  'accipiter gentilis': '116',
  'accipiter nisus': '116',
  'tachyspiza brevipes': '118',
  'falco naumanni': '120',
  'falco tinnunculus': '120',
  'falco vespertinus': '120',
  'falco eleonorae': '120',
  'falco concolor': '122',
  'falco subbuteo': '122',
  'falco columbarius': '124',
  'falco peregrinus': '124',
  'falco biarmicus': '126',
  'falco cherrug': '126',
  'falco amurensis': '428',

  // === Gruiformi, Rallidi, Otarde ===
  'turnix sylvaticus': '58',
  'crex crex': '58',
  'rallus aquaticus': '128',
  'porzana porzana': '128',
  'zapornia parva': '128',
  'zapornia pusilla': '128',
  'aenigmatolimnas marginalis': '441',
  'gallinula chloropus': '130',
  'paragallinula angulata': '441',
  'porphyrio porphyrio': '130',
  'porphyrio alleni': '428',
  'porphyrio martinica': '428',
  'fulica atra': '130',
  'fulica cristata': '130',
  'grus grus': '132',
  'grus virgo': '132',
  'otis tarda': '134',
  'tetrax tetrax': '134',
  'chlamydotis macqueenii': '134',
  'chlamydotis undulata': '134',

  // === Caradriformi: Limicoli ===
  'haematopus ostralegus': '138',
  'himantopus himantopus': '138',
  'recurvirostra avosetta': '138',
  'burhinus oedicnemus': '140',
  'cursorius cursor': '140',
  'glareola pratincola': '140',
  'glareola nordmanni': '140',
  'charadrius dubius': '142',
  'charadrius hiaticula': '142',
  'charadrius alexandrinus': '144',
  'anarhynchus leschenaultii': '144',
  'anarhynchus atrifrons': '144',
  'anarhynchus asiaticus': '146',
  'charadrius morinellus': '146',
  'pluvialis squatarola': '146',
  'pluvialis apricaria': '148',
  'pluvialis dominica': '148',
  'pluvialis fulva': '148',
  'vanellus vanellus': '150',
  'vanellus spinosus': '150',
  'vanellus gregarius': '150',
  'vanellus leucurus': '150',
  'vanellus cinereus': '442',
  'arenaria interpres': '152',
  'calidris alba': '152',
  'calidris canutus': '152',
  'calidris maritima': '152',
  'calidris alpina': '154',
  'calidris ferruginea': '154',
  'calidris falcinellus': '154',
  'calidris minuta': '137, 156',
  'calidris minutilla': '156',
  'calidris temminckii': '156',
  'calidris bairdii': '158',
  'calidris fuscicollis': '158',
  'calidris mauri': '158',
  'calidris ruficollis': '158',
  'calidris acuminata': '160',
  'calidris melanotos': '160',
  'calidris pugnax': '160',
  'calidris subruficollis': '160',
  'actitis hypoleucos': '162',
  'actitis macularius': '166',
  'xenus cinereus': '162',
  'tringa glareola': '162',
  'tringa ochropus': '162',
  'tringa erythropus': '164',
  'tringa nebularia': '164',
  'tringa stagnatilis': '164',
  'tringa totanus': '164',
  'tringa flavipes': '166',
  'tringa semipalmata': '432',
  'limosa lapponica': '168',
  'limosa limosa': '168',
  'numenius arquata': '168',
  'numenius phaeopus': '168',
  'bartramia longicauda': '170',
  'gallinago gallinago': '172',
  'gallinago media': '172',
  'gallinago stenura': '174',
  'lymnocryptes minimus': '172',
  'scolopax rusticola': '172',
  'limnodromus scolopaceus': '174',
  'phalaropus fulicarius': '176',
  'phalaropus lobatus': '176',
  'phalaropus tricolor': '176',

  // === Caradriformi: Stercorari, Gabbiani, Sterne, Alcidi ===
  'stercorarius pomarinus': '179',
  'stercorarius skua': '179',
  'stercorarius longicaudus': '180',
  'stercorarius parasiticus': '180',
  'chroicocephalus genei': '184',
  'chroicocephalus philadelphia': '184',
  'chroicocephalus ridibundus': '184',
  'chroicocephalus cirrocephalus': '432',
  'ichthyaetus melanocephalus': '186',
  'ichthyaetus audouinii': '190',
  'ichthyaetus ichthyaetus': '192',
  'larus canus': '186',
  'larus delawarensis': '186',
  'larus argentatus': '188, 192, 193',
  'larus michahellis': '190',
  'larus cachinnans': '192',
  'larus fuscus': '194',
  'larus marinus': '194',
  'larus glaucoides': '198',
  'larus hyperboreus': '198',
  'leucophaeus atricilla': '200',
  'leucophaeus pipixcan': '200',
  'hydrocoloeus minutus': '196',
  'rhodostethia rosea': '196',
  'rissa tridactyla': '196',
  'xema sabini': '196',
  'pagophila eburnea': '198',
  'hydroprogne caspia': '202',
  'thalasseus albididorsalis': '204',
  'thalasseus bengalensis': '204',
  'thalasseus sandvicensis': '206',
  'gelochelidon nilotica': '206',
  'sterna dougallii': '208',
  'sterna hirundo': '208',
  'sterna paradisaea': '208',
  'sternula albifrons': '210',
  'onychoprion fuscatus': '214',
  'chlidonias hybrida': '212',
  'chlidonias leucopterus': '212',
  'chlidonias niger': '212',
  'alle alle': '216',
  'fratercula arctica': '216',
  'alca torda': '218',
  'uria aalge': '218',
  'uria lomvia': '218',

  // === Grandule, Colombi, Cuculi, Pappagalli ===
  'pterocles alchata': '220',
  'pterocles senegallus': '220',
  'syrrhaptes paradoxus': '434',
  'columba livia': '222',
  'columba oenas': '222',
  'columba palumbus': '222',
  'streptopelia decaocto': '226',
  'streptopelia orientalis': '226',
  'spilopelia senegalensis': '226',
  'streptopelia turtur': '226',
  'clamator glandarius': '228',
  'cuculus canorus': '228',
  'coccyzus americanus': '228',
  'coccyzus erythropthalmus': '228',
  'psittacula krameri': '451',
  'myiopsitta monachus': '451',

  // === Rapaci notturni ===
  'bubo bubo': '230',
  'strix uralensis': '232',
  'aegolius funereus': '234',
  'glaucidium passerinum': '234',
  'asio flammeus': '236',
  'asio otus': '236',
  'tyto alba': '238',
  'strix aluco': '238',
  'athene noctua': '240',
  'otus scops': '240',

  // === Succiacapre, Rondoni, Coraciformi, Picchi ===
  'caprimulgus europaeus': '242',
  'caprimulgus ruficollis': '242',
  'caprimulgus aegyptius': '242',
  'apus apus': '244',
  'apus pallidus': '244',
  'tachymarptis melba': '244',
  'apus affinis': '246',
  'apus caffer': '246',
  'apus pacificus': '246',
  'alcedo atthis': '248',
  'ceryle rudis': '248',
  'upupa epops': '248',
  'merops apiaster': '250',
  'merops persicus': '250',
  'coracias garrulus': '250',
  'picus viridis': '252',
  'picus canus': '252',
  'dryocopus martius': '252',
  'dendrocopos major': '254',
  'dendrocoptes medius': '254',
  'dryobates minor': '256',
  'dendrocopos leucotos': '256',
  'picoides tridactylus': '256',
  'jynx torquilla': '256',

  // === PASSERIFORMI: Allodole, Rondini, Motacillidi ===
  'alauda arvensis': '258',
  'alauda leucoptera': '264',
  'galerida cristata': '258',
  'lullula arborea': '260',
  'calandrella brachydactyla': '260',
  'alaudala rufescens': '260',
  'alaudala heinei': '260',
  'ammomanes cinctura': '262',
  'melanocorypha bimaculata': '264',
  'melanocorypha calandra': '264',
  'melanocorypha yeltoniensis': '264',
  'alaemon alaudipes': '266',
  'chersophilus duponti': '266',
  'eremophila alpestris': '266',
  'ptyonoprogne rupestris': '268',
  'riparia riparia': '268',
  'cecropis daurica': '270',
  'delichon urbicum': '270',
  'hirundo rustica': '270',
  'anthus campestris': '272',
  'anthus godlewskii': '272',
  'anthus richardi': '272',
  'anthus petrosus': '274',
  'anthus spinoletta': '274',
  'anthus rubescens': '274',
  'anthus japonicus': '274',
  'anthus hodgsoni': '276',
  'anthus pratensis': '276',
  'anthus trivialis': '276',
  'anthus cervinus': '278',
  'motacilla alba': '278',
  'motacilla cinerea': '280',
  'motacilla citreola': '280',
  'motacilla flava': '280, 281',
  'motacilla tschutschensis': '435',

  // === Beccofrusone, Merlo acquaiolo, Scricciolo, Passere scopaiole ===
  'bombycilla garrulus': '282',
  'cinclus cinclus': '282',
  'troglodytes troglodytes': '348',
  'prunella atrogularis': '284',
  'prunella collaris': '284',
  'prunella modularis': '284',
  'prunella montanella': '284',

  // === Muscicapidi (Pettirosso, Usignoli, Codirossi, Saltimpali, Monachelle, Pigliamosche) ===
  'erithacus rubecula': '286',
  'luscinia luscinia': '286',
  'luscinia megarhynchos': '286',
  'cercotrichas galactotes': '288',
  'luscinia svecica': '290',
  'calliope calliope': '290',
  'tarsiger cyanurus': '290',
  'phoenicurus moussieri': '292',
  'phoenicurus ochruros': '292',
  'phoenicurus phoenicurus': '292',
  'oenanthe oenanthe': '294',
  'oenanthe isabellina': '294',
  'oenanthe seebohmi': '294',
  'oenanthe hispanica': '296',
  'oenanthe pleschanka': '296',
  'oenanthe deserti': '298',
  'oenanthe leucopyga': '300',
  'oenanthe leucura': '300',
  'oenanthe monacha': '300',
  'saxicola rubetra': '304',
  'saxicola rubicola': '304',
  'saxicola maurus': '304',
  'saxicola stejnegeri': '304',
  'saxicola caprata': '437',
  'monticola saxatilis': '308',
  'monticola solitarius': '308',
  'muscicapa striata': '350',
  'muscicapa tyrrhenica': '350',
  'ficedula albicollis': '350',
  'ficedula parva': '350',
  'ficedula hypoleuca': '352',
  'ficedula semitorquata': '352',
  'ficedula speculigera': '352',
  'ficedula mugimaki': '444',

  // === Turdidi ===
  'turdus iliacus': '306',
  'turdus philomelos': '306',
  'turdus pilaris': '306',
  'turdus viscivorus': '306',
  'turdus merula': '308',
  'turdus torquatus': '308',
  'catharus guttatus': '310',
  'catharus minimus': '310',
  'catharus ustulatus': '310',
  'geokichla sibirica': '312',
  'zoothera aurea': '312',
  'turdus atrogularis': '312',
  'turdus ruficollis': '312',
  'turdus eunomus': '312',
  'turdus naumanni': '312',
  'turdus obscurus': '312',

  // === Silvidi, Acrocefalidi, Locustellidi, Cisticolidi, Filloscopidi, Regoli ===
  'sylvia atricapilla': '314',
  'sylvia borin': '314',
  'curruca nisoria': '314',
  'curruca communis': '316',
  'curruca crassirostris': '316',
  'curruca hortensis': '316',
  'curruca curruca': '316',
  'curruca melanocephala': '318',
  'curruca melanothorax': '318',
  'curruca ruppeli': '318',
  'curruca mystacea': '318, 319',
  'curruca cantillans': '320',
  'curruca iberiae': '320',
  'curruca subalpina': '320',
  'curruca conspicillata': '320',
  'curruca sarda': '322',
  'curruca undata': '322',
  'curruca deserticola': '322',
  'curruca deserti': '324',
  'curruca nana': '324',
  'cisticola juncidis': '326',
  'acrocephalus melanopogon': '326',
  'acrocephalus paludicola': '326',
  'acrocephalus schoenobaenus': '326',
  'locustella naevia': '328',
  'locustella fluviatilis': '330',
  'locustella luscinioides': '330',
  'cettia cetti': '330',
  'acrocephalus agricola': '332',
  'acrocephalus dumetorum': '332',
  'acrocephalus palustris': '332',
  'acrocephalus scirpaceus': '332',
  'acrocephalus arundinaceus': '334',
  'hippolais icterina': '336',
  'hippolais olivetorum': '336',
  'hippolais polyglotta': '336',
  'iduna caligata': '338',
  'iduna opaca': '338',
  'iduna pallida': '338',
  'phylloscopus bonelli': '340',
  'phylloscopus orientalis': '340',
  'phylloscopus sibilatrix': '340',
  'phylloscopus trochilus': '340',
  'phylloscopus collybita': '342',
  'phylloscopus ibericus': '342',
  'phylloscopus borealis': '344',
  'phylloscopus trochiloides': '344',
  'phylloscopus fuscatus': '346',
  'phylloscopus humei': '346',
  'phylloscopus inornatus': '346',
  'phylloscopus proregulus': '346',
  'phylloscopus schwarzi': '346',
  'regulus ignicapilla': '348',
  'regulus regulus': '348',

  // === Cince, Codibugnolo, Basettino, Pendolino, Picchi muratori, Rampichini ===
  'cyanistes caeruleus': '354',
  'cyanistes teneriffae': '354',
  'parus major': '354',
  'poecile montanus': '356',
  'poecile palustris': '356',
  'poecile lugubris': '358',
  'lophophanes cristatus': '358',
  'periparus ater': '358',
  'aegithalos caudatus': '360',
  'panurus biarmicus': '360',
  'remiz pendulinus': '360',
  'sitta europaea': '362',
  'certhia brachydactyla': '364',
  'certhia familiaris': '364',
  'tichodroma muraria': '364',

  // === Averle, Corvidi, Rigogolo, Storni ===
  'lanius excubitor': '366',
  'lanius meridionalis': '366',
  'lanius minor': '366',
  'lanius collurio': '368',
  'lanius cristatus': '368',
  'lanius isabellinus': '368',
  'lanius phoenicuroides': '368',
  'lanius nubicus': '370',
  'lanius senator': '370',
  'pica pica': '374',
  'garrulus glandarius': '376',
  'nucifraga caryocatactes': '376',
  'pyrrhocorax graculus': '378',
  'pyrrhocorax pyrrhocorax': '378',
  'coloeus monedula': '378',
  'corvus corax': '380',
  'corvus cornix': '380',
  'corvus corone': '380',
  'corvus frugilegus': '380',
  'corvus ruficollis': '382',
  'oriolus oriolus': '384',
  'pastor roseus': '384',
  'sturnus unicolor': '384',
  'sturnus vulgaris': '384',
  'acridotheres tristis': '452',
  'leiothrix lutea': '452',

  // === Passeri, Fringuelli, Estrildidi ===
  'passer domesticus': '386',
  'passer hispaniolensis': '386',
  'passer italiae': '386',
  'passer montanus': '386',
  'petronia petronia': '388',
  'montifringilla nivalis': '388',
  'fringilla coelebs': '390',
  'fringilla spodiogenys': '391',
  'fringilla montifringilla': '390',
  'acanthis cabaret': '392',
  'linaria cannabina': '392',
  'linaria flavirostris': '392',
  'carduelis carduelis': '394',
  'carduelis citrinella': '394',
  'carduelis corsicana': '394',
  'chloris chloris': '394',
  'spinus spinus': '394',
  'serinus serinus': '396',
  'coccothraustes coccothraustes': '398',
  'pinicola enucleator': '398',
  'pyrrhula pyrrhula': '398',
  'loxia curvirostra': '400',
  'loxia leucoptera': '400',
  'loxia pytyopsittacus': '400',
  'carpodacus erythrinus': '402',
  'bucanetes githagineus': '404',
  'amandava amandava': '453',
  'euodice malabarica': '453',

  // === Zigoli & Accidentali americani ===
  'emberiza pallasi': '406',
  'emberiza pusilla': '406',
  'emberiza schoeniclus': '406',
  'calcarius lapponicus': '408',
  'plectrophenax nivalis': '408',
  'emberiza rustica': '408',
  'emberiza caesia': '410',
  'emberiza hortulana': '410',
  'emberiza cirlus': '412',
  'emberiza citrinella': '412',
  'emberiza leucocephalos': '412',
  'emberiza aureola': '414, 420',
  'emberiza bruniceps': '414',
  'emberiza melanocephala': '414',
  'emberiza cia': '416',
  'emberiza calandra': '416',
  'emberiza spodocephala': '439',
  'vireo olivaceus': '418',
  'dolichonyx oryzivorus': '420'
};

(function initWatchBirdingGuida() {
  const LS_KEY = 'wb_ricca4_index_v1';

  function normKey(sci) {
    if (typeof normSci === 'function') return normSci(sci);
    return String(sci || '')
      .toLowerCase()
      .replace(/\(.*?\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeEntry(val) {
    if (val == null) return null;
    if (typeof val === 'number' || typeof val === 'string') {
      const p = String(val).trim();
      return p ? { page: p, plate: '' } : null;
    }
    if (typeof val === 'object') {
      const page = String(val.page ?? val.pag ?? val.p ?? '').trim();
      const plate = String(val.plate ?? val.tav ?? val.tavola ?? '').trim();
      if (!page && !plate) return null;
      return { page, plate };
    }
    return null;
  }

  function loadOverrides() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveOverrides(map) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function buildNormalizedBase() {
    const out = {};
    for (const [k, v] of Object.entries(RICCA4_BASE_INDEX)) {
      const nk = normKey(k);
      const entry = normalizeEntry(v);
      if (nk && entry) out[nk] = entry;
    }
    return out;
  }

  const baseMap = buildNormalizedBase();

  function getSciCandidates(spOrSci) {
    const rawSci = typeof spOrSci === 'string' ? spOrSci : (spOrSci?.sci || '');
    if (!rawSci) return [];
    const list = typeof getAllSciVariants === 'function'
      ? getAllSciVariants(rawSci)
      : [rawSci];
    const seen = new Set();
    const out = [];
    for (const s of list) {
      const nk = normKey(s);
      if (nk && !seen.has(nk)) {
        seen.add(nk);
        out.push(nk);
      }
    }
    return out;
  }

  function formatGuideEntry(entry) {
    if (!entry || (!entry.page && !entry.plate)) {
      return {
        page: '',
        plate: '',
        hasRef: false,
        label: 'Ricca 4ª ed. · pag. —',
        shortLabel: ''
      };
    }
    const parts = ['Ricca 4ª ed.'];
    if (entry.page) parts.push(`pag. ${entry.page}`);
    if (entry.plate) parts.push(`tav. ${entry.plate}`);
    const shortLabel = entry.page
      ? `Ricca p. ${entry.page}`
      : `Ricca tav. ${entry.plate}`;
    return {
      page: entry.page || '',
      plate: entry.plate || '',
      hasRef: true,
      label: parts.join(' · '),
      shortLabel
    };
  }

  function getGuideRef(spOrSci) {
    const candidates = getSciCandidates(spOrSci);
    if (!candidates.length) return formatGuideEntry(null);
    const overrides = loadOverrides();
    for (const k of candidates) {
      if (Object.prototype.hasOwnProperty.call(overrides, k)) {
        const entry = normalizeEntry(overrides[k]);
        if (entry) return formatGuideEntry(entry);
      }
    }
    for (const k of candidates) {
      if (baseMap[k]) return formatGuideEntry(baseMap[k]);
    }
    return formatGuideEntry(null);
  }

  function emitUpdate(sciKey) {
    syncModalStats();
    try {
      window.dispatchEvent(new CustomEvent('wb:guida-updated', { detail: { sciKey } }));
    } catch (_) {}
  }

  function setGuideRef(spOrSci, page, plate = '') {
    const candidates = getSciCandidates(spOrSci);
    const key = candidates[0];
    if (!key) return false;
    const overrides = loadOverrides();
    const cleanPage = String(page ?? '').trim();
    const cleanPlate = String(plate ?? '').trim();
    if (!cleanPage && !cleanPlate) {
      delete overrides[key];
    } else {
      overrides[key] = { page: cleanPage, plate: cleanPlate };
    }
    saveOverrides(overrides);
    emitUpdate(key);
    return true;
  }

  function getMappedCount() {
    const overrides = loadOverrides();
    const keys = new Set(Object.keys(baseMap));
    for (const [k, v] of Object.entries(overrides)) {
      if (normalizeEntry(v)) keys.add(k);
    }
    return keys.size;
  }

  function importGuideText(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return 0;
    const overrides = loadOverrides();
    let count = 0;

    if (text.startsWith('{') || text.startsWith('[')) {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          const nk = normKey(row?.sci || row?.scientific || row?.nome_scientifico || '');
          const entry = normalizeEntry(row);
          if (nk && entry) {
            overrides[nk] = entry;
            count++;
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          const nk = normKey(k);
          const entry = normalizeEntry(v);
          if (nk && entry) {
            overrides[nk] = entry;
            count++;
          }
        }
      }
    } else {
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
        const cols = line.split(sep).map(c => c.replace(/^["']|["']$/g, '').trim());
        if (cols.length < 2) continue;
        if (/^(sci|scientific|nome|species)/i.test(cols[0]) && /^(pag|page|tav)/i.test(cols[1])) continue;
        const nk = normKey(cols[0]);
        const entry = normalizeEntry({ page: cols[1], plate: cols[2] || '' });
        if (nk && entry) {
          overrides[nk] = entry;
          count++;
        }
      }
    }

    if (count > 0) {
      saveOverrides(overrides);
      emitUpdate('*');
    }
    return count;
  }

  function exportGuideJson() {
    const merged = { ...baseMap };
    const overrides = loadOverrides();
    for (const [k, v] of Object.entries(overrides)) {
      const entry = normalizeEntry(v);
      if (entry) merged[k] = entry;
    }
    return JSON.stringify(merged, null, 2);
  }

  function clearOverrides() {
    try { localStorage.removeItem(LS_KEY); } catch (_) {}
    emitUpdate('*');
  }

  function syncModalStats() {
    const statEl = document.getElementById('wbGuidaCountText');
    if (!statEl) return;
    const n = getMappedCount();
    statEl.textContent = n === 1
      ? '1 specie mappata nella tua tabella personale'
      : `${n} specie mappate nella tua tabella personale`;
  }

  function bindModalControls() {
    const fileInput = document.getElementById('wbGuidaImportInput');
    const exportBtn = document.getElementById('wbGuidaExportBtn');
    const clearBtn = document.getElementById('wbGuidaClearBtn');

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const added = importGuideText(String(reader.result || ''));
            if (typeof showToast === 'function') {
              showToast(added > 0 ? `Importate ${added} pagine Ricca 4ª ed.` : 'Nessuna riga valida trovata');
            }
          } catch (_) {
            if (typeof showToast === 'function') showToast('Errore lettura file tabella guida');
          }
          fileInput.value = '';
        };
        reader.readAsText(file, 'utf-8');
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const json = exportGuideJson();
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ricca-4ed-pagine.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        clearOverrides();
        if (typeof showToast === 'function') showToast('Tabella personale Ricca 4ª ed. svuotata');
      });
    }

    syncModalStats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindModalControls);
  } else {
    bindModalControls();
  }

  window.getGuideRef = getGuideRef;
  window.setGuideRef = setGuideRef;
  window.wbGuida = {
    getRef: getGuideRef,
    setRef: setGuideRef,
    importText: importGuideText,
    exportJson: exportGuideJson,
    clear: clearOverrides,
    getMappedCount
  };
})();
