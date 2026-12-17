export interface VfxEntry {
  key: string;
  folder: string;
  file: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  columns: number;
  fps: number;
  sheetWidth: number;
  sheetHeight: number;
}

/** Lightweight runtime catalog for the rendered pixelfx sheets in public/assets/characters/ */
export const VFX_CATALOG: Record<string, VfxEntry> = {
  '01-tank/shield-bash': { key: '01-tank/shield-bash', folder: '01-tank', file: 'shield-bash.png', frameWidth: 128, frameHeight: 88, frames: 19, columns: 4, fps: 24, sheetWidth: 512, sheetHeight: 440 },
  '01-tank/guard-ally': { key: '01-tank/guard-ally', folder: '01-tank', file: 'guard-ally.png', frameWidth: 148, frameHeight: 104, frames: 23, columns: 5, fps: 24, sheetWidth: 740, sheetHeight: 520 },
  '01-tank/bastion-riposte': { key: '01-tank/bastion-riposte', folder: '01-tank', file: 'bastion-riposte.png', frameWidth: 200, frameHeight: 112, frames: 25, columns: 4, fps: 26, sheetWidth: 800, sheetHeight: 784 },
  '01-tank/tidal-slam': { key: '01-tank/tidal-slam', folder: '01-tank', file: 'tidal-slam.png', frameWidth: 224, frameHeight: 104, frames: 65, columns: 6, fps: 30, sheetWidth: 1344, sheetHeight: 1144 },
  '01-tank/frost-bulwark': { key: '01-tank/frost-bulwark', folder: '01-tank', file: 'frost-bulwark.png', frameWidth: 288, frameHeight: 192, frames: 69, columns: 7, fps: 30, sheetWidth: 2016, sheetHeight: 1920 },
  '01-tank/seismic-slam': { key: '01-tank/seismic-slam', folder: '01-tank', file: 'seismic-slam.png', frameWidth: 288, frameHeight: 208, frames: 65, columns: 7, fps: 30, sheetWidth: 2016, sheetHeight: 2080 },
  '01-tank/hellfire-rampart': { key: '01-tank/hellfire-rampart', folder: '01-tank', file: 'hellfire-rampart.png', frameWidth: 224, frameHeight: 128, frames: 79, columns: 7, fps: 30, sheetWidth: 1568, sheetHeight: 1536 },

  '02-swordsman/heroic-slash': { key: '02-swordsman/heroic-slash', folder: '02-swordsman', file: 'heroic-slash.png', frameWidth: 136, frameHeight: 104, frames: 19, columns: 4, fps: 26, sheetWidth: 544, sheetHeight: 520 },
  '02-swordsman/lunge-strike': { key: '02-swordsman/lunge-strike', folder: '02-swordsman', file: 'lunge-strike.png', frameWidth: 196, frameHeight: 76, frames: 19, columns: 3, fps: 26, sheetWidth: 588, sheetHeight: 532 },
  '02-swordsman/feint-retreat': { key: '02-swordsman/feint-retreat', folder: '02-swordsman', file: 'feint-retreat.png', frameWidth: 164, frameHeight: 108, frames: 20, columns: 4, fps: 26, sheetWidth: 656, sheetHeight: 540 },
  '02-swordsman/flame-charge': { key: '02-swordsman/flame-charge', folder: '02-swordsman', file: 'flame-charge.png', frameWidth: 208, frameHeight: 116, frames: 39, columns: 5, fps: 28, sheetWidth: 1040, sheetHeight: 928 },
  '02-swordsman/thunder-cleave': { key: '02-swordsman/thunder-cleave', folder: '02-swordsman', file: 'thunder-cleave.png', frameWidth: 288, frameHeight: 156, frames: 39, columns: 5, fps: 28, sheetWidth: 1440, sheetHeight: 1248 },
  '02-swordsman/dawnbreaker': { key: '02-swordsman/dawnbreaker', folder: '02-swordsman', file: 'dawnbreaker.png', frameWidth: 184, frameHeight: 256, frames: 91, columns: 12, fps: 36, sheetWidth: 2208, sheetHeight: 2048 },
  '02-swordsman/crimson-sever': { key: '02-swordsman/crimson-sever', folder: '02-swordsman', file: 'crimson-sever.png', frameWidth: 184, frameHeight: 116, frames: 43, columns: 6, fps: 28, sheetWidth: 1104, sheetHeight: 928 },

  '03-mage/arcane-bolt': { key: '03-mage/arcane-bolt', folder: '03-mage', file: 'arcane-bolt.png', frameWidth: 240, frameHeight: 116, frames: 36, columns: 5, fps: 28, sheetWidth: 1200, sheetHeight: 928 },
  '03-mage/fire-bolt': { key: '03-mage/fire-bolt', folder: '03-mage', file: 'fire-bolt.png', frameWidth: 136, frameHeight: 56, frames: 29, columns: 4, fps: 26, sheetWidth: 544, sheetHeight: 448 },
  '03-mage/fire-wall': { key: '03-mage/fire-wall', folder: '03-mage', file: 'fire-wall.png', frameWidth: 184, frameHeight: 256, frames: 91, columns: 12, fps: 36, sheetWidth: 2208, sheetHeight: 2048 },
  '03-mage/water-ball': { key: '03-mage/water-ball', folder: '03-mage', file: 'water-ball.png', frameWidth: 100, frameHeight: 108, frames: 60, columns: 9, fps: 30, sheetWidth: 900, sheetHeight: 756 },
  '03-mage/ice-lance': { key: '03-mage/ice-lance', folder: '03-mage', file: 'ice-lance.png', frameWidth: 176, frameHeight: 64, frames: 19, columns: 3, fps: 24, sheetWidth: 528, sheetHeight: 448 },
  '03-mage/chain-lightning': { key: '03-mage/chain-lightning', folder: '03-mage', file: 'chain-lightning.png', frameWidth: 248, frameHeight: 104, frames: 41, columns: 5, fps: 28, sheetWidth: 1240, sheetHeight: 936 },
  '03-mage/elemental-catalyst': { key: '03-mage/elemental-catalyst', folder: '03-mage', file: 'elemental-catalyst.png', frameWidth: 200, frameHeight: 220, frames: 71, columns: 9, fps: 32, sheetWidth: 1800, sheetHeight: 1760 },
  '03-mage/pyroclasm': { key: '03-mage/pyroclasm', folder: '03-mage', file: 'pyroclasm.png', frameWidth: 272, frameHeight: 232, frames: 91, columns: 9, fps: 36, sheetWidth: 2448, sheetHeight: 2552 },

  '04-cleric/purifying-stream': { key: '04-cleric/purifying-stream', folder: '04-cleric', file: 'purifying-stream.png', frameWidth: 188, frameHeight: 80, frames: 24, columns: 4, fps: 26, sheetWidth: 752, sheetHeight: 480 },
  '04-cleric/healing-tide': { key: '04-cleric/healing-tide', folder: '04-cleric', file: 'healing-tide.png', frameWidth: 80, frameHeight: 104, frames: 39, columns: 8, fps: 28, sheetWidth: 640, sheetHeight: 520 },
  '04-cleric/sanctuary-spring': { key: '04-cleric/sanctuary-spring', folder: '04-cleric', file: 'sanctuary-spring.png', frameWidth: 256, frameHeight: 136, frames: 59, columns: 6, fps: 30, sheetWidth: 1536, sheetHeight: 1360 },
  '04-cleric/blessing-of-haste': { key: '04-cleric/blessing-of-haste', folder: '04-cleric', file: 'blessing-of-haste.png', frameWidth: 80, frameHeight: 128, frames: 60, columns: 10, fps: 30, sheetWidth: 800, sheetHeight: 768 },
  '04-cleric/elemental-ward': { key: '04-cleric/elemental-ward', folder: '04-cleric', file: 'elemental-ward.png', frameWidth: 88, frameHeight: 84, frames: 48, columns: 7, fps: 28, sheetWidth: 616, sheetHeight: 588 },
  '04-cleric/judgment-bolt': { key: '04-cleric/judgment-bolt', folder: '04-cleric', file: 'judgment-bolt.png', frameWidth: 240, frameHeight: 264, frames: 61, columns: 9, fps: 30, sheetWidth: 2160, sheetHeight: 1848 },
  '04-cleric/divine-miracle': { key: '04-cleric/divine-miracle', folder: '04-cleric', file: 'divine-miracle.png', frameWidth: 192, frameHeight: 160, frames: 87, columns: 9, fps: 34, sheetWidth: 1728, sheetHeight: 1600 },
  '04-cleric/solar-judgment': { key: '04-cleric/solar-judgment', folder: '04-cleric', file: 'solar-judgment.png', frameWidth: 224, frameHeight: 176, frames: 57, columns: 7, fps: 30, sheetWidth: 1568, sheetHeight: 1584 },

  '05-archer/precision-shot': { key: '05-archer/precision-shot', folder: '05-archer', file: 'precision-shot.png', frameWidth: 112, frameHeight: 32, frames: 14, columns: 2, fps: 24, sheetWidth: 224, sheetHeight: 224 },
  '05-archer/frost-arrow': { key: '05-archer/frost-arrow', folder: '05-archer', file: 'frost-arrow.png', frameWidth: 112, frameHeight: 32, frames: 14, columns: 2, fps: 24, sheetWidth: 224, sheetHeight: 224 },
  '05-archer/explosive-arrow': { key: '05-archer/explosive-arrow', folder: '05-archer', file: 'explosive-arrow.png', frameWidth: 112, frameHeight: 32, frames: 14, columns: 2, fps: 24, sheetWidth: 224, sheetHeight: 224 },
  '05-archer/deadeye-snipe': { key: '05-archer/deadeye-snipe', folder: '05-archer', file: 'deadeye-snipe.png', frameWidth: 112, frameHeight: 32, frames: 14, columns: 2, fps: 24, sheetWidth: 224, sheetHeight: 224 },
  '05-archer/arrow-explosion': { key: '05-archer/arrow-explosion', folder: '05-archer', file: 'arrow-explosion.png', frameWidth: 300, frameHeight: 240, frames: 98, columns: 9, fps: 36, sheetWidth: 2700, sheetHeight: 2640 },
  '05-archer/hunters-mark': { key: '05-archer/hunters-mark', folder: '05-archer', file: 'hunters-mark.png', frameWidth: 216, frameHeight: 136, frames: 23, columns: 4, fps: 26, sheetWidth: 864, sheetHeight: 816 },
  '05-archer/snare-trap': { key: '05-archer/snare-trap', folder: '05-archer', file: 'snare-trap.png', frameWidth: 128, frameHeight: 96, frames: 55, columns: 7, fps: 28, sheetWidth: 896, sheetHeight: 768 },
  '05-archer/storm-volley': { key: '05-archer/storm-volley', folder: '05-archer', file: 'storm-volley.png', frameWidth: 232, frameHeight: 172, frames: 51, columns: 7, fps: 30, sheetWidth: 1624, sheetHeight: 1376 },

  '06-rogue/twin-daggers': { key: '06-rogue/twin-daggers', folder: '06-rogue', file: 'twin-daggers.png', frameWidth: 148, frameHeight: 104, frames: 24, columns: 5, fps: 26, sheetWidth: 740, sheetHeight: 520 },
  '06-rogue/smoke-veil': { key: '06-rogue/smoke-veil', folder: '06-rogue', file: 'smoke-veil.png', frameWidth: 260, frameHeight: 176, frames: 91, columns: 8, fps: 34, sheetWidth: 2080, sheetHeight: 2112 },
  '06-rogue/shadow-ambush': { key: '06-rogue/shadow-ambush', folder: '06-rogue', file: 'shadow-ambush.png', frameWidth: 280, frameHeight: 248, frames: 69, columns: 8, fps: 32, sheetWidth: 2240, sheetHeight: 2232 },
  '06-rogue/volt-ambush': { key: '06-rogue/volt-ambush', folder: '06-rogue', file: 'volt-ambush.png', frameWidth: 144, frameHeight: 112, frames: 23, columns: 5, fps: 26, sheetWidth: 720, sheetHeight: 560 },
  '06-rogue/rime-backstab': { key: '06-rogue/rime-backstab', folder: '06-rogue', file: 'rime-backstab.png', frameWidth: 264, frameHeight: 112, frames: 61, columns: 6, fps: 30, sheetWidth: 1584, sheetHeight: 1232 },
  '06-rogue/venom-rupture': { key: '06-rogue/venom-rupture', folder: '06-rogue', file: 'venom-rupture.png', frameWidth: 184, frameHeight: 116, frames: 57, columns: 6, fps: 30, sheetWidth: 1104, sheetHeight: 1160 },
  '06-rogue/plague-deluge': { key: '06-rogue/plague-deluge', folder: '06-rogue', file: 'plague-deluge.png', frameWidth: 256, frameHeight: 100, frames: 72, columns: 6, fps: 32, sheetWidth: 1536, sheetHeight: 1200 },
};

/** Default VFX lookup for legacy Tank/Mage/Cleric skill IDs */
export const SKILL_DEFAULT_VFX: Record<string, string> = {
  shield_bash: '01-tank/shield-bash',
  provoke: '01-tank/guard-ally',
  guard_ally: '01-tank/guard-ally',
  iron_bastion: '01-tank/seismic-slam',
  bastion_riposte: '01-tank/bastion-riposte',
  shield_hook: '01-tank/shield-bash',
  tidal_slam: '01-tank/tidal-slam',
  frost_bulwark: '01-tank/frost-bulwark',
  aegis_intervention: '01-tank/guard-ally',
  vengeance_cleave: '01-tank/hellfire-rampart',

  arcane_strike: '03-mage/arcane-bolt',
  fire_bolt: '03-mage/fire-bolt',
  fire_wall: '03-mage/fire-wall',
  pyroclasm: '03-mage/pyroclasm',
  water_ball: '03-mage/water-ball',
  ice_lance: '03-mage/ice-lance',
  chain_lightning: '03-mage/chain-lightning',
  elemental_catalyst: '03-mage/elemental-catalyst',
  prismatic_cataclysm: '03-mage/pyroclasm',
  summon_ember_golem: '03-mage/fire-wall',
  summon_tide_sprite: '03-mage/water-ball',
  detonate_summon: '03-mage/pyroclasm',

  purifying_stream: '04-cleric/purifying-stream',
  healing_tide: '04-cleric/healing-tide',
  sanctuary_light: '04-cleric/sanctuary-spring',
  divine_miracle: '04-cleric/divine-miracle',
  blessing_of_haste: '04-cleric/blessing-of-haste',
  judgment_bolt: '04-cleric/judgment-bolt',
  baptismal_wave: '04-cleric/purifying-stream',
  radiant_sanctuary: '04-cleric/elemental-ward',
  brand_of_judgment: '04-cleric/judgment-bolt',
  solar_judgment: '04-cleric/solar-judgment',
};
