// RISE reference taxonomy. Slugs are stable identifiers other code depends on - do not rename.
// Display names are Romanian; `nameEn` is kept for future localization.

export interface TopCategorySeed {
  slug: string;
  name: string;
  nameEn: string;
  icon: string;
  sortOrder: number;
  subcategories: { slug: string; name: string; nameEn: string }[];
}

export interface GenreSeed {
  slug: string;
  name: string;
  nameEn: string;
}

export interface SkillSeed {
  slug: string;
  name: string;
  category: string; // top-level category slug
}

export const CATEGORIES: TopCategorySeed[] = [
  {
    slug: "music-performance",
    name: "Muzică și interpretare",
    nameEn: "Music and Performance",
    icon: "mic-vocal",
    sortOrder: 1,
    subcategories: [
      { slug: "singers", name: "Cântăreți", nameEn: "Singers" },
      { slug: "bands", name: "Trupe", nameEn: "Bands" },
      { slug: "djs", name: "DJ", nameEn: "DJs" },
      { slug: "guitarists", name: "Chitariști", nameEn: "Guitarists" },
      { slug: "pianists", name: "Pianiști", nameEn: "Pianists" },
      { slug: "instrumentalists", name: "Instrumentiști", nameEn: "Instrumentalists" },
      { slug: "classical-musicians", name: "Muzicieni clasici", nameEn: "Classical Musicians" },
      { slug: "live-performers", name: "Interpreți live", nameEn: "Live Performers" },
    ],
  },
  {
    slug: "music-production",
    name: "Producție muzicală",
    nameEn: "Music Production",
    icon: "sliders-horizontal",
    sortOrder: 2,
    subcategories: [
      { slug: "music-producers", name: "Producători muzicali", nameEn: "Music Producers" },
      { slug: "songwriters", name: "Autori de piese", nameEn: "Songwriters" },
      { slug: "composers", name: "Compozitori", nameEn: "Composers" },
      { slug: "mixing-engineers", name: "Ingineri de mixaj", nameEn: "Mixing Engineers" },
      { slug: "mastering-engineers", name: "Ingineri de masterizare", nameEn: "Mastering Engineers" },
      { slug: "sound-designers", name: "Designeri de sunet", nameEn: "Sound Designers" },
    ],
  },
  {
    slug: "photography",
    name: "Fotografie",
    nameEn: "Photography",
    icon: "camera",
    sortOrder: 3,
    subcategories: [
      { slug: "event-photography", name: "Fotografie de eveniment", nameEn: "Event Photography" },
      { slug: "wedding-photography", name: "Fotografie de nuntă", nameEn: "Wedding Photography" },
      { slug: "concert-photography", name: "Fotografie de concert", nameEn: "Concert Photography" },
      { slug: "portrait-photography", name: "Fotografie de portret", nameEn: "Portrait Photography" },
      { slug: "fashion-photography", name: "Fotografie de modă", nameEn: "Fashion Photography" },
      { slug: "commercial-photography", name: "Fotografie comercială", nameEn: "Commercial Photography" },
      { slug: "editorial-photography", name: "Fotografie editorială", nameEn: "Editorial Photography" },
    ],
  },
  {
    slug: "film-video",
    name: "Film și video",
    nameEn: "Film and Video",
    icon: "clapperboard",
    sortOrder: 4,
    subcategories: [
      { slug: "videographers", name: "Videografi", nameEn: "Videographers" },
      { slug: "film-producers", name: "Producători de film", nameEn: "Film Producers" },
      { slug: "directors", name: "Regizori", nameEn: "Directors" },
      { slug: "cinematographers", name: "Directori de imagine", nameEn: "Cinematographers" },
      { slug: "video-editors", name: "Editori video", nameEn: "Video Editors" },
      { slug: "documentary-creators", name: "Creatori de documentare", nameEn: "Documentary Creators" },
    ],
  },
  {
    slug: "visual-arts",
    name: "Arte vizuale",
    nameEn: "Visual Arts",
    icon: "palette",
    sortOrder: 5,
    subcategories: [
      { slug: "painters", name: "Pictori", nameEn: "Painters" },
      { slug: "illustrators", name: "Ilustratori", nameEn: "Illustrators" },
      { slug: "sculptors", name: "Sculptori", nameEn: "Sculptors" },
      { slug: "caricature-artists", name: "Caricaturiști", nameEn: "Caricature Artists" },
      { slug: "digital-artists", name: "Artiști digitali", nameEn: "Digital Artists" },
      { slug: "live-painters", name: "Pictori live", nameEn: "Live Painters" },
    ],
  },
  {
    slug: "dance",
    name: "Dans",
    nameEn: "Dance",
    icon: "footprints",
    sortOrder: 6,
    subcategories: [
      { slug: "dancers", name: "Dansatori", nameEn: "Dancers" },
      { slug: "choreographers", name: "Coregrafi", nameEn: "Choreographers" },
      { slug: "contemporary-performers", name: "Interpreți de dans contemporan", nameEn: "Contemporary Performers" },
      { slug: "traditional-dancers", name: "Dansatori tradiționali", nameEn: "Traditional Dancers" },
    ],
  },
  {
    slug: "theater-acting",
    name: "Teatru și actorie",
    nameEn: "Theater and Acting",
    icon: "drama",
    sortOrder: 7,
    subcategories: [
      { slug: "actors", name: "Actori", nameEn: "Actors" },
      { slug: "voice-actors", name: "Actori de voce", nameEn: "Voice Actors" },
      { slug: "improv-performers", name: "Actori de improvizație", nameEn: "Improv Performers" },
      { slug: "theater-artists", name: "Artiști de teatru", nameEn: "Theater Artists" },
    ],
  },
  {
    slug: "street-circus",
    name: "Divertisment stradal și circ",
    nameEn: "Street Entertainment and Circus",
    icon: "sparkles",
    sortOrder: 8,
    subcategories: [
      { slug: "magicians", name: "Magicieni", nameEn: "Magicians" },
      { slug: "jugglers", name: "Jongleri", nameEn: "Jugglers" },
      { slug: "acrobats", name: "Acrobați", nameEn: "Acrobats" },
      { slug: "street-performers", name: "Artiști stradali", nameEn: "Street Performers" },
    ],
  },
  {
    slug: "comedy-hosting",
    name: "Comedie și prezentare",
    nameEn: "Comedy and Hosting",
    icon: "laugh",
    sortOrder: 9,
    subcategories: [
      { slug: "stand-up-comedians", name: "Comedianți stand-up", nameEn: "Stand-up Comedians" },
      { slug: "event-hosts", name: "Gazde de evenimente", nameEn: "Event Hosts" },
      { slug: "presenters", name: "Prezentatori", nameEn: "Presenters" },
      { slug: "mcs", name: "MC", nameEn: "MCs" },
    ],
  },
  {
    slug: "gaming-digital",
    name: "Gaming și creație digitală",
    nameEn: "Gaming and Digital Creation",
    icon: "gamepad-2",
    sortOrder: 10,
    subcategories: [
      { slug: "game-artists", name: "Artiști de jocuri", nameEn: "Game Artists" },
      { slug: "concept-artists", name: "Artiști concept", nameEn: "Concept Artists" },
      { slug: "3d-artists", name: "Artiști 3D", nameEn: "3D Artists" },
      { slug: "animators", name: "Animatori", nameEn: "Animators" },
      { slug: "game-composers", name: "Compozitori pentru jocuri", nameEn: "Game Composers" },
      { slug: "motion-designers", name: "Motion designeri", nameEn: "Motion Designers" },
    ],
  },
  {
    slug: "event-production",
    name: "Producție de evenimente",
    nameEn: "Event Production",
    icon: "lightbulb",
    sortOrder: 11,
    subcategories: [
      { slug: "stage-designers", name: "Designeri de scenă", nameEn: "Stage Designers" },
      { slug: "lighting-designers", name: "Designeri de lumini", nameEn: "Lighting Designers" },
      { slug: "sound-engineers", name: "Ingineri de sunet", nameEn: "Sound Engineers" },
      { slug: "scenographers", name: "Scenografi", nameEn: "Scenographers" },
    ],
  },
  {
    slug: "content-creation",
    name: "Creare de conținut",
    nameEn: "Content Creation",
    icon: "smartphone",
    sortOrder: 12,
    subcategories: [
      { slug: "ugc-creators", name: "Creatori UGC", nameEn: "UGC Creators" },
      { slug: "short-video-creators", name: "Creatori de clipuri scurte", nameEn: "Short-video Creators" },
      { slug: "storytellers", name: "Povestitori", nameEn: "Storytellers" },
    ],
  },
];

export const GENRES: GenreSeed[] = [
  { slug: "genre-pop", name: "Pop", nameEn: "Pop" },
  { slug: "genre-rock", name: "Rock", nameEn: "Rock" },
  { slug: "genre-jazz", name: "Jazz", nameEn: "Jazz" },
  { slug: "genre-soul", name: "Soul", nameEn: "Soul" },
  { slug: "genre-blues", name: "Blues", nameEn: "Blues" },
  { slug: "genre-electronic", name: "Electronică", nameEn: "Electronic" },
  { slug: "genre-classical", name: "Clasică", nameEn: "Classical" },
  { slug: "genre-folk", name: "Folk", nameEn: "Folk" },
  { slug: "genre-hip-hop", name: "Hip-hop", nameEn: "Hip-hop" },
  { slug: "genre-alternative", name: "Alternativ", nameEn: "Alternative" },
  { slug: "genre-indie", name: "Indie", nameEn: "Indie" },
  { slug: "genre-acoustic", name: "Acustic", nameEn: "Acoustic" },
];

export const SKILLS: SkillSeed[] = [
  // Muzică și interpretare
  { slug: "voce", name: "Voce", category: "music-performance" },
  { slug: "chitara-acustica", name: "Chitară acustică", category: "music-performance" },
  { slug: "chitara-electrica", name: "Chitară electrică", category: "music-performance" },
  { slug: "chitara-bas", name: "Chitară bas", category: "music-performance" },
  { slug: "tobe", name: "Tobe", category: "music-performance" },
  { slug: "pian", name: "Pian", category: "music-performance" },
  { slug: "vioara", name: "Vioară", category: "music-performance" },
  { slug: "violoncel", name: "Violoncel", category: "music-performance" },
  { slug: "saxofon", name: "Saxofon", category: "music-performance" },
  { slug: "acordeon", name: "Acordeon", category: "music-performance" },
  { slug: "mixaj-dj", name: "Mixaj DJ", category: "music-performance" },
  { slug: "repertoriu-evenimente", name: "Repertoriu pentru evenimente", category: "music-performance" },
  { slug: "improvizatie-jazz", name: "Improvizație jazz", category: "music-performance" },
  { slug: "muzica-de-camera", name: "Muzică de cameră", category: "music-performance" },
  { slug: "armonii-vocale", name: "Armonii vocale", category: "music-performance" },
  // Producție muzicală
  { slug: "productie-ableton", name: "Producție Ableton", category: "music-production" },
  { slug: "productie-fl-studio", name: "Producție FL Studio", category: "music-production" },
  { slug: "mixaj-masterizare", name: "Mixaj și masterizare", category: "music-production" },
  { slug: "masterizare", name: "Masterizare", category: "music-production" },
  { slug: "compozitie", name: "Compoziție", category: "music-production" },
  { slug: "scriere-versuri", name: "Scriere de versuri", category: "music-production" },
  { slug: "aranjament-muzical", name: "Aranjament muzical", category: "music-production" },
  { slug: "sound-design", name: "Sound design", category: "music-production" },
  { slug: "inregistrare-studio", name: "Înregistrare în studio", category: "music-production" },
  // Fotografie
  { slug: "fotografie-nunta", name: "Fotografie de nuntă", category: "photography" },
  { slug: "fotografie-eveniment", name: "Fotografie de eveniment", category: "photography" },
  { slug: "fotografie-concert", name: "Fotografie de concert", category: "photography" },
  { slug: "fotografie-portret", name: "Fotografie de portret", category: "photography" },
  { slug: "fotografie-produs", name: "Fotografie de produs", category: "photography" },
  { slug: "editare-lightroom", name: "Editare foto Lightroom", category: "photography" },
  { slug: "retus-photoshop", name: "Retuș Photoshop", category: "photography" },
  { slug: "iluminare-studio", name: "Iluminare de studio", category: "photography" },
  // Film și video
  { slug: "filmare-drona", name: "Filmare cu drona", category: "film-video" },
  { slug: "montaj-premiere", name: "Montaj video Premiere", category: "film-video" },
  { slug: "montaj-davinci", name: "Montaj DaVinci Resolve", category: "film-video" },
  { slug: "color-grading", name: "Color grading", category: "film-video" },
  { slug: "regie", name: "Regie", category: "film-video" },
  { slug: "imagine-film", name: "Imagine de film", category: "film-video" },
  { slug: "filmare-eveniment", name: "Filmare de eveniment", category: "film-video" },
  { slug: "scriere-scenariu", name: "Scriere de scenariu", category: "film-video" },
  // Arte vizuale
  { slug: "pictura-ulei", name: "Pictură în ulei", category: "visual-arts" },
  { slug: "acuarela", name: "Acuarelă", category: "visual-arts" },
  { slug: "ilustratie-digitala", name: "Ilustrație digitală", category: "visual-arts" },
  { slug: "caricaturi-live", name: "Caricaturi live", category: "visual-arts" },
  { slug: "pictura-live", name: "Pictură live la evenimente", category: "visual-arts" },
  { slug: "sculptura", name: "Sculptură", category: "visual-arts" },
  { slug: "pictura-murala", name: "Pictură murală", category: "visual-arts" },
  { slug: "procreate", name: "Ilustrație în Procreate", category: "visual-arts" },
  // Dans
  { slug: "dans-contemporan", name: "Dans contemporan", category: "dance" },
  { slug: "dans-popular", name: "Dans popular", category: "dance" },
  { slug: "coregrafie", name: "Coregrafie", category: "dance" },
  { slug: "dans-urban", name: "Dans urban", category: "dance" },
  // Teatru și actorie
  { slug: "actorie", name: "Actorie", category: "theater-acting" },
  { slug: "voice-over", name: "Voice-over", category: "theater-acting" },
  { slug: "improvizatie", name: "Improvizație", category: "theater-acting" },
  { slug: "dublaj", name: "Dublaj", category: "theater-acting" },
  // Divertisment stradal și circ
  { slug: "magie-aproape", name: "Magie de aproape", category: "street-circus" },
  { slug: "magie-scena", name: "Magie de scenă", category: "street-circus" },
  { slug: "jonglerie", name: "Jonglerie", category: "street-circus" },
  { slug: "acrobatie", name: "Acrobație", category: "street-circus" },
  { slug: "jonglerie-foc", name: "Jonglerie cu foc", category: "street-circus" },
  // Comedie și prezentare
  { slug: "stand-up", name: "Stand-up", category: "comedy-hosting" },
  { slug: "prezentare-evenimente", name: "Prezentare evenimente", category: "comedy-hosting" },
  { slug: "moderare-conferinte", name: "Moderare conferințe", category: "comedy-hosting" },
  { slug: "animarea-publicului", name: "Animarea publicului", category: "comedy-hosting" },
  // Gaming și creație digitală
  { slug: "modelare-3d", name: "Modelare 3D", category: "gaming-digital" },
  { slug: "blender", name: "Blender", category: "gaming-digital" },
  { slug: "animatie-2d", name: "Animație 2D", category: "gaming-digital" },
  { slug: "concept-art", name: "Concept art", category: "gaming-digital" },
  { slug: "motion-graphics", name: "Motion graphics", category: "gaming-digital" },
  { slug: "after-effects", name: "After Effects", category: "gaming-digital" },
  { slug: "muzica-jocuri", name: "Muzică pentru jocuri", category: "gaming-digital" },
  // Producție de evenimente
  { slug: "design-lumini", name: "Design de lumini", category: "event-production" },
  { slug: "inginerie-sunet", name: "Inginerie de sunet", category: "event-production" },
  { slug: "scenografie", name: "Scenografie", category: "event-production" },
  { slug: "management-scena", name: "Management de scenă", category: "event-production" },
  { slug: "sonorizare-live", name: "Sonorizare live", category: "event-production" },
  // Creare de conținut
  { slug: "continut-ugc", name: "Conținut UGC", category: "content-creation" },
  { slug: "tiktok-reels", name: "TikTok/Reels", category: "content-creation" },
  { slug: "storytelling", name: "Storytelling", category: "content-creation" },
  { slug: "scriere-continut", name: "Scriere de conținut", category: "content-creation" },
];
