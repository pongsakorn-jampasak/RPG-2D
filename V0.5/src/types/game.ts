export type ClassId = 'tank' | 'mage' | 'healer';

export type ElementType = 'physical' | 'fire' | 'water';
export type ElementAura = 'fire' | 'water';

export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';
export type ItemRarity = 'common' | 'rare' | 'epic';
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
  | 'hpFlat'
  | 'hpPct'
  | 'atkFlat'
  | 'atkPct'
  | 'prot'
  | 'acc'
  | 'critRate'
  | 'critDmg'
  | 'speed'
  | 'fireDmgPct'
  | 'waterDmgPct'
  | 'healBonusPct'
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
  accFlat?: number;
  critRateFlat?: number;
  critDmgFlat?: number;
  speedFlat?: number;
  fireDmgPct?: number;
  waterDmgPct?: number;
  healBonusPct?: number;
  fireResFlat?: number;
  waterResFlat?: number;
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
  upgradeLevel: number; // Common max 1, Rare max 3, Epic max 5
  baseStats: Partial<Record<AffixStat, number>>; // 2 Main Stats (first key = Main 1, second = Main 2)
  affixes: Affix[]; // Substats unlocked 1 per upgrade (duplicates allowed, max 1/3/5)
  sellValue: number;
}

export interface ComputedStats {
  maxHp: number;
  hpFlatBonus: number;
  hpPctBonus: number;
  atk: number;
  atkFlatBonus: number;
  atkPctBonus: number;
  prot: number; // % damage reduction (0..75)
  dodge: number; // % derived from SPD via SPD / (SPD + 90) * 100, capped 55%
  speed: number; // Base 10 for all heroes
  acc: number; // ACC % bonus
  critRate: number; // Base 5%, cap 100%
  critDmg: number; // Base 150%, uncapped (multiplier = critDmg / 100)
  fireDmgPct: number; // Fire DMG Bonus %
  waterDmgPct: number; // Water DMG Bonus %
  healBonusPct: number; // Healing Bonus %
  fireRes: number; // Fire Resistance %
  waterRes: number; // Water Resistance %
}

export interface ClassDef {
  id: ClassId;
  name: string;
  nameEn: string;
  role: string;
  preferredRanks: number[];
  baseStats: {
    maxHp: number;
    atk: number;
    prot: number;
    speed: number;
    acc: number;
    critRate: number;
    critDmg: number;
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
  multiplier: number;
  accuracy: number;
  critMod?: number;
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
    accFlat?: number;
    critRateFlat?: number;
    critDmgFlat?: number;
    speedFlat?: number;
    allResFlat?: number;
    healBonusPct?: number;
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
  accFlat?: number;
  critRateFlat?: number;
  critDmgFlat?: number;
  speedFlat?: number;
  allResFlat?: number;
  healBonusPct?: number;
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

export interface ForgeShopOffer {
  id: string;
  item: EquipmentItem;
  price: number;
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
  atk: number;
  prot: number;
  speed: number;
  acc: number;
  critRate: number;
  critDmg: number;
  fireDmgPct: number;
  waterDmgPct: number;
  healBonusPct: number;
  fireRes: number;
  waterRes: number;
  deathblowResPenalty: number; // Fixed Death's Door base 65% decays per save in combat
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
  pushChance?: number;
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
    atk: number;
    prot: number;
    speed: number;
    acc: number;
    critRate: number;
    critDmg: number;
    fireRes: number;
    waterRes: number;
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
  forgeShop: ForgeShopOffer[];
  stash: EquipmentItem[];
  activeRun: ActiveRunState | null;
  townNotice: string | null;
}
