export interface OfficialClockStatus {
  secondsToMidnight: number;
  displayLabel: string;
  announcedDate: string;
  organization: string;
  summary: string;
  sourceUrl: string;
}

export const OFFICIAL_BULLETIN_STATUS: OfficialClockStatus = {
  secondsToMidnight: 85,
  displayLabel: '85 Seconds to Midnight',
  announcedDate: 'January 27, 2026',
  organization: 'Bulletin of the Atomic Scientists',
  summary:
    'Set on January 27, 2026—four seconds closer than 2025—marking the closest setting in the Clock’s history since 1947 due to renewed nuclear arms competition, climate inaction, biological risks, and disruptive technologies.',
  sourceUrl: 'https://thebulletin.org/doomsday-clock/',
};

export interface TimelineEntry {
  year: number;
  dateLabel: string;
  settingText: string;
  secondsToMidnight: number;
  direction: 'closer' | 'safer' | 'initial';
  headline: string;
  details: string;
}

export const DOOMSDAY_HISTORICAL_TIMELINE: TimelineEntry[] = [
  {
    year: 1947,
    dateLabel: 'June 1947',
    settingText: '7 minutes to midnight',
    secondsToMidnight: 420,
    direction: 'initial',
    headline: 'Inaugural Setting',
    details:
      'Designed by artist Martyl Langsdorf for the cover of the Bulletin of the Atomic Scientists following the atomic bombings of Hiroshima and Nagasaki.',
  },
  {
    year: 1949,
    dateLabel: '1949',
    settingText: '3 minutes to midnight',
    secondsToMidnight: 180,
    direction: 'closer',
    headline: 'First Soviet Atomic Test',
    details:
      'Moved four minutes closer after the Soviet Union tested its first nuclear device, signaling the start of the Cold War nuclear arms race.',
  },
  {
    year: 1953,
    dateLabel: '1953',
    settingText: '2 minutes to midnight',
    secondsToMidnight: 120,
    direction: 'closer',
    headline: 'Thermonuclear Hydrogen Tests',
    details:
      'Both the United States and the Soviet Union tested thermonuclear hydrogen weapons within months of each other.',
  },
  {
    year: 1960,
    dateLabel: '1960',
    settingText: '7 minutes to midnight',
    secondsToMidnight: 420,
    direction: 'safer',
    headline: 'Scientific Cooperation Emerges',
    details:
      'International scientific exchanges and rising public awareness of nuclear fallout encouraged diplomatic dialogue.',
  },
  {
    year: 1963,
    dateLabel: '1963',
    settingText: '12 minutes to midnight',
    secondsToMidnight: 720,
    direction: 'safer',
    headline: 'Partial Test Ban Treaty',
    details:
      'Following the 1962 Cuban Missile Crisis, the US and USSR signed the Partial Test Ban Treaty halting atmospheric nuclear tests.',
  },
  {
    year: 1972,
    dateLabel: '1972',
    settingText: '12 minutes to midnight',
    secondsToMidnight: 720,
    direction: 'safer',
    headline: 'SALT I & ABM Treaties',
    details:
      'Strategic Arms Limitation Talks and the Anti-Ballistic Missile Treaty established bilateral limits on strategic delivery systems.',
  },
  {
    year: 1984,
    dateLabel: '1984',
    settingText: '3 minutes to midnight',
    secondsToMidnight: 180,
    direction: 'closer',
    headline: 'Arms Control Breakdown',
    details:
      'US–Soviet diplomacy stalled amid heightened nuclear modernization and stalled strategic negotiations.',
  },
  {
    year: 1991,
    dateLabel: '1991',
    settingText: '17 minutes to midnight',
    secondsToMidnight: 1020,
    direction: 'safer',
    headline: 'Cold War Ends & START Treaty',
    details:
      'Farthest setting in history after the dissolution of the Soviet Union and signing of the Strategic Arms Reduction Treaty (START).',
  },
  {
    year: 1998,
    dateLabel: '1998',
    settingText: '9 minutes to midnight',
    secondsToMidnight: 540,
    direction: 'closer',
    headline: 'South Asian Nuclear Tests',
    details:
      'India and Pakistan conducted underground nuclear tests within weeks of each other, signaling regional proliferation.',
  },
  {
    year: 2007,
    dateLabel: '2007',
    settingText: '5 minutes to midnight',
    secondsToMidnight: 300,
    direction: 'closer',
    headline: 'Climate Change Included',
    details:
      'The Bulletin formally incorporated global climate change alongside nuclear proliferation when assessing existential threats.',
  },
  {
    year: 2015,
    dateLabel: '2015',
    settingText: '3 minutes to midnight',
    secondsToMidnight: 180,
    direction: 'closer',
    headline: 'Unchecked Emissions & Modernization',
    details:
      'Persistent greenhouse gas growth and multi-billion-dollar nuclear arsenal modernization programs reversed post-Cold War progress.',
  },
  {
    year: 2017,
    dateLabel: 'January 2017',
    settingText: '2½ minutes to midnight',
    secondsToMidnight: 150,
    direction: 'closer',
    headline: 'First Half-Minute Shift',
    details:
      'Heightened nationalism, nuclear rhetoric, and weakened confidence in multilateral climate commitments.',
  },
  {
    year: 2018,
    dateLabel: 'January 2018',
    settingText: '2 minutes to midnight',
    secondsToMidnight: 120,
    direction: 'closer',
    headline: 'Return to 1953 Threat Level',
    details:
      'Matched the 1953 Cold War peak due to nuclear posture escalations and accelerating climate impacts.',
  },
  {
    year: 2020,
    dateLabel: 'January 2020',
    settingText: '100 seconds to midnight',
    secondsToMidnight: 100,
    direction: 'closer',
    headline: 'Measured in Seconds',
    details:
      'First time the Clock crossed under two minutes, entering the 100-second zone amid collapsing arms treaties and cyber-enabled disinformation.',
  },
  {
    year: 2023,
    dateLabel: 'January 2023',
    settingText: '90 seconds to midnight',
    secondsToMidnight: 90,
    direction: 'closer',
    headline: 'War in Ukraine & Nuclear Rhetoric',
    details:
      'Driven by nuclear escalation threats during the war in Ukraine, climate records, and biological research governance gaps.',
  },
  {
    year: 2025,
    dateLabel: 'January 2025',
    settingText: '89 seconds to midnight',
    secondsToMidnight: 89,
    direction: 'closer',
    headline: 'AI & Escalating Instability',
    details:
      'Ticked one second closer as nuclear powers expanded arsenals and military AI integration outpaced international guardrails.',
  },
  {
    year: 2026,
    dateLabel: 'January 27, 2026',
    settingText: '85 seconds to midnight',
    secondsToMidnight: 85,
    direction: 'closer',
    headline: 'Closest Point in History',
    details:
      'Set four seconds closer to 85 seconds to midnight—the nearest threshold ever recorded—reflecting compounding nuclear, climate, biological, and AI risks.',
  },
];

export interface GlobalChallengeItem {
  id: string;
  title: string;
  severityLabel: string;
  summary: string;
  keyDrivers: string[];
  mitigationPath: string;
}

export const GLOBAL_CHALLENGES: GlobalChallengeItem[] = [
  {
    id: 'nuclear',
    title: 'Nuclear Weapons & Proliferation',
    severityLabel: 'Primary Existential Risk',
    summary:
      'Over 12,000 nuclear warheads remain in global stockpiles while foundational bilateral verification treaties have expired or been suspended.',
    keyDrivers: [
      'Expiration and suspension of strategic arms-control frameworks',
      'Trillion-dollar modernization of warheads, submarines, and hypersonic delivery systems',
      'Escalated nuclear signaling during regional conventional conflicts',
    ],
    mitigationPath:
      'Restoring bilateral verification dialogue, crisis hotlines, and binding fissile-material controls.',
  },
  {
    id: 'climate',
    title: 'Accelerating Climate Disruption',
    severityLabel: 'Systemic Planetary Risk',
    summary:
      'Record global surface and ocean temperatures are intensifying extreme weather, food insecurity, and geopolitical competition over water and arable land.',
    keyDrivers: [
      'Global fossil carbon emissions remaining above net-zero trajectories',
      'Rapid polar ice sheet melt and ocean heat content anomalies',
      'Compounding climate-driven displacement amplifying regional instability',
    ],
    mitigationPath:
      'Rapid clean-grid deployment, methane abatement, and resilient adaptation infrastructure.',
  },
  {
    id: 'emerging-tech',
    title: 'Disruptive Technologies & AI',
    severityLabel: 'Force-Multiplier Risk',
    summary:
      'Frontier artificial intelligence, autonomous weapons, and synthetic media compress decision-making timelines during military crises.',
    keyDrivers: [
      'Integration of AI into command, control, and early-warning architectures',
      'Autonomous lethal systems reducing human-in-the-loop oversight',
      'Deepfake information warfare eroding diplomatic verification and public trust',
    ],
    mitigationPath:
      'Binding human-control norms for nuclear command and transparent international AI safety audits.',
  },
  {
    id: 'bio',
    title: 'Biological & Pathogen Threats',
    severityLabel: 'Emerging High-Consequence Risk',
    summary:
      'Advances in gene synthesis and AI-assisted biological design lower barriers to engineering novel pathogens if biosafety governance lags.',
    keyDrivers: [
      'Rapidly declining cost of benchtop DNA synthesis and automated lab tooling',
      'Gaps in global pathogen surveillance and dual-use research screening',
      'Zoonotic spillover accelerated by habitat fragmentation',
    ],
    mitigationPath:
      'Universal nucleic-acid screening standards, early-warning pathogen genomics, and BSL oversight.',
  },
  {
    id: 'cooperation',
    title: 'International Cooperation Deficit',
    severityLabel: 'Governance Multiplier',
    summary:
      'Every existential threat crosses national borders, yet major powers face widening diplomatic friction inside multilateral institutions.',
    keyDrivers: [
      'Fragmentation of scientific and treaty-verification channels',
      'Rising defense budgets crowding out climate finance and diplomacy',
      'Reduced crisis-deconfliction mechanisms between rival coalitions',
    ],
    mitigationPath:
      'Track-II scientific diplomacy, verifiable confidence-building agreements, and shared early-warning data.',
  },
];

export interface MonitoringRegionNode {
  id: string;
  name: string;
  xPercent: number;
  yPercent: number;
  category: 'Nuclear' | 'Climate' | 'Technology' | 'Biosecurity' | 'Diplomacy';
  summary: string;
  publishedContext: string;
}

export const GLOBAL_MONITORING_NODES: MonitoringRegionNode[] = [
  {
    id: 'node-na',
    name: 'North America · Chicago & Washington',
    xPercent: 23,
    yPercent: 34,
    category: 'Nuclear',
    summary:
      'Home to the Bulletin of the Atomic Scientists (University of Chicago) and strategic nuclear command & arms-control policy debates.',
    publishedContext: 'Bulletin Science & Security Board · Jan 2026 review',
  },
  {
    id: 'node-arctic',
    name: 'Arctic Circle · Cryosphere Basin',
    xPercent: 48,
    yPercent: 14,
    category: 'Climate',
    summary:
      'Warming roughly 3–4× faster than the global average, accelerating sea-ice retreat and opening contested strategic sea lanes.',
    publishedContext: 'WMO & Arctic climate assessments (2025–2026)',
  },
  {
    id: 'node-eu',
    name: 'Eastern Europe · Security Corridor',
    xPercent: 55,
    yPercent: 29,
    category: 'Nuclear',
    summary:
      'Ongoing war and suspended arms-control inspections keep escalation risks and nuclear-plant safety high on the Bulletin’s agenda.',
    publishedContext: 'Bulletin 2023–2026 Clock Statements',
  },
  {
    id: 'node-geneva',
    name: 'Central Europe · Geneva & Vienna',
    xPercent: 49,
    yPercent: 33,
    category: 'Diplomacy',
    summary:
      'Headquarters of international nuclear verification (IAEA), disarmament forums, and global biosafety governance dialogues.',
    publishedContext: 'UNODA / IAEA / WHO multilateral frameworks',
  },
  {
    id: 'node-sa',
    name: 'South Asia · Nuclear Deterrence Zone',
    xPercent: 70,
    yPercent: 47,
    category: 'Nuclear',
    summary:
      'Dense population centers combined with expanding arsenals and severe climate heat stress pose compounded regional vulnerability.',
    publishedContext: 'SIPRI & Bulletin regional risk analyses',
  },
  {
    id: 'node-ea',
    name: 'East Asia · Maritime & Tech Corridor',
    xPercent: 81,
    yPercent: 38,
    category: 'Technology',
    summary:
      'Rapid missile modernization alongside frontier semiconductor, cyber, and autonomous defense deployments.',
    publishedContext: 'Bulletin 2026 Disruptive Technology Assessment',
  },
  {
    id: 'node-amazon',
    name: 'South America · Amazon Carbon Sink',
    xPercent: 33,
    yPercent: 64,
    category: 'Climate',
    summary:
      'Critical planetary carbon and biodiversity stabilizer facing drought stress and deforestation tipping thresholds.',
    publishedContext: 'IPCC AR6 & global carbon monitoring',
  },
];

export interface WallpaperAsset {
  id: string;
  title: string;
  subtitle: string;
  category: 'Clock' | 'Environment' | 'Space' | 'Command' | 'Mechanism' | 'Telemetry';
  imageUrl?: string;
  vectorTheme?: 'digital-map' | 'midnight-silhouette';
  accentColor: string;
  description: string;
}

export const EPIC_WALLPAPERS: WallpaperAsset[] = [
  {
    id: 'wp-giant-clock',
    title: 'Monument of Midnight',
    subtitle: 'Giant Doomsday Clock in Darkness',
    category: 'Clock',
    imageUrl: '/src/assets/images/wallpaper_giant_clock_darkness_1797599686502.jpg',
    accentColor: '#ef4444',
    description: 'Brushed titanium analog chronometer suspended in obsidian mist with blood-red midnight arc.',
  },
  {
    id: 'wp-red-sky-city',
    title: 'Crimson Twilight',
    subtitle: 'Futuristic Abandoned Metropolis',
    category: 'Environment',
    imageUrl: '/src/assets/images/wallpaper_red_sky_city_1797599688171.jpg',
    accentColor: '#dc2626',
    description: 'Silent monolith skyline bathed beneath an ominous crimson atmosphere.',
  },
  {
    id: 'wp-earth-space',
    title: 'Orbital Terminator',
    subtitle: 'Earth Viewed From Deep Space',
    category: 'Space',
    imageUrl: '/src/assets/images/wallpaper_earth_space_1797599687394.jpg',
    accentColor: '#f87171',
    description: 'Fragile planetary horizon glowing along the solar terminator above the dark cosmos.',
  },
  {
    id: 'wp-control-room',
    title: 'Sector Zero Command',
    subtitle: 'Classified Global Control Room',
    category: 'Command',
    imageUrl: '/src/assets/images/wallpaper_global_control_room_1797599688731.jpg',
    accentColor: '#ef4444',
    description: 'Tiered obsidian glass command deck with recessed crimson telemetry lighting.',
  },
  {
    id: 'wp-mechanism',
    title: 'Ruby Escapement',
    subtitle: 'Macro Mechanical Clockwork',
    category: 'Mechanism',
    imageUrl: '/src/assets/images/wallpaper_clock_mechanism_1797599688337.jpg',
    accentColor: '#e11d48',
    description: 'Exposed dark steel skeleton gears and luminous crimson jewel bearings.',
  },
  {
    id: 'wp-digital-map',
    title: 'Global Threat Grid',
    subtitle: 'Digital World Map With Warning Nodes',
    category: 'Telemetry',
    vectorTheme: 'digital-map',
    accentColor: '#ef4444',
    description: 'Vector geopolitical telemetry projection with illuminated crimson risk corridors.',
  },
  {
    id: 'wp-underground',
    title: 'Subterranean Vault',
    subtitle: 'Underground Monitoring Facility',
    category: 'Command',
    imageUrl: '/src/assets/images/wallpaper_underground_facility_1797599687339.jpg',
    accentColor: '#dc2626',
    description: 'Deep reinforced blast-arch bunker housing classified global risk instrumentation.',
  },
  {
    id: 'wp-midnight-silhouette',
    title: 'The Final Second',
    subtitle: 'Midnight Silhouette Horizon',
    category: 'Clock',
    vectorTheme: 'midnight-silhouette',
    accentColor: '#ef4444',
    description: 'Minimalist architectural giant clock silhouette poised 85 seconds before midnight.',
  },
];

export interface GlobalAwarenessStat {
  metric: string;
  label: string;
  context: string;
  source: string;
}

export const GLOBAL_AWARENESS_STATS: GlobalAwarenessStat[] = [
  {
    metric: '85 sec',
    label: 'Published Clock Setting',
    context: 'Set on January 27, 2026—the closest point to midnight since the Clock’s debut in 1947.',
    source: 'Bulletin of the Atomic Scientists (Jan 2026)',
  },
  {
    metric: '~12,100',
    label: 'Estimated Global Warheads',
    context: 'Combined military and retired inventories across nine nuclear-armed states.',
    source: 'Federation of American Scientists / SIPRI (2025–2026)',
  },
  {
    metric: '+1.45°C+',
    label: 'Recent Multi-Year Warming',
    context: 'Global mean near-surface temperatures hovering near the 1.5°C Paris threshold.',
    source: 'World Meteorological Organization (WMO, 2025–2026)',
  },
  {
    metric: '17 min',
    label: 'Farthest Setting (1991)',
    context: 'Proof that verified treaties and international diplomacy can reverse existential danger.',
    source: 'Bulletin Historical Archive (1991)',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const DOOMSDAY_FAQS: FaqItem[] = [
  {
    question: 'Is the Doomsday Clock a real-time countdown to an exact date?',
    answer:
      'No. The Doomsday Clock is a metaphor created in 1947 by the Bulletin of the Atomic Scientists, not a predictive countdown timer. Its published setting (currently 85 seconds to midnight as of January 27, 2026) reflects an annual scientific assessment of human-made global risks.',
  },
  {
    question: 'Who decides the official Doomsday Clock time?',
    answer:
      'The Bulletin’s Science and Security Board—an independent group of nuclear physicists, climate scientists, biosecurity researchers, and policy experts—sets the Clock each January in consultation with its Board of Sponsors.',
  },
  {
    question: 'Why does the clock on this site animate seconds?',
    answer:
      'The mechanical seconds hand and ticking sound visually represent the tension of standing 85 seconds before midnight while clearly displaying the official published setting separately from any custom countdown you choose to configure.',
  },
  {
    question: 'Has the Doomsday Clock ever moved backward?',
    answer:
      'Yes, eight times since 1947—most dramatically in 1991, when the end of the Cold War and the START nuclear reduction treaty pushed the Clock back to 17 minutes to midnight.',
  },
  {
    question: 'What happens if the Clock reaches midnight?',
    answer:
      'Midnight symbolizes catastrophic global collapse caused by nuclear war, runaway climate disruption, or uncontained technological/biological disaster. The purpose of the Clock is to warn leaders and the public before midnight is ever reached.',
  },
];
