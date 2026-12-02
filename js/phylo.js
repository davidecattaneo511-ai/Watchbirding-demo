'use strict';

/* === MOTORE ALBERO EVOLUTIVO RADIALE v3 (TASSONOMIA COMPLETA 584 SPECIE + STIME TIMETREE/STILLER 2024/OLIVEROS 2019) === */
(function initEverybirdPhyloEngine() {
  const ORDER_LABELS = {
    Passeriformes: 'Passeriformi',
    Psittaciformes: 'Pappagalli',
    Falconiformes: 'Falchi',
    Piciformes: 'Picchi',
    Coraciiformes: 'Martin pesc. e grucc.',
    Bucerotiformes: 'Upupe',
    Strigiformes: 'Gufi e civette',
    Accipitriformes: 'Aquile e poiane',
    Pelecaniformes: 'Aironi, ibis e pellicani',
    Suliformes: 'Cormorani e sule',
    Ciconiiformes: 'Cicogne',
    Procellariiformes: 'Berte e albatri',
    Gaviiformes: 'Strolaghe',
    Charadriiformes: 'Limicoli, gabbiani e alche',
    Gruiformes: 'Gru e rallidi',
    Apodiformes: 'Rondoni',
    Caprimulgiformes: 'Succiacapre',
    Otidiformes: 'Otarde',
    Cuculiformes: 'Cuculi',
    Pterocliformes: 'Granduli e sirratti',
    Columbiformes: 'Piccioni e tortore',
    Podicipediformes: 'Svassi',
    Phoenicopteriformes: 'Fenicotteri',
    Anseriformes: 'Anatre, oche e cigni',
    Galliformes: 'Galliformi'
  };

  // Stime divergenza stelo dell'ordine in MYA (Stiller et al. 2024 Nature / Prum et al. 2015 / TimeTree)
  const ORDER_MYA = {
    Passeriformes: 57, Psittaciformes: 57, Falconiformes: 60,
    Piciformes: 52, Coraciiformes: 52, Bucerotiformes: 54,
    Strigiformes: 61, Accipitriformes: 61,
    Pelecaniformes: 57, Suliformes: 57, Ciconiiformes: 58,
    Procellariiformes: 60, Gaviiformes: 60,
    Charadriiformes: 65, Gruiformes: 63,
    Apodiformes: 63, Caprimulgiformes: 63,
    Otidiformes: 61, Cuculiformes: 61,
    Pterocliformes: 62, Columbiformes: 62,
    Podicipediformes: 56, Phoenicopteriformes: 56,
    Anseriformes: 68, Galliformes: 68
  };

  // Cladogramma completo degli ordini avifauna italiana (Neognathae ~88 MYA, K-Pg ~66 MYA)
  const AVIAN_CLADOGRAM = {
    id: 'Neognathae', mya: 88, children: [
      {
        id: 'Neoaves', mya: 69, children: [
          {
            id: 'Telluraves', mya: 64, children: [
              {
                id: 'Australaves', mya: 60, children: [
                  {
                    id: 'Psittacopasserae', mya: 57, children: [
                      { order: 'Passeriformes', mya: 0 },
                      { order: 'Psittaciformes', mya: 0 }
                    ]
                  },
                  { order: 'Falconiformes', mya: 0 }
                ]
              },
              {
                id: 'Afroaves', mya: 61, children: [
                  {
                    id: 'Coraciimorphae', mya: 56, children: [
                      {
                        id: 'Picocoraciae', mya: 52, children: [
                          { order: 'Piciformes', mya: 0 },
                          { order: 'Coraciiformes', mya: 0 }
                        ]
                      },
                      { order: 'Bucerotiformes', mya: 0 }
                    ]
                  },
                  {
                    id: 'Accipitrimorphae_Strig', mya: 61, children: [
                      { order: 'Strigiformes', mya: 0 },
                      { order: 'Accipitriformes', mya: 0 }
                    ]
                  }
                ]
              }
            ]
          },
          {
            id: 'Aequornithes', mya: 62, children: [
              {
                id: 'Pelecanimorphae', mya: 58, children: [
                  { order: 'Pelecaniformes', mya: 0 },
                  { order: 'Suliformes', mya: 0 },
                  { order: 'Ciconiiformes', mya: 0 }
                ]
              },
              {
                id: 'Austrodyptornithes', mya: 60, children: [
                  { order: 'Procellariiformes', mya: 0 },
                  { order: 'Gaviiformes', mya: 0 }
                ]
              }
            ]
          },
          {
            id: 'Cursorimorphae', mya: 65, children: [
              { order: 'Charadriiformes', mya: 0 },
              { order: 'Gruiformes', mya: 0 }
            ]
          },
          {
            id: 'Strisores', mya: 63, children: [
              { order: 'Apodiformes', mya: 0 },
              { order: 'Caprimulgiformes', mya: 0 }
            ]
          },
          {
            id: 'Columbaves', mya: 64, children: [
              {
                id: 'Otidimorphae', mya: 61, children: [
                  { order: 'Otidiformes', mya: 0 },
                  { order: 'Cuculiformes', mya: 0 }
                ]
              },
              {
                id: 'Columbimorphae', mya: 62, children: [
                  { order: 'Columbiformes', mya: 0 },
                  { order: 'Pterocliformes', mya: 0 }
                ]
              }
            ]
          },
          {
            id: 'Mirandornithes', mya: 56, children: [
              { order: 'Podicipediformes', mya: 0 },
              { order: 'Phoenicopteriformes', mya: 0 }
            ]
          }
        ]
      },
      {
        id: 'Galloanserae', mya: 68, children: [
          { order: 'Anseriformes', mya: 0 },
          { order: 'Galliformes', mya: 0 }
        ]
      }
    ]
  };

  // Mappatura completa Genere -> { order, family, clade? } per tutte le 584 specie italiane
  const GENUS_TAXONOMY = {
    // Anseriformes -> Anatidae (con sottofamiglie/tribù reali per navigazione chiara)
    cygnus:      { order: 'Anseriformes', family: 'Cigni e Oche (Anserinae)', famLat: 'Anatidae' },
    anser:       { order: 'Anseriformes', family: 'Cigni e Oche (Anserinae)', famLat: 'Anatidae' },
    branta:      { order: 'Anseriformes', family: 'Cigni e Oche (Anserinae)', famLat: 'Anatidae' },
    tadorna:     { order: 'Anseriformes', family: 'Volpoche e Casarche (Tadorninae)', famLat: 'Anatidae' },
    alopochen:   { order: 'Anseriformes', family: 'Volpoche e Casarche (Tadorninae)', famLat: 'Anatidae' },
    anas:        { order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    mareca:      { order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    spatula:     { order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    sibirionetta:{ order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    marmaronetta:{ order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    aix:         { order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    callonetta:  { order: 'Anseriformes', family: 'Anatre di superficie (Anatini)', famLat: 'Anatidae' },
    aythya:      { order: 'Anseriformes', family: 'Anatre tuffatrici (Aythyini)', famLat: 'Anatidae' },
    netta:       { order: 'Anseriformes', family: 'Anatre tuffatrici (Aythyini)', famLat: 'Anatidae' },
    mergus:      { order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    mergellus:   { order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    bucephala:   { order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    somateria:   { order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    melanitta:   { order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    clangula:    { order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    histrionicus:{ order: 'Anseriformes', family: 'Smerghi ed Edredoni (Mergini)', famLat: 'Anatidae' },
    oxyura:      { order: 'Anseriformes', family: 'Gobbi (Oxyurini)', famLat: 'Anatidae' },

    // Galliformes
    phasianus:   { order: 'Galliformes', family: 'Phasianidae' },
    coturnix:    { order: 'Galliformes', family: 'Phasianidae' },
    alectoris:   { order: 'Galliformes', family: 'Phasianidae' },
    perdix:      { order: 'Galliformes', family: 'Phasianidae' },
    lagopus:     { order: 'Galliformes', family: 'Phasianidae' },
    lyrurus:     { order: 'Galliformes', family: 'Phasianidae' },
    tetrao:      { order: 'Galliformes', family: 'Phasianidae' },
    tetrastes:   { order: 'Galliformes', family: 'Phasianidae' },
    francolinus: { order: 'Galliformes', family: 'Phasianidae' },
    pternistis:  { order: 'Galliformes', family: 'Phasianidae' },
    colinus:     { order: 'Galliformes', family: 'Odontophoridae' },

    // Phoenicopteriformes & Podicipediformes & Gaviiformes
    phoenicopterus: { order: 'Phoenicopteriformes', family: 'Phoenicopteridae' },
    phoeniconaias:  { order: 'Phoenicopteriformes', family: 'Phoenicopteridae' },
    tachybaptus: { order: 'Podicipediformes', family: 'Podicipedidae' },
    podiceps:    { order: 'Podicipediformes', family: 'Podicipedidae' },
    gavia:       { order: 'Gaviiformes', family: 'Gaviidae' },

    // Procellariiformes
    diomedea:     { order: 'Procellariiformes', family: 'Diomedeidae' },
    thalassarche: { order: 'Procellariiformes', family: 'Diomedeidae' },
    oceanites:    { order: 'Procellariiformes', family: 'Oceanitidae' },
    hydrobates:   { order: 'Procellariiformes', family: 'Hydrobatidae' },
    calonectris:  { order: 'Procellariiformes', family: 'Procellariidae' },
    ardenna:      { order: 'Procellariiformes', family: 'Procellariidae' },
    puffinus:     { order: 'Procellariiformes', family: 'Procellariidae' },
    fulmarus:     { order: 'Procellariiformes', family: 'Procellariidae' },
    daption:      { order: 'Procellariiformes', family: 'Procellariidae' },
    bulweria:     { order: 'Procellariiformes', family: 'Procellariidae' },

    // Pelecaniformes, Suliformes, Ciconiiformes
    pelecanus:    { order: 'Pelecaniformes', family: 'Pelecanidae' },
    botaurus:     { order: 'Pelecaniformes', family: 'Ardeidae' },
    ixobrychus:   { order: 'Pelecaniformes', family: 'Ardeidae' },
    nycticorax:   { order: 'Pelecaniformes', family: 'Ardeidae' },
    ardeola:      { order: 'Pelecaniformes', family: 'Ardeidae' },
    bubulcus:     { order: 'Pelecaniformes', family: 'Ardeidae' },
    egretta:      { order: 'Pelecaniformes', family: 'Ardeidae' },
    ardea:        { order: 'Pelecaniformes', family: 'Ardeidae' },
    threskiornis: { order: 'Pelecaniformes', family: 'Threskiornithidae' },
    plegadis:     { order: 'Pelecaniformes', family: 'Threskiornithidae' },
    platalea:     { order: 'Pelecaniformes', family: 'Threskiornithidae' },
    geronticus:   { order: 'Pelecaniformes', family: 'Threskiornithidae' },
    ciconia:      { order: 'Ciconiiformes', family: 'Ciconiidae' },
    morus:        { order: 'Suliformes', family: 'Sulidae' },
    sula:         { order: 'Suliformes', family: 'Sulidae' },
    phalacrocorax:{ order: 'Suliformes', family: 'Phalacrocoracidae' },
    microcarbo:   { order: 'Suliformes', family: 'Phalacrocoracidae' },
    gulosus:      { order: 'Suliformes', family: 'Phalacrocoracidae' },

    // Gruiformes & Otidiformes
    grus:            { order: 'Gruiformes', family: 'Gruidae' },
    rallus:          { order: 'Gruiformes', family: 'Rallidae' },
    porzana:         { order: 'Gruiformes', family: 'Rallidae' },
    zapornia:        { order: 'Gruiformes', family: 'Rallidae' },
    crex:            { order: 'Gruiformes', family: 'Rallidae' },
    gallinula:       { order: 'Gruiformes', family: 'Rallidae' },
    paragallinula:   { order: 'Gruiformes', family: 'Rallidae' },
    fulica:          { order: 'Gruiformes', family: 'Rallidae' },
    porphyrio:       { order: 'Gruiformes', family: 'Rallidae' },
    aenigmatolimnas: { order: 'Gruiformes', family: 'Rallidae' },
    tetrax:          { order: 'Otidiformes', family: 'Otididae' },
    otis:            { order: 'Otidiformes', family: 'Otididae' },
    chlamydotis:     { order: 'Otidiformes', family: 'Otididae' },

    // Charadriiformes
    turnix:          { order: 'Charadriiformes', family: 'Turnicidae' },
    burhinus:        { order: 'Charadriiformes', family: 'Burhinidae' },
    haematopus:      { order: 'Charadriiformes', family: 'Haematopodidae' },
    himantopus:      { order: 'Charadriiformes', family: 'Recurvirostridae' },
    recurvirostra:   { order: 'Charadriiformes', family: 'Recurvirostridae' },
    vanellus:        { order: 'Charadriiformes', family: 'Charadriidae' },
    pluvialis:       { order: 'Charadriiformes', family: 'Charadriidae' },
    charadrius:      { order: 'Charadriiformes', family: 'Charadriidae' },
    anarhynchus:     { order: 'Charadriiformes', family: 'Charadriidae' },
    gallinago:       { order: 'Charadriiformes', family: 'Scolopacidae' },
    lymnocryptes:    { order: 'Charadriiformes', family: 'Scolopacidae' },
    scolopax:        { order: 'Charadriiformes', family: 'Scolopacidae' },
    limosa:          { order: 'Charadriiformes', family: 'Scolopacidae' },
    limnodromus:     { order: 'Charadriiformes', family: 'Scolopacidae' },
    numenius:        { order: 'Charadriiformes', family: 'Scolopacidae' },
    bartramia:       { order: 'Charadriiformes', family: 'Scolopacidae' },
    tringa:          { order: 'Charadriiformes', family: 'Scolopacidae' },
    xenus:           { order: 'Charadriiformes', family: 'Scolopacidae' },
    actitis:         { order: 'Charadriiformes', family: 'Scolopacidae' },
    arenaria:        { order: 'Charadriiformes', family: 'Scolopacidae' },
    calidris:        { order: 'Charadriiformes', family: 'Scolopacidae' },
    phalaropus:      { order: 'Charadriiformes', family: 'Scolopacidae' },
    glareola:        { order: 'Charadriiformes', family: 'Glareolidae' },
    cursorius:       { order: 'Charadriiformes', family: 'Glareolidae' },
    stercorarius:    { order: 'Charadriiformes', family: 'Stercorariidae' },
    alca:            { order: 'Charadriiformes', family: 'Alcidae' },
    fratercula:      { order: 'Charadriiformes', family: 'Alcidae' },
    alle:            { order: 'Charadriiformes', family: 'Alcidae' },
    uria:            { order: 'Charadriiformes', family: 'Alcidae' },
    chroicocephalus: { order: 'Charadriiformes', family: 'Laridae' },
    hydrocoloeus:    { order: 'Charadriiformes', family: 'Laridae' },
    ichthyaetus:     { order: 'Charadriiformes', family: 'Laridae' },
    leucophaeus:     { order: 'Charadriiformes', family: 'Laridae' },
    larus:           { order: 'Charadriiformes', family: 'Laridae' },
    xema:            { order: 'Charadriiformes', family: 'Laridae' },
    rissa:           { order: 'Charadriiformes', family: 'Laridae' },
    rhodostethia:    { order: 'Charadriiformes', family: 'Laridae' },
    pagophila:       { order: 'Charadriiformes', family: 'Laridae' },
    sterna:          { order: 'Charadriiformes', family: 'Laridae' },
    sternula:        { order: 'Charadriiformes', family: 'Laridae' },
    gelochelidon:    { order: 'Charadriiformes', family: 'Laridae' },
    hydroprogne:     { order: 'Charadriiformes', family: 'Laridae' },
    thalasseus:      { order: 'Charadriiformes', family: 'Laridae' },
    onychoprion:     { order: 'Charadriiformes', family: 'Laridae' },
    chlidonias:      { order: 'Charadriiformes', family: 'Laridae' },

    // Accipitriformes, Falconiformes, Strigiformes
    pandion:    { order: 'Accipitriformes', family: 'Pandionidae' },
    elanus:     { order: 'Accipitriformes', family: 'Accipitridae' },
    pernis:     { order: 'Accipitriformes', family: 'Accipitridae' },
    gypaetus:   { order: 'Accipitriformes', family: 'Accipitridae' },
    neophron:   { order: 'Accipitriformes', family: 'Accipitridae' },
    gyps:       { order: 'Accipitriformes', family: 'Accipitridae' },
    aegypius:   { order: 'Accipitriformes', family: 'Accipitridae' },
    circaetus:  { order: 'Accipitriformes', family: 'Accipitridae' },
    clanga:     { order: 'Accipitriformes', family: 'Accipitridae' },
    aquila:     { order: 'Accipitriformes', family: 'Accipitridae' },
    hieraaetus: { order: 'Accipitriformes', family: 'Accipitridae' },
    haliaeetus: { order: 'Accipitriformes', family: 'Accipitridae' },
    milvus:     { order: 'Accipitriformes', family: 'Accipitridae' },
    circus:     { order: 'Accipitriformes', family: 'Accipitridae' },
    accipiter:  { order: 'Accipitriformes', family: 'Accipitridae' },
    tachyspiza: { order: 'Accipitriformes', family: 'Accipitridae' },
    buteo:      { order: 'Accipitriformes', family: 'Accipitridae' },
    falco:      { order: 'Falconiformes',   family: 'Falconidae' },
    tyto:       { order: 'Strigiformes',    family: 'Tytonidae' },
    otus:       { order: 'Strigiformes',    family: 'Strigidae' },
    athene:     { order: 'Strigiformes',    family: 'Strigidae' },
    strix:      { order: 'Strigiformes',    family: 'Strigidae' },
    aegolius:   { order: 'Strigiformes',    family: 'Strigidae' },
    glaucidium: { order: 'Strigiformes',    family: 'Strigidae' },
    asio:       { order: 'Strigiformes',    family: 'Strigidae' },
    bubo:       { order: 'Strigiformes',    family: 'Strigidae' },

    // Columbiformes, Pterocliformes, Cuculiformes, Caprimulgiformes, Apodiformes
    columba:     { order: 'Columbiformes',    family: 'Columbidae' },
    streptopelia:{ order: 'Columbiformes',    family: 'Columbidae' },
    spilopelia:  { order: 'Columbiformes',    family: 'Columbidae' },
    syrrhaptes:  { order: 'Pterocliformes',   family: 'Pteroclidae' },
    pterocles:   { order: 'Pterocliformes',   family: 'Pteroclidae' },
    cuculus:     { order: 'Cuculiformes',     family: 'Cuculidae' },
    clamator:    { order: 'Cuculiformes',     family: 'Cuculidae' },
    coccyzus:    { order: 'Cuculiformes',     family: 'Cuculidae' },
    caprimulgus: { order: 'Caprimulgiformes', family: 'Caprimulgidae' },
    apus:        { order: 'Apodiformes',      family: 'Apodidae' },
    tachymarptis:{ order: 'Apodiformes',      family: 'Apodidae' },

    // Coraciiformes, Bucerotiformes, Piciformes, Psittaciformes
    upupa:       { order: 'Bucerotiformes', family: 'Upupidae' },
    alcedo:      { order: 'Coraciiformes',  family: 'Alcedinidae' },
    ceryle:      { order: 'Coraciiformes',  family: 'Alcedinidae' },
    merops:      { order: 'Coraciiformes',  family: 'Meropidae' },
    coracias:    { order: 'Coraciiformes',  family: 'Coraciidae' },
    jynx:        { order: 'Piciformes',     family: 'Picidae' },
    picus:       { order: 'Piciformes',     family: 'Picidae' },
    dryocopus:   { order: 'Piciformes',     family: 'Picidae' },
    dendrocopos: { order: 'Piciformes',     family: 'Picidae' },
    dryobates:   { order: 'Piciformes',     family: 'Picidae' },
    dendrocoptes:{ order: 'Piciformes',     family: 'Picidae' },
    picoides:    { order: 'Piciformes',     family: 'Picidae' },
    psittacula:  { order: 'Psittaciformes', family: 'Psittaculidae' },
    myiopsitta:  { order: 'Psittaciformes', family: 'Psittacidae' },
    amazona:     { order: 'Psittaciformes', family: 'Psittacidae' },

    // Passeriformes (tutte le famiglie scientifiche reali)
    alauda: alaudaFamily('Alaudidae'), galerida: alaudaFamily('Alaudidae'), lullula: alaudaFamily('Alaudidae'),
    calandrella: alaudaFamily('Alaudidae'), melanocorypha: alaudaFamily('Alaudidae'), alaudala: alaudaFamily('Alaudidae'),
    ammomanes: alaudaFamily('Alaudidae'), eremophila: alaudaFamily('Alaudidae'), alaemon: alaudaFamily('Alaudidae'),
    chersophilus: alaudaFamily('Alaudidae'),
    riparia: passFam('Hirundinidae'), ptyonoprogne: passFam('Hirundinidae'), hirundo: passFam('Hirundinidae'),
    cecropis: passFam('Hirundinidae'), delichon: passFam('Hirundinidae'),
    anthus: passFam('Motacillidae'), motacilla: passFam('Motacillidae'),
    cinclus: passFam('Cinclidae'),
    troglodytes: passFam('Troglodytidae'),
    prunella: passFam('Prunellidae'),
    turdus: passFam('Turdidae'), zoothera: passFam('Turdidae'), catharus: passFam('Turdidae'), geokichla: passFam('Turdidae'),
    erithacus: passFam('Muscicapidae'), luscinia: passFam('Muscicapidae'), phoenicurus: passFam('Muscicapidae'),
    monticola: passFam('Muscicapidae'), saxicola: passFam('Muscicapidae'), oenanthe: passFam('Muscicapidae'),
    muscicapa: passFam('Muscicapidae'), ficedula: passFam('Muscicapidae'), cercotrichas: passFam('Muscicapidae'),
    tarsiger: passFam('Muscicapidae'), calliope: passFam('Muscicapidae'),
    cettia: passFam('Cettiidae'),
    cisticola: passFam('Cisticolidae'),
    locustella: passFam('Locustellidae'),
    acrocephalus: passFam('Acrocephalidae'), hippolais: passFam('Acrocephalidae'), iduna: passFam('Acrocephalidae'),
    sylvia: passFam('Sylviidae'), curruca: passFam('Sylviidae'),
    phylloscopus: passFam('Phylloscopidae'),
    regulus: passFam('Regulidae'),
    panurus: passFam('Panuridae'),
    aegithalos: passFam('Aegithalidae'),
    periparus: passFam('Paridae'), lophophanes: passFam('Paridae'), poecile: passFam('Paridae'),
    cyanistes: passFam('Paridae'), parus: passFam('Paridae'),
    remiz: passFam('Remizidae'),
    leiothrix: passFam('Leiothrichidae'),
    suthora: passFam('Paradoxornithidae'),
    sitta: passFam('Sittidae'),
    tichodroma: passFam('Tichodromidae'),
    certhia: passFam('Certhiidae'),
    oriolus: passFam('Oriolidae'),
    lanius: passFam('Laniidae'),
    garrulus: passFam('Corvidae'), pica: passFam('Corvidae'), nucifraga: passFam('Corvidae'),
    pyrrhocorax: passFam('Corvidae'), coloeus: passFam('Corvidae'), corvus: passFam('Corvidae'),
    sturnus: passFam('Sturnidae'), pastor: passFam('Sturnidae'), acridotheres: passFam('Sturnidae'),
    passer: passFam('Passeridae'), petronia: passFam('Passeridae'), montifringilla: passFam('Passeridae'),
    euodice: passFam('Estrildidae'), amandava: passFam('Estrildidae'),
    fringilla: passFam('Fringillidae'), chloris: passFam('Fringillidae'), spinus: passFam('Fringillidae'),
    carduelis: passFam('Fringillidae'), linaria: passFam('Fringillidae'), acanthis: passFam('Fringillidae'),
    loxia: passFam('Fringillidae'), serinus: passFam('Fringillidae'), pyrrhula: passFam('Fringillidae'),
    coccothraustes: passFam('Fringillidae'), carpodacus: passFam('Fringillidae'), bucanetes: passFam('Fringillidae'),
    pinicola: passFam('Fringillidae'),
    emberiza: passFam('Emberizidae'),
    plectrophenax: passFam('Calcariidae'), calcarius: passFam('Calcariidae'),
    bombycilla: passFam('Bombycillidae'),
    vireo: passFam('Vireonidae'),
    dolichonyx: passFam('Icteridae')
  };

  function alaudaFamily(f) { return { order: 'Passeriformes', family: f }; }
  function passFam(f) { return { order: 'Passeriformes', family: f }; }

  // Età corona/divergenza scientifica per Famiglia/Sottofamiglia (MYA — Oliveros 2019, Stiller 2024, TimeTree)
  const FAMILY_MYA = {
    'Cigni e Oche (Anserinae)': 22,
    'Volpoche e Casarche (Tadorninae)': 24,
    'Anatre di superficie (Anatini)': 18,
    'Anatre tuffatrici (Aythyini)': 18,
    'Smerghi ed Edredoni (Mergini)': 21,
    'Gobbi (Oxyurini)': 30,
    Anatidae: 34,
    Phasianidae: 35, Odontophoridae: 42,
    Phoenicopteridae: 17, Podicipedidae: 23, Gaviidae: 24,
    Diomedeidae: 32, Procellariidae: 29, Hydrobatidae: 30, Oceanitidae: 38,
    Pelecanidae: 30, Ardeidae: 32, Threskiornithidae: 34, Ciconiidae: 28,
    Sulidae: 26, Phalacrocoracidae: 26,
    Gruidae: 29, Rallidae: 36, Otididae: 25,
    Turnicidae: 48, Burhinidae: 40, Haematopodidae: 28, Recurvirostridae: 27,
    Charadriidae: 32, Scolopacidae: 35, Glareolidae: 31,
    Stercorariidae: 21, Alcidae: 28, Laridae: 25,
    Pandionidae: 38, Accipitridae: 35, Falconidae: 26,
    Tytonidae: 42, Strigidae: 30,
    Columbidae: 28, Pteroclidae: 22, Cuculidae: 38,
    Caprimulgidae: 35, Apodidae: 30,
    Upupidae: 54, Alcedinidae: 26, Meropidae: 24, Coraciidae: 26,
    Picidae: 28, Psittaculidae: 32, Psittacidae: 34,
    // Passeriformes (Oliveros et al. 2019 PNAS)
    Alaudidae: 24, Hirundinidae: 25, Motacillidae: 18, Cinclidae: 21,
    Troglodytidae: 22, Prunellidae: 19, Turdidae: 20, Muscicapidae: 23,
    Cettiidae: 22, Cisticolidae: 23, Locustellidae: 19, Acrocephalidae: 17,
    Sylviidae: 19, Phylloscopidae: 18, Regulidae: 24, Panuridae: 22,
    Aegithalidae: 20, Paridae: 19, Remizidae: 19, Leiothrichidae: 18,
    Paradoxornithidae: 16, Sittidae: 21, Tichodromidae: 21, Certhiidae: 18,
    Oriolidae: 21, Laniidae: 16, Corvidae: 22, Sturnidae: 20,
    Passeridae: 18, Estrildidae: 16, Fringillidae: 19, Emberizidae: 14,
    Calcariidae: 14, Bombycillidae: 22, Vireonidae: 23, Icteridae: 12
  };

  // Stime curate di divergenza dai parenti più stretti (MYA, TimeTree / studi filogenomici)
  const SPECIES_SPLIT_MYA = {
    'passer italiae': { mya: 0.5, note: 'Complesso Passer (Pleistocene)' },
    'passer domesticus': { mya: 0.5, note: 'Speciazione recente con P. italiae' },
    'passer hispaniolensis': { mya: 1.5, note: 'Specie sorelle del genere Passer' },
    'corvus cornix': { mya: 0.5, note: 'Divergenza pleistocenica da C. corone' },
    'corvus corone': { mya: 0.5, note: 'Divergenza pleistocenica da C. cornix' },
    'larus michahellis': { mya: 1.0, note: 'Complesso dei gabbiani reali (Plio-Pleistocene)' },
    'larus cachinnans': { mya: 1.0, note: 'Complesso dei gabbiani reali' },
    'larus argentatus': { mya: 1.5, note: 'Complesso dei gabbiani reali' },
    'sturnus vulgaris': { mya: 1.5, note: 'Specie sorelle Sturnus (Pleistocene)' },
    'sturnus unicolor': { mya: 1.5, note: 'Specie sorelle Sturnus (Pleistocene)' },
    'loxia curvirostra': { mya: 1.0, note: 'Radiazione recente dei crocieri' },
    'loxia pytyopsittacus': { mya: 1.0, note: 'Radiazione recente dei crocieri' },
    'phylloscopus collybita': { mya: 2.0, note: 'Separato da P. ibericus nel Pliocene-Pleistocene' },
    'phylloscopus ibericus': { mya: 2.0, note: 'Separato da P. collybita nel Pliocene-Pleistocene' },
    'luscinia megarhynchos': { mya: 2.2, note: 'Specie sorella di L. luscinia' },
    'luscinia luscinia': { mya: 2.2, note: 'Specie sorella di L. megarhynchos' },
    'carduelis citrinella': { mya: 2.5, note: 'Separato da C. corsicana' },
    'carduelis corsicana': { mya: 2.5, note: 'Separato da C. citrinella' },
    'apus apus': { mya: 3.0, note: 'Specie sorella di A. pallidus' },
    'apus pallidus': { mya: 3.0, note: 'Specie sorella di A. apus' },
    'falco peregrinus': { mya: 3.0, note: 'Complesso Hierofalco/Peregrinus' },
    'falco biarmicus': { mya: 2.5, note: 'Gruppo dei falchi sacri/lanari' },
    'falco tinnunculus': { mya: 6.0, note: 'Separato dai gheppi affini (F. naumanni)' },
    'anas platyrhynchos': { mya: 4.5, note: 'Radiazione del genere Anas (Pliocene)' },
    'anas acuta': { mya: 5.0, note: 'Radiazione del genere Anas' },
    'anas crecca': { mya: 5.5, note: 'Radiazione del genere Anas' },
    'mareca penelope': { mya: 5.0, note: 'Separato da M. americana / M. strepera' },
    'mareca strepera': { mya: 6.5, note: 'Genere Mareca (Miocene sup./Pliocene)' },
    'spatula querquedula': { mya: 6.0, note: 'Genere Spatula' },
    'spatula clypeata': { mya: 6.0, note: 'Genere Spatula' },
    'anser anser': { mya: 3.5, note: 'Radiazione delle oche grigie (Anser)' },
    'cygnus olor': { mya: 7.0, note: 'Separazione basale nel genere Cygnus' },
    'cygnus cygnus': { mya: 3.5, note: 'Specie sorella di C. columbianus' },
    'aythya ferina': { mya: 4.5, note: 'Radiazione del genere Aythya' },
    'aythya fuligula': { mya: 4.5, note: 'Radiazione del genere Aythya' },
    'phoenicurus ochruros': { mya: 5.0, note: 'Separato da P. phoenicurus' },
    'phoenicurus phoenicurus': { mya: 5.0, note: 'Separato da P. ochruros' },
    'poecile palustris': { mya: 4.5, note: 'Specie sorelle Poecile' },
    'poecile montanus': { mya: 4.5, note: 'Specie sorelle Poecile' },
    'picus viridis': { mya: 5.5, note: 'Separato da P. canus' },
    'picus canus': { mya: 5.5, note: 'Separato da P. viridis' },
    'turdus merula': { mya: 5.0, note: 'Radiazione mio-pliocenica di Turdus' },
    'regulus regulus': { mya: 7.0, note: 'Separato da R. ignicapilla' },
    'regulus ignicapilla': { mya: 7.0, note: 'Separato da R. regulus' },
    'certhia familiaris': { mya: 7.5, note: 'Separato da C. brachydactyla' },
    'certhia brachydactyla': { mya: 7.5, note: 'Separato da C. familiaris' },
    'fringilla coelebs': { mya: 7.5, note: 'Separato da F. montifringilla' },
    'ardea cinerea': { mya: 9.0, note: 'Separato da A. purpurea / A. alba' },
    'columba livia': { mya: 7.0, note: 'Separato da C. oenas / C. palumbus' },
    'streptopelia decaocto': { mya: 9.0, note: 'Separato da S. turtur' }
  };

  function getGenusOf(sp) {
    return String(sp?.sci || '').trim().split(/\s+/)[0] || 'Genere';
  }

  function getTaxonInfo(sp) {
    const genusKey = getGenusOf(sp).toLowerCase();
    if (GENUS_TAXONOMY[genusKey]) return GENUS_TAXONOMY[genusKey];
    const ordRaw = String(sp?.order || sp?.ordine || '').trim();
    const order = ORDER_LABELS[ordRaw] ? ordRaw : 'Passeriformes';
    const fam = String(sp?.fam || sp?.family || sp?.famiglia || order).trim();
    return { order, family: fam };
  }

  function getOrderOf(sp) {
    return getTaxonInfo(sp).order;
  }

  function getFamilyOf(sp) {
    return getTaxonInfo(sp).family;
  }

  function getSpeciesDexNum(sp, idx) {
    const raw = sp.num ?? sp.number ?? sp.id ?? sp.dexNum ?? sp.index;
    const n = parseInt(String(raw || '').replace(/\D+/g, ''), 10);
    return Number.isFinite(n) && n > 0 ? n : (idx + 1);
  }

  function filterPoolByScope(scope) {
    const all = getPool();
    if (scope === 'regionale') {
      return all.filter((sp, i) => getSpeciesDexNum(sp, i) <= 264);
    }
    if (scope === 'nazionale') {
      return all.filter((sp, i) => getSpeciesDexNum(sp, i) <= 337);
    }
    return all.slice(0, 584);
  }

  function getClosestEvolutionProfile(sp) {
    const pool = getPool();
    const ordKey = getOrderOf(sp);
    const famKey = getFamilyOf(sp);
    const genus = getGenusOf(sp);
    const sciNorm = normSci(sp.sci);

    const orderMya = ORDER_MYA[ordKey] || 57;
    const famMya = Math.min(orderMya - 2, FAMILY_MYA[famKey] || Math.round(orderMya * 0.5));

    // Parenti congeneri reali nel catalogo italiano
    const sameGenus = pool.filter(p => getGenusOf(p).toLowerCase() === genus.toLowerCase() && normSci(p.sci) !== sciNorm);
    const sameFamily = pool.filter(p => getFamilyOf(p) === famKey && normSci(p.sci) !== sciNorm);

    const curated = SPECIES_SPLIT_MYA[sciNorm];
    let speciesMya;
    let speciesNote;

    if (curated) {
      speciesMya = curated.mya;
      speciesNote = curated.note;
    } else if (sameGenus.length > 0) {
      speciesMya = Math.max(2, Math.min(8, Math.round(famMya * 0.25)));
      speciesNote = `Divergenza stimata tra specie del genere ${genus}`;
    } else if (sameFamily.length > 0) {
      speciesMya = Math.max(5, Math.round(famMya * 0.65));
      speciesNote = `Unica specie del genere ${genus} in Italia (split da generi affini in ${famKey})`;
    } else {
      speciesMya = famMya;
      speciesNote = `Unico rappresentante di ${famKey} in Italia`;
    }

    const relatives = (sameGenus.length ? sameGenus : sameFamily).slice(0, 3);
    return { ordKey, famKey, genus, orderMya, famMya, speciesMya, speciesNote, relatives };
  }

  function getOptimalCladePath(sp, scope = 'nazionale') {
    const pool = filterPoolByScope(scope);
    const ordKey = getOrderOf(sp);
    const famKey = getFamilyOf(sp);
    const ordPool = pool.filter(p => getOrderOf(p) === ordKey);
    const fams = new Set(ordPool.map(getFamilyOf));
    if (fams.size <= 1) return [ordKey];
    return [ordKey, famKey];
  }

  function buildSubtree(pool, seenSet, path) {
    if (path.length === 0) {
      const byOrder = new Map();
      pool.forEach(sp => {
        const o = getOrderOf(sp);
        if (!byOrder.has(o)) byOrder.set(o, []);
        byOrder.get(o).push(sp);
      });

      function prune(node) {
        if (node.order) {
          const list = byOrder.get(node.order) || [];
          if (!list.length) return null;
          const seenList = list.filter(s => seenSet.has(normSci(s.sci)));
          return {
            id: node.order,
            label: ORDER_LABELS[node.order] || node.order,
            mya: 0,
            total: list.length,
            seen: seenList.length,
            rep: seenList[0] || list[0],
            drillKey: node.order,
            speciesList: list
          };
        }
        const kids = (node.children || []).map(prune).filter(Boolean);
        if (!kids.length) return null;
        if (kids.length === 1) return kids[0];
        return {
          id: node.id,
          mya: node.mya,
          children: kids,
          seen: kids.reduce((a, k) => a + k.seen, 0),
          total: kids.reduce((a, k) => a + k.total, 0)
        };
      }
      return { tree: prune(AVIAN_CLADOGRAM), maxMya: 88, level: 'order' };
    }

    let subPool = pool.filter(sp => getOrderOf(sp) === path[0]);
    let groupFn = getFamilyOf;
    let level = 'family';
    let maxMya = ORDER_MYA[path[0]] || 55;

    if (path.length === 1) {
      // Se l'ordine ha una sola famiglia, salta direttamente ai generi (evita un ramo singolo vuoto)
      const fams = new Set(subPool.map(getFamilyOf));
      if (fams.size === 1) {
        groupFn = getGenusOf;
        level = 'genus';
        maxMya = FAMILY_MYA[Array.from(fams)[0]] || 28;
      }
    } else if (path.length === 2) {
      const fams = new Set(subPool.map(getFamilyOf));
      if (fams.size === 1) {
        // path[1] è un genere (perché la famiglia singola è stata saltata)
        subPool = subPool.filter(sp => getGenusOf(sp) === path[1]);
        groupFn = (sp) => sp.it || sp.sci;
        level = 'species';
        maxMya = 12;
      } else {
        subPool = subPool.filter(sp => getFamilyOf(sp) === path[1]);
        groupFn = getGenusOf;
        level = 'genus';
        maxMya = FAMILY_MYA[path[1]] || 25;
      }
    } else if (path.length >= 3) {
      subPool = subPool.filter(sp => getFamilyOf(sp) === path[1] && getGenusOf(sp) === path[2]);
      groupFn = (sp) => sp.it || sp.sci;
      level = 'species';
      maxMya = 12;
    }

    const groups = new Map();
    subPool.forEach(sp => {
      const k = groupFn(sp);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(sp);
    });

    // Se al livello generi tutte le specie sono 1 per genere o c'è un solo genere, mostra direttamente le specie
    if (level === 'genus' && groups.size === 1 && subPool.length > 1) {
      groups.clear();
      subPool.forEach(sp => {
        const k = sp.it || sp.sci;
        groups.set(k, [sp]);
      });
      level = 'species';
      maxMya = 12;
    }

    const leaves = Array.from(groups.entries()).map(([k, list]) => {
      const seenList = list.filter(s => seenSet.has(normSci(s.sci)));
      const isSingleSpeciesGenus = level === 'genus' && list.length === 1;
      const displayLabel = isSingleSpeciesGenus ? `${k} (${list[0].it})` : k;
      return {
        id: k,
        label: displayLabel,
        mya: 0,
        total: list.length,
        seen: seenList.length,
        rep: seenList[0] || list[0],
        drillKey: (level === 'species' || isSingleSpeciesGenus) ? null : k,
        species: (level === 'species' || isSingleSpeciesGenus) ? list[0] : null,
        speciesList: list
      };
    });

    function clusterLeaves(arr, depthMya) {
      if (arr.length <= 1) return arr[0] || null;
      if (arr.length === 2) {
        return {
          id: arr[0].id + '_' + arr[1].id,
          mya: Math.max(1, Math.round(depthMya)),
          children: arr,
          seen: arr[0].seen + arr[1].seen,
          total: arr[0].total + arr[1].total
        };
      }
      const mid = Math.ceil(arr.length / 2);
      const left = clusterLeaves(arr.slice(0, mid), depthMya * 0.72);
      const right = clusterLeaves(arr.slice(mid), depthMya * 0.72);
      return {
        id: 'node_' + arr.length,
        mya: Math.max(2, Math.round(depthMya)),
        children: [left, right].filter(Boolean),
        seen: (left?.seen || 0) + (right?.seen || 0),
        total: (left?.total || 0) + (right?.total || 0)
      };
    }

    return { tree: clusterLeaves(leaves, maxMya * 0.85), maxMya, level };
  }

  /* === MODALE FULLSCREEN ORIZZONTALE === */
  const fsModal = document.getElementById('wbPhyloFsModal');
  const fsInner = document.getElementById('wbPhyloFsInner');
  const fsClose = document.getElementById('wbPhyloFsCloseBtn');
  const fsRotate = document.getElementById('wbPhyloFsRotateBtn');

  if (fsClose && fsModal) {
    fsClose.onclick = () => {
      fsModal.classList.remove('open', 'is-landscape');
    };
  }
  if (fsRotate && fsModal) {
    fsRotate.onclick = () => fsModal.classList.toggle('is-landscape');
  }

  function openPhyloFullscreen(opts) {
    if (!fsModal || !fsInner) return;
    fsModal.classList.add('open');
    renderPhyloWidget(fsInner, { ...opts, isFullscreen: true });
  }

  /* === RENDERER CLADOGRAMMA RADIALE (CON <image> SVG NATIVI PER iOS SAFARI) === */
  function renderPhyloWidget(container, opts = {}) {
    const scope = opts.scope || 'nazionale';
    const path = opts.path || [];
    const highlightSp = opts.highlightSp || null;
    const showScopeSwitcher = Boolean(opts.showScopeSwitcher);
    const isFullscreen = Boolean(opts.isFullscreen);

    const pool = filterPoolByScope(scope);
    const seenSet = getSeenSet();
    const { tree, maxMya, level } = buildSubtree(pool, seenSet, path);

    container.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'wb-phylo-head';
    head.innerHTML = `<span style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.7;">Albero Evolutivo</span>`;

    const actions = document.createElement('div');
    actions.className = 'wb-phylo-actions';

    if (showScopeSwitcher) {
      const sw = document.createElement('div');
      sw.className = 'wb-phylo-scopes';
      [
        { id: 'nazionale', label: 'Nazionale' },
        { id: 'regionale', label: 'Regionale' },
        { id: 'misteriosi', label: 'Misteriosi' }
      ].forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wb-phylo-scope-btn' + (scope === s.id ? ' active' : '');
        b.textContent = s.label;
        b.onclick = () => renderPhyloWidget(container, { ...opts, scope: s.id, path: [] });
        sw.appendChild(b);
      });
      actions.appendChild(sw);
    }

    if (!isFullscreen) {
      const fsBtn = document.createElement('button');
      fsBtn.type = 'button';
      fsBtn.className = 'wb-phylo-fs-btn';
      fsBtn.textContent = '⤢ Schermo intero';
      fsBtn.onclick = () => openPhyloFullscreen({ ...opts, scope, path });
      actions.appendChild(fsBtn);
    }

    head.appendChild(actions);
    container.appendChild(head);

    const crumb = document.createElement('div');
    crumb.className = 'wb-phylo-crumb';
    const crumbItems = [{ label: 'Tutti gli uccelli', nextPath: [] }];
    path.forEach((seg, idx) => {
      crumbItems.push({
        label: idx === 0 ? (ORDER_LABELS[seg] || seg) : seg,
        nextPath: path.slice(0, idx + 1)
      });
    });
    crumbItems.forEach((c, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.textContent = '/';
        sep.style.opacity = '0.4';
        crumb.appendChild(sep);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = c.label;
      if (idx === crumbItems.length - 1) btn.className = 'current';
      btn.onclick = () => renderPhyloWidget(container, { ...opts, path: c.nextPath });
      crumb.appendChild(btn);
    });
    container.appendChild(crumb);

    if (!tree) {
      const empty = document.createElement('div');
      empty.style.cssText = 'font-size:12px;opacity:.65;padding:12px 0;';
      empty.textContent = 'Nessuna specie disponibile in questa categoria.';
      container.appendChild(empty);
      return;
    }

    const leaves = [];
    (function collect(n) {
      if (!n.children || !n.children.length) leaves.push(n);
      else n.children.forEach(collect);
    })(tree);

    const nLeaves = leaves.length;
    leaves.forEach((lf, i) => {
      lf._angle = nLeaves === 1 ? 90 : (180 - (i / (nLeaves - 1)) * 180);
    });

    const hlSci = highlightSp ? normSci(highlightSp.sci) : '';
    (function computeInternal(n) {
      if (!n.children || !n.children.length) {
        n._isHl = Boolean(hlSci && (n.speciesList || []).some(s => normSci(s.sci) === hlSci));
        return;
      }
      n.children.forEach(computeInternal);
      const angles = n.children.map(c => c._angle);
      n._minA = Math.min(...angles);
      n._maxA = Math.max(...angles);
      n._angle = (n._minA + n._maxA) / 2;
      n._isHl = n.children.some(c => c._isHl);
    })(tree);

    const cx = 340, cy = 355;
    const rOuter = 212, rInner = 34;
    const rForMya = (m) => rOuter - ((Math.min(maxMya, m) / maxMya) * (rOuter - rInner));
    const pt = (r, deg) => {
      const rad = (deg * Math.PI) / 180;
      return [cx + Math.cos(rad) * r, cy - Math.sin(rad) * r];
    };

    let svg = `<svg viewBox="0 0 680 392" width="100%">`;

    const ticks = maxMya >= 60 ? [0, 20, 40, 60, 80] : (maxMya >= 25 ? [0, 10, 20, 30, 40] : [0, 4, 8, 12]);
    ticks.filter(t => t <= maxMya).forEach(m => {
      const r = rForMya(m);
      svg += `<path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="currentColor" stroke-opacity="0.11" stroke-width="1"/>`;
      svg += `<text x="${cx - r}" y="${cy + 14}" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.5" font-family="monospace">${m}</text>`;
      if (m > 0) svg += `<text x="${cx + r}" y="${cy + 14}" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.5" font-family="monospace">${m}</text>`;
    });
    svg += `<text x="${cx}" y="${cy + 30}" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.55" font-family="monospace" letter-spacing="1.2">MILIONI DI ANNI FA (STIME TIMETREE / STILLER 2024)</text>`;

    (function drawBranches(n, parentMya) {
      const rNode = rForMya(n.mya);
      const rParent = rForMya(parentMya);
      const [x1, y1] = pt(rParent, n._angle);
      const [x2, y2] = pt(rNode, n._angle);

      const strokeCol = n._isHl ? '#dc2626' : 'currentColor';
      const strokeOp = n._isHl ? 0.95 : (n.seen > 0 ? 0.78 : 0.18);
      const strokeW = n._isHl ? 2.4 : (n.seen > 0 ? 1.6 : 1);

      svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${strokeCol}" stroke-opacity="${strokeOp}" stroke-width="${strokeW}" stroke-linecap="round"/>`;

      if (n.children && n.children.length) {
        const [ax1, ay1] = pt(rNode, n._maxA);
        const [ax2, ay2] = pt(rNode, n._minA);
        const largeArc = (n._maxA - n._minA) > 180 ? 1 : 0;
        svg += `<path d="M ${ax1.toFixed(1)} ${ay1.toFixed(1)} A ${rNode.toFixed(1)} ${rNode.toFixed(1)} 0 ${largeArc} 1 ${ax2.toFixed(1)} ${ay2.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-opacity="${strokeOp}" stroke-width="${strokeW}"/>`;
        n.children.forEach(ch => drawBranches(ch, n.mya));
      }
    })(tree, maxMya);

    leaves.forEach((lf, idx) => {
      const [ex, ey] = pt(rOuter, lf._angle);
      const [sx, sy] = pt(rOuter + 14, lf._angle);
      const [tx, ty] = pt(rOuter + 28, lf._angle);
      const isLeft = lf._angle > 90;
      const rot = isLeft ? (180 - lf._angle) : -lf._angle;
      const anchor = isLeft ? 'end' : 'start';
      const countTxt = level === 'species' ? '' : `${lf.seen}/${lf.total} `;
      const labelTxt = `${countTxt}${lf.label}`;
      const col = lf._isHl ? '#dc2626' : 'currentColor';
      const op = lf._isHl ? 1 : (lf.seen > 0 ? 0.92 : 0.42);

      svg += `<g class="wb-phylo-node-hit" data-leaf-idx="${idx}">`;
      svg += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${lf._isHl ? 3.5 : 2.5}" fill="${lf._isHl ? '#dc2626' : (lf.seen > 0 ? '#16a34a' : 'currentColor')}" fill-opacity="${lf.seen > 0 || lf._isHl ? 1 : 0.3}"/>`;
      if (lf.rep) {
        svg += `<image class="wb-phylo-svg-img" data-sticker-leaf="${idx}" x="${(sx - 11).toFixed(1)}" y="${(sy - 11).toFixed(1)}" width="22" height="22" preserveAspectRatio="xMidYMid meet" opacity="${lf.seen > 0 || lf._isHl ? 1 : 0.45}"/>`;
      }
      svg += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" font-size="8.5" font-weight="${lf._isHl || lf.seen > 0 ? 700 : 400}" fill="${col}" opacity="${op}" font-family="system-ui,sans-serif">${labelTxt}</text>`;
      svg += `</g>`;
    });

    svg += `</svg>`;

    const wrap = document.createElement('div');
    wrap.className = 'wb-phylo-svg-wrap';
    wrap.innerHTML = svg;
    container.appendChild(wrap);

    if (typeof buildStickerImgHTML === 'function') {
      wrap.querySelectorAll('image.wb-phylo-svg-img').forEach(svgImg => {
        const lf = leaves[Number(svgImg.dataset.stickerLeaf)];
        if (!lf || !lf.rep) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = buildStickerImgHTML(lf.rep, '', '');
        const probe = tmp.querySelector('img');
        if (!probe) return;
        const applySrc = () => {
          const finalSrc = probe.currentSrc || probe.src;
          if (finalSrc) svgImg.setAttribute('href', finalSrc);
        };
        if (probe.complete && probe.naturalWidth > 0) applySrc();
        else probe.addEventListener('load', applySrc);
        if (probe.getAttribute('src')) svgImg.setAttribute('href', probe.getAttribute('src'));
      });
    }

    wrap.querySelectorAll('.wb-phylo-node-hit').forEach(g => {
      g.onclick = () => {
        if (typeof playDexSfx === 'function') { try { playDexSfx('tick'); } catch (_) {} }
        const lf = leaves[Number(g.dataset.leafIdx)];
        if (!lf) return;
        if (lf.drillKey) {
          renderPhyloWidget(container, { ...opts, path: [...path, lf.drillKey] });
        } else if (lf.species && lf.species.code && typeof window.openStickerSheet === 'function') {
          if (isFullscreen && fsModal) fsModal.classList.remove('open', 'is-landscape');
          window.openStickerSheet(lf.species.code, 'dex');
        }
      };
    });

    const foot = document.createElement('div');
    foot.className = 'wb-phylo-foot';
    foot.textContent = highlightSp
      ? `Percorso in rosso: ${highlightSp.it} (${ORDER_LABELS[getOrderOf(highlightSp)] || getOrderOf(highlightSp)} › ${getFamilyOf(highlightSp)}).`
      : `Tocca uno sticker o un ramo per aprire il sottoalbero (${pool.length} specie).`;
    container.appendChild(foot);
  }

  /* === SINGOLO RAMO CON ANTICHITA' SPECIFICA (ORDINE + FAMIGLIA + PARENTI PIU' STRETTI) === */
  function renderSingleBranchCard(host, sp) {
    const prof = getClosestEvolutionProfile(sp);
    const ordLabel = ORDER_LABELS[prof.ordKey] || prof.ordKey;
    const xPos = (m) => 20 + ((88 - Math.max(0, Math.min(88, m))) / 88) * 280;
    const xKpg = xPos(66);
    const xOrd = xPos(prof.orderMya);
    const xFam = Math.max(xOrd + 6, xPos(prof.famMya));
    const xSp  = Math.max(xFam + 6, Math.min(290, xPos(prof.speciesMya)));

    const fmtMya = (v) => v < 1 ? `~${v.toFixed(1)}` : `~${Math.round(v)}`;
    const relNames = prof.relatives.map(r => `${r.it} (${r.sci})`).join(', ');

    host.innerHTML = `
      <div class="wb-phylo-head" style="margin-bottom:6px;">
        <span style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.7;">
          Separazione più recente · ${fmtMya(prof.speciesMya)} MYA
        </span>
        <button type="button" class="wb-phylo-fs-btn" id="wbSheetOpenTreeBtn">⤢ Apri albero</button>
      </div>
      <svg viewBox="0 0 320 72" width="100%" style="display:block;">
        <line x1="20" y1="42" x2="300" y2="42" stroke="currentColor" stroke-opacity="0.2" stroke-width="2"/>
        <line x1="${xKpg.toFixed(1)}" y1="14" x2="${xKpg.toFixed(1)}" y2="54" stroke="#dc2626" stroke-dasharray="3 3" stroke-width="1.1" opacity="0.65"/>
        <text x="${xKpg.toFixed(1)}" y="11" text-anchor="middle" font-size="7.5" fill="#dc2626" font-family="monospace">66M (K-Pg)</text>

        <!-- Ramo ordine -> famiglia -> specie -->
        <path d="M 20 42 L ${xOrd.toFixed(1)} 42 L ${xOrd.toFixed(1)} 30 L ${xFam.toFixed(1)} 30 L ${xFam.toFixed(1)} 20 L 300 20" fill="none" stroke="#dc2626" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${xOrd.toFixed(1)}" cy="42" r="3.5" fill="currentColor"/>
        <circle cx="${xFam.toFixed(1)}" cy="30" r="3.5" fill="#f59e0b"/>
        <circle cx="${xSp.toFixed(1)}" cy="20" r="4" fill="#dc2626"/>
        <circle cx="300" cy="20" r="3.5" fill="#16a34a"/>

        <text x="20" y="64" font-size="8" fill="currentColor" opacity="0.55" font-family="monospace">88 MYA</text>
        <text x="${xPos(44).toFixed(1)}" y="64" text-anchor="middle" font-size="8" fill="currentColor" opacity="0.55" font-family="monospace">44 MYA</text>
        <text x="300" y="64" text-anchor="end" font-size="8" fill="currentColor" opacity="0.55" font-family="monospace">Oggi</text>
      </svg>
      <div class="wb-phylo-foot" style="display:flex;flex-direction:column;gap:3px;">
        <div><strong>Specie/Genere (${fmtMya(prof.speciesMya)} MYA):</strong> ${prof.speciesNote}.</div>
        <div><strong>Famiglia/Gruppo (${fmtMya(prof.famMya)} MYA):</strong> ${prof.famKey} · <strong>Ordine (${fmtMya(prof.orderMya)} MYA):</strong> ${ordLabel}.</div>
        ${relNames ? `<div><strong>Parenti più stretti in Italia:</strong> ${relNames}.</div>` : ''}
      </div>
    `;

    const btn = host.querySelector('#wbSheetOpenTreeBtn');
    if (btn) {
      const targetScope = sp.dexId && sp.dexId > 337 ? 'misteriosi' : 'nazionale';
      const targetPath = getOptimalCladePath(sp, targetScope);
      btn.onclick = () => openPhyloFullscreen({
        scope: targetScope,
        path: targetPath,
        highlightSp: sp,
        showScopeSwitcher: false
      });
    }
  }

  /* === POSIZIONA L'ALBERO IN CIMA AL BIRDDEX === */
  function refreshBirdDexTree() {
    const mainEl = document.querySelector('main');
    if (!mainEl) return;
    let host = document.getElementById('wbDexEvoNationalCard');
    if (!host) {
      host = document.createElement('div');
      host.id = 'wbDexEvoNationalCard';
      host.className = 'wb-phylo-box';
      host.style.maxWidth = '720px';
    } else {
      host.className = 'wb-phylo-box';
    }
    if (mainEl.firstChild !== host) {
      mainEl.insertBefore(host, mainEl.firstChild);
    }
    const activeTab = document.querySelector('.wb-nav-tab.is-active');
    const isDex = activeTab && activeTab.dataset.tab === 'birddex';
    host.style.display = isDex ? 'block' : 'none';
    if (isDex) {
      renderPhyloWidget(host, { scope: 'nazionale', path: [], showScopeSwitcher: true });
    }
  }

  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('.wb-nav-tab')) {
      setTimeout(refreshBirdDexTree, 100);
    }
  });

  window.addEventListener('wb:lifelist-updated', () => {
    setTimeout(refreshBirdDexTree, 60);
  });

  /* === AGGANCIO PULITO ALLA SQUADRA === */
  const squadSciEl = document.getElementById('wbSqmSci');
  let lastSquadSci = '';
  function syncSquadPhylo() {
    const squadModal = document.getElementById('wbSquadModal');
    if (!squadModal || !squadModal.classList.contains('open')) { lastSquadSci = ''; return; }
    const sciTxt = (squadSciEl?.textContent || '').trim();
    if (!sciTxt || sciTxt === '---' || sciTxt === lastSquadSci) return;
    lastSquadSci = sciTxt;
    const itTxt = (document.getElementById('wbSqmName')?.textContent || '').trim();
    const host = document.getElementById('wbSqmEvoSvg');
    if (!host) return;
    const sp = getPool().find(s => normSci(s.sci) === normSci(sciTxt)) || { sci: sciTxt, it: itTxt };
    renderPhyloWidget(host, {
      scope: 'nazionale',
      path: getOptimalCladePath(sp, 'nazionale'),
      highlightSp: sp,
      showScopeSwitcher: false
    });
  }
  if (squadSciEl) {
    new MutationObserver(syncSquadPhylo).observe(squadSciEl, { childList: true, characterData: true, subtree: true });
  }
  const squadModalEl = document.getElementById('wbSquadModal');
  if (squadModalEl) {
    new MutationObserver(syncSquadPhylo).observe(squadModalEl, { attributes: true, attributeFilter: ['class'] });
  }

  /* === AGGANCIO DIRETTO ALLE SCHEDE FULLSCREEN DEL BIRDDEX === */
  function injectBranchIntoDexSheet(sp) {
    const dexSheet = document.getElementById('stickerSheetBackdrop');
    if (!dexSheet || !sp) return;
    const scrollBody = document.getElementById('sheetInnerWrap') || document.getElementById('dexFsMainCol') || dexSheet.firstElementChild;
    if (!scrollBody) return;
    let host = document.getElementById('wbDexSheetPhyloHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'wbDexSheetPhyloHost';
      host.className = 'wb-phylo-box';
      scrollBody.appendChild(host);
    }
    const isDexFs = dexSheet.classList.contains('dex-fullscreen');
    host.style.display = isDexFs ? 'block' : 'none';
    if (isDexFs) {
      renderSingleBranchCard(host, sp);
    }
  }

  window.addEventListener('wb:sheet-populated', (e) => {
    const sp = e?.detail?.species;
    if (sp) injectBranchIntoDexSheet(sp);
  });

  window.WB_PHYLO = { getOrderOf, getFamilyOf, getClosestEvolutionProfile };
})();
