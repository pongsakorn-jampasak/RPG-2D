export type ClassId = 'tank' | 'swordsman' | 'mage' | 'healer' | 'archer' | 'rogue';

export type AscendancyId =
  | 'aegis_warden'
  | 'vengeance_dreadnought'
  | 'tempest_blade_dancer'
  | 'crimson_bloodblade'
  | 'elementalist'
  | 'summoner'
  | 'radiant_saint'
  | 'radiant_inquisitor'
  | 'deadeye_sniper'
  | 'warden_trapper'
  | 'shadow_phantom'
  | 'venom_saboteur';

export type ElementType =
  | 'physical'
  | 'fire'
  | 'water'
  | 'ice'
  | 'lightning'
  | 'radiant'
  | 'poison'
  | 'curse';

export type ElementAura = 'fire' | 'water' | 'ice' | 'lightning';

export type ElementalReactionId =
  | 'vaporize'
  | 'melt'
  | 'freeze'
  | 'overload'
  | 'electro_charged'
  | 'superconduct';

export type MainEquipmentSlot = 'weapon' | 'armor' | 'accessory';
export type EquipmentSlot = MainEquipmentSlot | 'artifact';
export type ItemRarity = 'common' | 'rare' | 'epic' | 'artifact';

/** Kept only for graceful V0.8 save migration — V1.0 has NO hero rarity stat differences */
export type LegacyHeroRarity = 'common' | 'rare' | 'epic';

export type HeroBackgroundId =
  | 'wall_guard'
  | 'flame_scholar'
  | 'alley_raider'
  | 'sin_survivor'
  | 'temple_acolyte'
  | 'wandering_smith'
  | 'free_wanderer'
  | 'arena_duelist';

export type HeroTraitId =
  // Positive Quirks
  | 'quick_learner'
  | 'steadfast'
  | 'fireborn'
  | 'tideblessed'
  | 'hawkeye'
  | 'swiftstep'
  | 'elemental_conduit'
  | 'benevolent'
  // Negative Quirks (curable in Temple)
  | 'slow_learner'
  | 'timid'
  | 'sluggish'
  | 'dark_phobia'
  | 'paranoid'
  // Tradeoff Quirks
  | 'reckless'
  | 'sturdy'
  | 'greedy'
  | 'death_defier';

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
  | 'iceDmgPct'
  | 'lightningDmgPct'
  | 'reactionDmgPct'
  | 'healBonusPct'
  | 'fireRes'
  | 'waterRes'
  | 'iceRes'
  | 'lightningRes';

export type TargetScope =
  | 'enemy_single'
  | 'enemy_pair'
  | 'enemy_back2'
  | 'enemy_front3'
  | 'enemy_back3'
  | 'enemy_all'
  | 'enemy_rank_slot'
  | 'ally_single'
  | 'ally_all'
  | 'self';

export interface HeroBackgroundDef {
  id: HeroBackgroundId;
  name: string;
  nameEn: string;
  lore: string;
  summary: string;
  protFlat?: number;
  moveResPct?: number;
  reactionDmgPct?: number;
  goldPct?: number;
  speedFlat?: number;
  deathblowResFlat?: number;
  healReceivedPct?: number;
  allResFlat?: number;
  accFlat?: number;
  critDmgFlat?: number;
  expPct?: number;
  critRateFlat?: number;
  maxHpPct?: number;
}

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
  allElemDmgPct?: number;
  healBonusPct?: number;
  healReceivedPct?: number;
  fireResFlat?: number;
  waterResFlat?: number;
  allResFlat?: number;
  deepFloorResPenalty?: number; // -8% All Res from Floor 30+
  lowHpAtkBonusPct?: number; // +25% ATK when HP < 40%
}

export interface Affix {
  stat: AffixStat;
  value: number;
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
}

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  itemLevel: number;
  upgradeLevel: number; // Common max 1, Rare max 3, Epic max 5, Artifact 0 (fixed relic)
  baseStats: Partial<Record<AffixStat, number>>;
  affixes: Affix[];
  sellValue: number;
  /** Set when slot === 'artifact' */
  artifactId?: string;
  uniqueEffectSummary?: string;
  bossFloor?: number;
}

export interface BossArtifactDef {
  id: string;
  bossId: string;
  floor: number;
  name: string;
  nameEn: string;
  sinLabel?: string;
  lore: string;
  uniqueEffectSummary: string;
  baseStats: Partial<Record<AffixStat, number>>;
  reforgeGoldCost: number;
  reforgeShardCost: number;
}

export interface ComputedStats {
  maxHp: number;
  hpFlatBonus: number;
  hpPctBonus: number;
  atk: number;
  atkFlatBonus: number;
  atkPctBonus: number;
  prot: number;
  dodge: number;
  speed: number;
  acc: number;
  critRate: number; // Over-Crit classes (Archer) can exceed 100%!
  critDmg: number;
  fireDmgPct: number;
  waterDmgPct: number;
  iceDmgPct: number;
  lightningDmgPct: number;
  radiantDmgPct: number;
  poisonDmgPct: number;
  reactionDmgPct: number;
  healBonusPct: number;
  healReceivedPct: number;
  deathblowResBonus: number;
  fireRes: number;
  waterRes: number;
  iceRes: number;
  lightningRes: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  nameEn: string;
  role: string;
  preferredRanks: number[];
  spriteFolder: string;
  spriteBaseName: string;
  baseStats: {
    maxHp: number;
    atk: number;
    prot: number;
    speed: number;
    acc: number;
    critRate: number;
    critDmg: number;
  };
  /** Odd-level growth (LV.3, 5, ..., 19) so leveling always feels rewarding */
  levelGrowth: {
    hpPerOddLv: number;
    atkPerOddLv: number;
    protPer4Lv?: number;
    healBonusPerOddLv?: number;
  };
  accentColor: string;
}

export interface AscendancyNodeDef {
  id: string;
  ascendancyId: AscendancyId;
  name: string;
  nameEn: string;
  kind: 'small' | 'notable' | 'keystone' | 'unique_skill';
  description: string;
  parentNodeId?: string;
  grantsSkillId?: string;
  treePos: { x: number; y: number };
  statBonuses?: {
    maxHpPct?: number;
    atkPct?: number;
    protFlat?: number;
    speedFlat?: number;
    accFlat?: number;
    critRateFlat?: number;
    critDmgFlat?: number;
    allElemDmgPct?: number;
    fireDmgPct?: number;
    waterDmgPct?: number;
    iceDmgPct?: number;
    lightningDmgPct?: number;
    radiantDmgPct?: number;
    poisonDmgPct?: number;
    reactionDmgPct?: number;
    healBonusPct?: number;
    allResFlat?: number;
    deathblowResFlat?: number;
  };
}

export interface AscendancyDef {
  id: AscendancyId;
  classId: ClassId;
  name: string;
  nameEn: string;
  tagline: string;
  accentColor: string;
  summary: string;
  nodes: AscendancyNodeDef[];
}

export interface SkillDef {
  id: string;
  classId: ClassId;
  name: string;
  nameEn: string;
  description: string;
  kind: 'basic' | 'active' | 'ultimate';
  element: ElementType;
  vfxKey?: string;
  launchRanks: number[];
  targetScope: TargetScope;
  targetRanks?: number[];
  cooldown: number;
  multiplier: number;
  accuracy: number;
  critMod?: number;
  hitCount?: number;
  isHeal?: boolean;
  push?: number;
  pushChance?: number;
  pull?: number;
  pullChance?: number;
  applyAura?: ElementAura;
  burnDotTurns?: number;
  burnDotMultiplier?: number;
  tauntTurns?: number;
  guardAllyTurns?: number;
  selfForward?: number;
  selfBack?: number;
  rank1BonusMult?: number;
  shieldAllRatio?: number;
  selfShieldRatio?: number;
  riposteTurns?: number;
  chaserTurns?: number;
  applyExposedTurns?: number;
  applyBrandTurns?: number;
  applyBleedTurns?: number;
  applyBleedMult?: number;
  applyMarkTurns?: number;
  markBonusCritDmg?: number;
  applyStealthTurns?: number;
  stealthBonusMult?: number;
  stealthArmorPenPct?: number;
  opportunistBonusPct?: number;
  lowHpTargetMult?: number;
  debuffScalingPct?: number;
  applyPoisonStacks?: number;
  detonatePoison?: boolean;
  applyCurseTurns?: number;
  extendDotTurns?: number;
  selfHpCostPct?: number;
  armorPenPct?: number;
  lifestealPct?: number;
  detonateBleed?: boolean;
  missingHpBonusCapPct?: number;
  placeTrapKind?: 'snare' | 'fire' | 'ice' | 'lightning';
  placeTrapAll?: boolean;
  shuffleEnemies?: boolean;
  guaranteedHit?: boolean;
  guaranteedCritHighHpPct?: number;
  speedDebuffFlat?: number;
  speedDebuffTurns?: number;
  applyReflectIceTurns?: number;
  extendAuraTurns?: number;
  spreadAura?: boolean;
  chainAdjacent?: boolean;
  triageThresholdPct?: number;
  triageBonusPct?: number;
  pullTurnNext?: boolean;
  cleanseAllyAura?: boolean;
  cleanseSelfAura?: boolean;
  healLowestAllyRatio?: number;
  debuffEnemyAllRes?: number;
  debuffEnemyTurns?: number;
  summonKind?: 'ember_golem' | 'tide_sprite';
  detonateSummon?: boolean;
  vengeanceDamageBonusRatio?: number;
  swapAndShieldRatio?: number;
  prismaticAutoReact?: boolean;
  isRadiantSanctuary?: boolean;
  blinkAndStealth?: boolean;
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
  ascendancyId?: AscendancyId;
  ascendancyNodeId?: string;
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
  dodgeFlat?: number;
  allResFlat?: number;
  healBonusPct?: number;
  taunt?: boolean;
  guardedByHeroId?: string;
  reflectIce?: boolean;
  regenRatio?: number;
  radiantWard?: boolean;
  isDebuff?: boolean;
}

export interface BurnEffect {
  turns: number;
  damage: number;
  sourceName: string;
}

export interface DotEffect {
  turns: number;
  damage: number;
  sourceName: string;
}

export interface PoisonStack {
  turns: number;
  damage: number;
  sourceName: string;
}

export interface CombatTrap {
  id: string;
  ownerHeroId: string;
  ownerName: string;
  rank: number; // Enemy side rank 1-4
  kind: 'snare' | 'fire' | 'ice' | 'lightning';
  multiplier: number;
  atkSnapshot: number;
  turns: number;
  armedRound: number;
}

export interface Hero {
  id: string;
  name: string;
  primaryClassId: ClassId;
  secondaryClassId: ClassId | null;
  ascendancyId: AscendancyId | null;
  ascendancyPoints: number;
  ascendancyNodes: string[];
  backgroundId: HeroBackgroundId;
  /** Legacy migration field only — unused for stats in V1.0 */
  rarity?: LegacyHeroRarity;
  traits: HeroTraitId[];
  level: number;
  exp: number;
  skillPoints: number;
  skillLevels: Record<string, number>;
  equippedActiveIds: string[]; // Up to 4 active/basic skills
  equippedUltimateId: string | null; // Up to 1 ultimate
  equipment: Record<EquipmentSlot, EquipmentItem | null>;
  status: 'alive' | 'dead_in_temple';
  deathCount: number;
}

export interface RecruitCandidate {
  id: string;
  name: string;
  classId: ClassId;
  backgroundId: HeroBackgroundId;
  traits: HeroTraitId[];
  cost: number;
}

export interface ForgeShopOffer {
  id: string;
  item: EquipmentItem;
  price: number;
}

export interface CombatSummon {
  id: string;
  ownerHeroId: string;
  ownerName: string;
  kind: 'ember_golem' | 'tide_sprite';
  name: string;
  element: ElementAura;
  hp: number;
  maxHp: number;
  atk: number;
  prot: number;
  critRate: number;
  critDmg: number;
  elemDmgPct: number;
  soakFrontlinePct?: number;
}

export type BiomeId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type SinBossId =
  | 'asmodeus'
  | 'beelzebub'
  | 'mammon'
  | 'satan'
  | 'leviathan'
  | 'belphegor'
  | 'lucifer';

export interface CombatUnit {
  id: string;
  sourceId: string;
  name: string;
  side: 'hero' | 'enemy';
  classId?: ClassId;
  backgroundId?: HeroBackgroundId;
  traits?: HeroTraitId[];
  artifactId?: string | null;
  ascendancyId?: AscendancyId | null;
  ascendancyNodes?: string[];
  equippedActiveIds?: string[];
  equippedUltimateId?: string | null;
  monsterId?: string;
  isBossOrMiniBoss?: boolean;
  sinBossId?: SinBossId;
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
  iceDmgPct: number;
  lightningDmgPct: number;
  radiantDmgPct: number;
  poisonDmgPct: number;
  reactionDmgPct: number;
  healBonusPct: number;
  healReceivedPct: number;
  deathblowResBonus: number;
  fireRes: number;
  waterRes: number;
  iceRes: number;
  lightningRes: number;
  deathblowResPenalty: number;
  isDeathsDoor: boolean;
  isDead: boolean;
  ultimateGauge: number;
  cooldowns: Record<string, number>;
  aura: { element: ElementAura; turns: number } | null;
  burn: BurnEffect | null;
  shock?: DotEffect | null;
  bleed?: DotEffect | null;
  poisonStacks?: PoisonStack[];
  riposteTurns?: number;
  chaserTurns?: number;
  chaserTriggersThisRound?: number;
  markTurns?: number;
  markSourceHeroId?: string;
  stealthTurns?: number;
  stealthAttacksLeft?: number;
  curseTurns?: number;
  healCutTurns?: number;
  healCutPct?: number;
  soulLinkTurns?: number;
  shackleTurns?: number;
  shackleSlot?: MainEquipmentSlot | null;
  shackleAtkPenalty?: number;
  shackleProtPenalty?: number;
  exposedTurns?: number;
  brandTurns?: number;
  frozenTurns?: number;
  freezeImmuneTurns?: number;
  damageTakenSinceLastTurn?: number;
  movedThisRound?: boolean;
  movedLastRound?: boolean;
  displacedThisRound?: boolean;
  aegisOathUsed?: boolean;
  saintWardUsed?: boolean;
  artifactReviveUsed?: boolean;
  lingeringAuraUsedRound?: number;
  sinPhase?: number;
  gluttonyStacks?: number;
  tollMitigatedRound?: number;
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
  pull?: number;
  pullChance?: number;
  tauntTurns?: number;
  protFlat?: number;
  selfShieldRatio?: number;
  applySoulLinkTurns?: number;
  debuffAccFlat?: number;
  debuffAllRes?: number;
  devourBuffs?: boolean;
  applyPoisonStacks?: number;
  applyHealCutTurns?: number;
  applyHealCutPct?: number;
  applyShackleTurns?: number;
  applyAvaricePactTurns?: number;
  goldenTollScale?: boolean;
  sinPhaseOnly?: number;
}

export interface MonsterDef {
  id: string;
  name: string;
  nameEn: string;
  biome: BiomeId;
  isMiniBoss?: boolean;
  isBoss?: boolean;
  sinBossId?: SinBossId;
  sinTitle?: string;
  artifactId?: string;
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
    iceRes?: number;
    lightningRes?: number;
  };
  expReward: number;
  goldReward: number;
  skills: MonsterSkillDef[];
}

export interface CombatEventFX {
  id: string;
  actorId: string;
  targetIds: string[];
  kind:
    | 'hit'
    | 'crit'
    | 'dodge'
    | 'heal'
    | 'buff'
    | 'vaporize'
    | 'melt'
    | 'freeze'
    | 'overload'
    | 'electro_charged'
    | 'superconduct'
    | 'riposte'
    | 'chaser'
    | 'trap'
    | 'poison'
    | 'bleed'
    | 'summon'
    | 'sin_skill'
    | 'deaths_door'
    | 'death'
    | 'push';
  element: ElementType;
  vfxKey?: string;
  valueText?: string;
}

export interface CombatState {
  floor: number;
  biome: BiomeId;
  round: number;
  heroes: CombatUnit[];
  enemies: CombatUnit[];
  summons: CombatSummon[];
  traps: CombatTrap[];
  turnOrder: string[];
  activeUnitIndex: number;
  logs: string[];
  status: 'ongoing' | 'victory' | 'defeat' | 'fled';
  lastFx: CombatEventFX | null;
  runGoldSnapshot?: number;
  mammonTollPaidRound?: number;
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
  minFloor?: number;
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
  startCheckpoint: number;
  currentFloor: number;
  phase:
    | 'combat'
    | 'event'
    | 'post_room'
    | 'checkpoint_choice'
    | 'party_wipe'
    | 'victory_v1'
    | 'victory_v2';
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
  resistPotionsLeft: number;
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
  resistPotionsOwned: number;
  unlockedCheckpoint: number; // 1, 5, 10, 15, 20, 25, 30, 35, 40, 45
  highestFloorCleared: number; // 0..100
  v1Cleared: boolean; // True once Floor 50 (Mammon) is defeated
  v2Cleared?: boolean; // True once Floor 100 (Lucifer) is defeated
  claimedBossArtifacts: Record<string, boolean>; // bossId -> true (one-time drop!)
  relicVault: string[]; // artifactId[] registered once brought back to town
  roster: Hero[];
  partyIds: string[];
  recruitBoard: RecruitCandidate[];
  forgeShop: ForgeShopOffer[];
  stash: EquipmentItem[];
  activeRun: ActiveRunState | null;
  townNotice: string | null;
}
