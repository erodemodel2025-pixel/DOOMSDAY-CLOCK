import type { FontFamilyChoice } from '../types/clock';

export type CinematicThemeCategory =
  | 'Marvel Universe'
  | 'Anime Universe'
  | 'TVK Vijay Theme'
  | 'DC Universe'
  | 'Gaming Universe'
  | 'Sci-Fi & Space'
  | 'Movie & Cinema'
  | 'Nature & Fantasy'
  | 'Futuristic Tech'
  | 'Minimal';

export interface CinematicThemeItem {
  id: string;
  name: string;
  subtitle: string;
  category: CinematicThemeCategory;
  imageUrl: string | null; // null only for the two Minimal themes
  isMinimal?: boolean;
  isLight?: boolean;
  fontFamily: FontFamilyChoice;
  accentHex: string;
  secondaryHex: string;
  glowRgba: string;
  effectStyle: 'particles' | 'scanlines' | 'embers' | 'storm' | 'aurora' | 'none';
  description: string;
}

export const CINEMATIC_THEME_CATEGORIES: Array<'All' | CinematicThemeCategory> = [
  'All',
  'Marvel Universe',
  'Anime Universe',
  'TVK Vijay Theme',
  'DC Universe',
  'Gaming Universe',
  'Sci-Fi & Space',
  'Movie & Cinema',
  'Nature & Fantasy',
  'Futuristic Tech',
  'Minimal',
];

export const CINEMATIC_THEMES: CinematicThemeItem[] = [
  {
    id: 'cinema-midnight-monument',
    name: 'Monument of Midnight',
    subtitle: 'Signature Doomsday Clock',
    category: 'Movie & Cinema',
    imageUrl: '/src/assets/images/wallpaper_giant_clock_darkness_1797599686502.jpg',
    fontFamily: 'display',
    accentHex: '#ef4444',
    secondaryHex: '#e4e4e7',
    glowRgba: 'rgba(239, 68, 68, 0.32)',
    effectStyle: 'scanlines',
    description: 'Obsidian mist, metallic silver chronometer dials, and crimson atmospheric lighting.',
  },
  {
    id: 'marvel-infinity',
    name: 'Marvel: Avengers & Cosmos',
    subtitle: 'Iron Man · Doctor Strange · Thor · Thanos',
    category: 'Marvel Universe',
    imageUrl: '/src/assets/images/theme_marvel_cosmos_1797600818506.jpg',
    fontFamily: 'display',
    accentHex: '#f59e0b',
    secondaryHex: '#ef4444',
    glowRgba: 'rgba(245, 158, 11, 0.34)',
    effectStyle: 'particles',
    description: 'Crimson arc-reactor rings, golden mystic portal sparks, purple nebula, and lightning arcs.',
  },
  {
    id: 'marvel-iron-sovereign',
    name: 'Marvel: Armored Citadel',
    subtitle: 'Heroic Metal & Tactical Forge',
    category: 'Marvel Universe',
    imageUrl: '/src/assets/images/doomsday_iron_sovereign_1797517763325.jpg',
    fontFamily: 'mono',
    accentHex: '#ef4444',
    secondaryHex: '#fbbf24',
    glowRgba: 'rgba(239, 68, 68, 0.34)',
    effectStyle: 'scanlines',
    description: 'Heavy forged armor geometry illuminated by crimson-gold tactical lighting.',
  },
  {
    id: 'anime-crimson-moon',
    name: 'Anime: Crimson Moon',
    subtitle: 'Itachi · Madara · Zoro · Sukuna',
    category: 'Anime Universe',
    imageUrl: '/src/assets/images/theme_anime_crimson_1797600818752.jpg',
    fontFamily: 'cinzel',
    accentHex: '#f43f5e',
    secondaryHex: '#a855f7',
    glowRgba: 'rgba(244, 63, 94, 0.35)',
    effectStyle: 'embers',
    description: 'Blood-red moon over an ancient shrine gate with swirling violet spirit embers.',
  },
  {
    id: 'anime-cursed-domain',
    name: 'Anime: Sanctum Domain',
    subtitle: 'Gojo · Naruto · Eren · Grand Line',
    category: 'Anime Universe',
    imageUrl: '/src/assets/images/doomsday_emerald_monarch_1797517763366.jpg',
    fontFamily: 'cinzel',
    accentHex: '#10b981',
    secondaryHex: '#34d399',
    glowRgba: 'rgba(16, 185, 129, 0.32)',
    effectStyle: 'embers',
    description: 'Emerald cursed-energy silhouettes rising through shadowed temple arches.',
  },
  {
    id: 'tvk-vijay-rally',
    name: 'TVK Vijay: Victory Rally',
    subtitle: 'Red, Black & Gold Movement',
    category: 'TVK Vijay Theme',
    imageUrl: '/src/assets/images/theme_tvk_rally_1797600817847.jpg',
    fontFamily: 'display',
    accentHex: '#eab308',
    secondaryHex: '#dc2626',
    glowRgba: 'rgba(234, 179, 8, 0.36)',
    effectStyle: 'particles',
    description: 'Thalapathy-inspired political rally skyline lit in bold red, jet black, and radiant yellow-gold.',
  },
  {
    id: 'dc-gotham-noir',
    name: 'DC: Gotham Midnight',
    subtitle: 'Batman · Superman · Flash · Justice League',
    category: 'DC Universe',
    imageUrl: '/src/assets/images/theme_dc_noir_1797600818281.jpg',
    fontFamily: 'cinzel',
    accentHex: '#60a5fa',
    secondaryHex: '#ef4444',
    glowRgba: 'rgba(96, 165, 250, 0.3)',
    effectStyle: 'storm',
    description: 'Rain-soaked gothic towers pierced by crimson and cobalt storm lightning.',
  },
  {
    id: 'gaming-cyber-nordic',
    name: 'Gaming: Cyber & Nordic',
    subtitle: 'Cyberpunk · GTA · God of War · Minecraft',
    category: 'Gaming Universe',
    imageUrl: '/src/assets/images/theme_gaming_worlds_1797600819094.jpg',
    fontFamily: 'mono',
    accentHex: '#06b6d4',
    secondaryHex: '#f59e0b',
    glowRgba: 'rgba(6, 182, 212, 0.32)',
    effectStyle: 'aurora',
    description: 'Open-world neon coastal highways meeting ancient frosted Norse rune peaks.',
  },
  {
    id: 'scifi-orbital-earth',
    name: 'Sci-Fi: Orbital Terminator',
    subtitle: 'Deep Space · Galaxies · Planets',
    category: 'Sci-Fi & Space',
    imageUrl: '/src/assets/images/wallpaper_earth_space_1797599687394.jpg',
    fontFamily: 'display',
    accentHex: '#f87171',
    secondaryHex: '#93c5fd',
    glowRgba: 'rgba(248, 113, 113, 0.28)',
    effectStyle: 'particles',
    description: 'Earth’s delicate atmospheric horizon suspended above deep planetary cosmos.',
  },
  {
    id: 'scifi-underground-core',
    name: 'Sci-Fi: Bunker Sector',
    subtitle: 'Subterranean Orbital Observatory',
    category: 'Sci-Fi & Space',
    imageUrl: '/src/assets/images/wallpaper_underground_facility_1797599687339.jpg',
    fontFamily: 'mono',
    accentHex: '#ef4444',
    secondaryHex: '#a1a1aa',
    glowRgba: 'rgba(239, 68, 68, 0.28)',
    effectStyle: 'scanlines',
    description: 'Reinforced subterranean monitoring arch lit by crimson warning beacons.',
  },
  {
    id: 'cinema-crimson-metropolis',
    name: 'Cinema: Crimson Dusk',
    subtitle: 'Apocalyptic Skyline Backdrop',
    category: 'Movie & Cinema',
    imageUrl: '/src/assets/images/wallpaper_red_sky_city_1797599688171.jpg',
    fontFamily: 'cinzel',
    accentHex: '#dc2626',
    secondaryHex: '#fca5a5',
    glowRgba: 'rgba(220, 38, 38, 0.32)',
    effectStyle: 'embers',
    description: 'Monolithic silent towers bathed beneath a sweeping blood-red cinematic sky.',
  },
  {
    id: 'cinema-ruby-clockwork',
    name: 'Cinema: Ruby Mechanism',
    subtitle: 'Macro Mechanical Chronometer',
    category: 'Movie & Cinema',
    imageUrl: '/src/assets/images/wallpaper_clock_mechanism_1797599688337.jpg',
    fontFamily: 'cinzel',
    accentHex: '#e11d48',
    secondaryHex: '#e4e4e7',
    glowRgba: 'rgba(225, 29, 72, 0.32)',
    effectStyle: 'particles',
    description: 'Precision dark steel escapement gears with glowing ruby pivot jewels.',
  },
  {
    id: 'nature-storm-dragon',
    name: 'Nature & Fantasy: Storm Peaks',
    subtitle: 'Dragons · Mountains · Bioluminescent Ocean',
    category: 'Nature & Fantasy',
    imageUrl: '/src/assets/images/theme_nature_fantasy_1797600819709.jpg',
    fontFamily: 'cinzel',
    accentHex: '#f59e0b',
    secondaryHex: '#2dd4bf',
    glowRgba: 'rgba(245, 158, 11, 0.32)',
    effectStyle: 'storm',
    description: 'Colossal storm dragon silhouettes above jagged obsidian peaks and glowing ocean waves.',
  },
  {
    id: 'tech-command-grid',
    name: 'Futuristic Tech: Command Grid',
    subtitle: 'Global AI & Security Deck',
    category: 'Futuristic Tech',
    imageUrl: '/src/assets/images/wallpaper_global_control_room_1797599688731.jpg',
    fontFamily: 'mono',
    accentHex: '#ef4444',
    secondaryHex: '#38bdf8',
    glowRgba: 'rgba(239, 68, 68, 0.3)',
    effectStyle: 'scanlines',
    description: 'Tiered obsidian command consoles with high-contrast digital warning telemetry.',
  },
  {
    id: 'tech-neural-hud',
    name: 'Futuristic Tech: Neural HUD',
    subtitle: 'Cybernetic Matrix Telemetry',
    category: 'Futuristic Tech',
    imageUrl: '/src/assets/images/doomsday_protocol_hud_1797517763065.jpg',
    fontFamily: 'mono',
    accentHex: '#2dd4bf',
    secondaryHex: '#10b981',
    glowRgba: 'rgba(45, 212, 191, 0.3)',
    effectStyle: 'scanlines',
    description: 'Clean algorithmic telemetry surfaces framed by futuristic digital geometry.',
  },
  {
    id: 'minimal-pure-black',
    name: 'Pure Black',
    subtitle: 'Minimalist Dark Monochrome',
    category: 'Minimal',
    imageUrl: null,
    isMinimal: true,
    isLight: false,
    fontFamily: 'sans',
    accentHex: '#ffffff',
    secondaryHex: '#a1a1aa',
    glowRgba: 'rgba(255, 255, 255, 0.08)',
    effectStyle: 'none',
    description: 'Completely black canvas with crisp white typography and zero visual distractions.',
  },
  {
    id: 'minimal-white',
    name: 'Minimal White',
    subtitle: 'Minimalist Light Monochrome',
    category: 'Minimal',
    imageUrl: null,
    isMinimal: true,
    isLight: true,
    fontFamily: 'sans',
    accentHex: '#09090b',
    secondaryHex: '#dc2626',
    glowRgba: 'rgba(9, 9, 11, 0.08)',
    effectStyle: 'none',
    description: 'Pure white background with clean black typography for maximum daylight readability.',
  },
];

export function getCinematicThemeById(id: string): CinematicThemeItem {
  return CINEMATIC_THEMES.find((t) => t.id === id) ?? CINEMATIC_THEMES[0];
}
