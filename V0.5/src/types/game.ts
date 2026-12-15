export type ClassId = 'tank' | 'mage' | 'healer';

export type ElementType = 'physical' | 'fire' | 'water';
export type ElementAura = 'fire' | 'water';

export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';
export type ItemRarity = 'normal' | 'magic' | 'rare';
export type HeroRarity = 'common' | 'rare' | 'epic';
export type HeroTraitId =
  | 'quick_learner'
  | 'steadfast'
  | 'fireborn'
  | 'tideblessed'
  | 'slow_learner'
  | 'timid'
  | 'sluggish'
  | 'reckless'
  | 'sturdy'
  | 'greedy';

export type AffixStat =
  | 'dmg'
  | 'maxHp'
  | 'prot'
  | 'dodge'
  | 'speed'
  | 'accMod'
  | 'crit'
  | 'fireRes'
  | 'waterRes';

export type TargetScope =
  | 'enemy_single'
  | 'enemy_pair'
  | 'enemy_back3'
  | 'enemy_all'
  | 'ally_single'
  | 'ally_all'
  | 'self';

export interface HeroTraitDef {
  id: HeroTraitId;
  name: string;
  polarity: 'positive' | 'negative' | 'tradeoff';
  summary: string;
  expPct?: number;
  goldPct?: number;
  maxHpPct?: number;
  atkPct?: number;
  protFlat?: number;
  dodgeFlat?: number;
  accModFlat?: number;
  critFlat?: number;
  speedFlat?: number;
  fireResFlat?: number;
  waterResFlat?: number;
  deathblowResFlat?: number;
}

export interface Affix {
  stat: AffixStat;
  value: number;
  tier: 1 | 2;
}

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  itemLevel: number;
  upgradeLevel: number; // 0 to 5
  classRestriction?: ClassId;
  baseStats: Partial<Record<AffixStat, number>>;
  affixes: Affix[];
  sellValue: number;
}

export interface ComputedStats {
  maxHp: number;
  dmgMin: number;
  dmgMax: number;
  atk: number; // midpoint of dmgMin..dmgMax for heal/shield scaling
  prot: number; // % damage reduction (0..75)
  dodge: number; // dodge rating (0..70)
  speed: number; // SPD
  accMod: number; // bonus accuracy added to skill base ACC
  crit: number; // crit chance % (0..80), crit deals 2.0x damage
  fireRes: number; // clamped -50 to 75
  waterRes: number; // clamped -50 to 75
  deathblowRes: number; // clamped 15 to 85
  moveRes: number; // clamped 0 to 85
}

export interface ClassDef {
  id: ClassId;
  name: string;
  nameEn: string;
  role: string;
  preferredRanks: number[];
  baseStats: {
    maxHp: number;
    dmgMin: number;
    dmgMax: number;
    prot: number;
    dodge: number;
    speed: number;
    accMod: number;
    crit: number;
    moveRes: number;
  };
  accentColor: string;
}

export interface SkillDef {
  id: string;
  classId: ClassId;
  name: string;
  nameEn: string;
  description: string;
  kind: 'basic' | 'active' | 'ultimate';
  element: ElementType;
  launchRanks: number[];
  targetScope: TargetScope;
  targetRanks?: number[];
  cooldown: number;
  multiplier: number; // e.g. 1.0 = full DMG, 0.85 = -15% DMG mod
  accuracy: number; // Base Accuracy (e.g. 85..100)
  critMod?: number; // Extra CRIT % for this skill
  isHeal?: boolean;
  push?: number;
  pushChance?: number;
  applyAura?: ElementAura;
  burnDotTurns?: number;
  burnDotMultiplier?: number;
  tauntTurns?: number;
  guardAllyTurns?: number;
  selfForward?: number;
  shieldAllRatio?: number;
  buff?: {
    turns: number;
    atkPct?: number;
    protFlat?: number;
    dodgeFlat?: number;
    accModFlat?: number;
    critFlat?: number;
    speedFlat?: number;
    allResFlat?: number;
    deathblowResFlat?: number;
  };
  cleanse?: boolean;
  unlockedAtStart?: boolean;
  parentSkillId?: string;
  branchLabel?: string;
  treePos: { x: number; y: number };
}

export interface StatusBuff {
  id: string;
  label: string;
  turns: number;
  atkPct?: number;
  protFlat?: number;
  dodgeFlat?: number;
  accModFlat?: number;
  critFlat?: number;
  speedFlat?: number;
  allResFlat?: number;
  deathblowResFlat?: number;
  taunt?: boolean;
  guardedByHeroId?: string;
}

export interface BurnEffect {
  turns: number;
  damage: number;
  sourceName: string;
}

export interface Hero {
  id: string;
  name: string;
  primaryClassId: ClassId;
  secondaryClassId: ClassId | null;
  rarity: HeroRarity;
  traits: HeroTraitId[];
  level: number;
  exp: number;
  skillPoints: number;
  skillLevels: Record<string, number>;
  equipment: Record<EquipmentSlot, EquipmentItem | null>;
  status: 'alive' | 'dead_in_temple';
  deathCount: number;
}

export interface RecruitCandidate {
  id: string;
  name: string;
  classId: ClassId;
  rarity: HeroRarity;
  traits: HeroTraitId[];
  cost: number;
}

export interface CombatUnit {
  id: string;
  sourceId: string;
  name: string;
  side: 'hero' | 'enemy';
  classId?: ClassId;
  monsterId?: string;
  rank: number;
  size: 1 | 2;
  hp: number;
  maxHp: number;
  shield: number;
  dmgMin: number;
  dmgMax: number;
  atk: number;
  prot: number;
  dodge: number;
  speed: number;
  accMod: number;
  crit: number;
  fireRes: number;
  waterRes: number;
  moveRes: number;
  baseDeathblowRes: number;
  deathblowResPenalty: number;
  isDeathsDoor: boolean;
  isDead: boolean;
  ultimateGauge: number;
  cooldowns: Record<string, number>;
  aura: { element: ElementAura; turns: number } | null;
  burn: BurnEffect | null;
  buffs: StatusBuff[];
  skillLevels: Record<string, number>;
}

export interface MonsterSkillDef {
  id: string;
  name: string;
  element: ElementType;
  launchRanks: number[];
  targetScope: 'enemy_single' | 'enemy_pair' | 'enemy_all' | 'self';
  targetRanks?: number[];
  multiplier: number;
  accuracy: number;
  critMod?: number;
  applyAura?: ElementAura;
  push?: number;
  tauntTurns?: number;
  protFlat?: number;
}

export interface MonsterDef {
  id: string;
  name: string;
  nameEn: string;
  isMiniBoss?: boolean;
  isBoss?: boolean;
  minFloor: number;
  maxFloor: number;
  size: 1 | 2;
  preferredRanks: number[];
  stats: {
    maxHp: number;
    dmgMin: number;
    dmgMax: number;
    prot: number;
    dodge: number;
    speed: number;
    accMod: number;
    crit: number;
    fireRes: number;
    waterRes: number;
    moveRes: number;
  };
  expReward: number;
  goldReward: number;
  skills: MonsterSkillDef[];
}

export interface CombatEventFX {
  id: string;
  actorId: string;
  targetIds: string[];
  kind: 'hit' | 'crit' | 'dodge' | 'heal' | 'buff' | 'vaporize' | 'deaths_door' | 'death' | 'push';
  element: ElementType;
  valueText?: string;
}

export interface CombatState {
  floor: number;
  round: number;
  heroes: CombatUnit[];
  enemies: CombatUnit[];
  turnOrder: string[];
  activeUnitIndex: number;
  logs: string[];
  status: 'ongoing' | 'victory' | 'defeat' | 'fled';
  lastFx: CombatEventFX | null;
}

export interface RoomEventChoice {
  id: string;
  label: string;
  description: string;
  requiresClass?: ClassId;
}

export interface RoomEventDef {
  id: string;
  title: string;
  description: string;
  choices: RoomEventChoice[];
}

export interface RunBag {
  gold: number;
  shards: number;
  phoenixTears: number;
  items: EquipmentItem[];
  expEarned: number;
}

export interface ActiveRunState {
  startCheckpoint: 1 | 5;
  currentFloor: number;
  phase: 'combat' | 'event' | 'post_room' | 'checkpoint_choice' | 'party_wipe' | 'victory_demo';
  partyHeroIds: string[];
  heroSnapshots: Record<
    string,
    {
      hp: number;
      ultimateGauge: number;
      isDead: boolean;
      isDeathsDoor: boolean;
      expGained: number;
    }
  >;
  potionsLeft: number;
  elementBuffFloorsLeft: number;
  bag: RunBag;
  combat: CombatState | null;
  currentEvent: RoomEventDef | null;
  lastEventResult: string | null;
  lastRoomSummary: string | null;
  recentDrops: EquipmentItem[];
}

export interface GameState {
  version: number;
  gold: number;
  shards: number;
  phoenixTears: number;
  potionsOwned: number;
  unlockedCheckpoint: 1 | 5;
  highestFloorCleared: number;
  demoCleared: boolean;
  roster: Hero[];
  partyIds: string[];
  recruitBoard: RecruitCandidate[];
  stash: EquipmentItem[];
  activeRun: ActiveRunState | null;
  townNotice: string | null;
}
