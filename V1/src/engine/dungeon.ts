import { createArtifactEquipmentItem, getArtifactByBossId } from '../data/artifacts';
import { ROOM_EVENTS } from '../data/events';
import {
  CHECKPOINT_FLOORS,
  getBiomeForFloor,
  MAX_DUNGEON_FLOOR,
  MONSTERS,
} from '../data/monsters';
import type { ActiveRunState, EquipmentItem, GameState, Hero } from '../types/game';
import { applyPotionInCombat, applyResistPotionInCombat, buildCombatState } from './combat';
import { canEquipItem, generateEquipment } from './items';
import { defaultRng, pickRandom, randInt, type RngFn } from './rng';
import { applyExpToHero, clamp, computeHeroStats, getPartyGoldBonusPct } from './stats';
import { generateForgeShop, generateRecruitBoard } from './town';

export const MAMMON_TOLL_GOLD_COST = 100;

export function getUnlockedCheckpoints(unlockedCheckpoint: number): number[] {
  return CHECKPOINT_FLOORS.filter((cp) => cp <= unlockedCheckpoint);
}

export function getBossIdForFloor(floor: number): string | null {
  switch (floor) {
    case 5:
      return 'flame_goblin_knight';
    case 10:
      return 'ancient_vine_lord';
    case 15:
      return 'glacier_warden';
    case 20:
      return 'abyssal_lich';
    case 25:
      return 'phantom_conductor';
    case 30:
      return 'sin_asmodeus';
    case 35:
      return 'rot_butcher';
    case 40:
      return 'sin_beelzebub';
    case 45:
      return 'vault_archon';
    case 50:
      return 'sin_mammon';
    case 55:
      return 'wrath_warden';
    case 60:
      return 'sin_satan';
    case 65:
    case 70:
      return 'abyssal_reflector';
    case 75:
      return 'sin_leviathan';
    case 80:
      return 'somnus_knight';
    case 85:
      return 'sin_belphegor';
    case 90:
    case 95:
      return 'fallen_seraph';
    case 100:
      return 'sin_lucifer';
    default:
      return null;
  }
}

export function pickEncounterMonsters(floor: number, rng: RngFn = defaultRng): string[] {
  switch (floor) {
    case 5:
      return ['flame_goblin_knight', 'water_slime', 'ember_imp', 'goblin_archer'];
    case 10:
      return ['ancient_vine_lord', 'water_slime', 'ember_imp'];
    case 15:
      return ['glacier_warden', 'frost_skeleton', 'cryo_wraith', 'crypt_necromancer'];
    case 20:
      return ['abyssal_lich', 'frost_skeleton', 'cryo_wraith'];
    case 25:
      return ['phantom_conductor', 'masked_duelist', 'velvet_siren', 'crimson_puppeteer'];
    case 30:
      return ['sin_asmodeus', 'velvet_siren', 'crimson_puppeteer'];
    case 35:
      return ['rot_butcher', 'bloat_fiend', 'plague_swarm', 'bile_spitter'];
    case 40:
      return ['sin_beelzebub', 'plague_swarm', 'bile_spitter'];
    case 45:
      return ['vault_archon', 'gilded_automaton', 'tax_collector_imp', 'avarice_mage'];
    case 50:
      return ['sin_mammon', 'tax_collector_imp', 'avarice_mage'];
    case 55:
      return ['wrath_warden', 'cinder_berserker', 'magma_hound'];
    case 60:
      return ['sin_satan', 'cinder_berserker', 'magma_hound'];
    case 65:
    case 70:
      return ['abyssal_reflector', 'mirror_stalker', 'envious_wisp'];
    case 75:
      return ['sin_leviathan', 'mirror_stalker', 'envious_wisp'];
    case 80:
      return ['somnus_knight', 'sloth_automaton', 'dream_weaver'];
    case 85:
      return ['sin_belphegor', 'sloth_automaton', 'dream_weaver'];
    case 90:
    case 95:
      return ['fallen_seraph', 'seraph_sentinel', 'gilded_zealot'];
    case 100:
      return ['sin_lucifer', 'seraph_sentinel', 'gilded_zealot'];
  }

  const biome = getBiomeForFloor(floor);
  let eligible = Object.values(MONSTERS).filter(
    (m) => !m.isBoss && !m.isMiniBoss && m.biome === biome && floor >= m.minFloor && floor <= m.maxFloor
  );
  if (eligible.length === 0) {
    eligible = Object.values(MONSTERS).filter((m) => !m.isBoss && !m.isMiniBoss && m.biome === biome);
  }
  const frontPool = eligible.filter((m) => m.preferredRanks.some((r) => r <= 2));
  const backPool = eligible.filter((m) => m.preferredRanks.some((r) => r >= 3));

  const count = floor === 1 ? 3 : floor <= 4 ? randInt(3, 4, rng) : 4;
  const chosen: string[] = [];

  for (let i = 0; i < count; i++) {
    if (i < Math.ceil(count / 2) && frontPool.length > 0) {
      chosen.push(pickRandom(frontPool, rng).id);
    } else if (backPool.length > 0) {
      chosen.push(pickRandom(backPool, rng).id);
    } else {
      chosen.push(pickRandom(eligible, rng).id);
    }
  }
  return chosen;
}

export function enterFloor(
  state: GameState,
  rawFloor: number,
  options: { rng?: RngFn; forceRoomType?: 'combat' | 'event' } = {}
): GameState {
  const rng = options.rng ?? defaultRng;
  const run = state.activeRun;
  if (!run) return state;

  const floor = clamp(rawFloor, 1, MAX_DUNGEON_FLOOR);

  const partyHeroes = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => Boolean(h));

  const isMilestone = floor % 5 === 0;
  const shouldBeEvent =
    !isMilestone &&
    floor > 1 &&
    (options.forceRoomType === 'event' ||
      (options.forceRoomType !== 'combat' && rng() < 0.28));

  if (shouldBeEvent) {
    const eligibleEvents = ROOM_EVENTS.filter((e) => !e.minFloor || floor >= e.minFloor);
    const eventDef = pickRandom(eligibleEvents.length > 0 ? eligibleEvents : ROOM_EVENTS, rng);
    return {
      ...state,
      activeRun: {
        ...run,
        currentFloor: floor,
        phase: 'event',
        combat: null,
        currentEvent: eventDef,
        lastEventResult: null,
        lastRoomSummary: null,
        recentDrops: [],
      },
    };
  }

  const monsterIds = pickEncounterMonsters(floor, rng);
  const combat = buildCombatState(floor, partyHeroes, run.heroSnapshots, monsterIds, rng, {
    runGoldSnapshot: run.bag.gold,
  });

  return {
    ...state,
    activeRun: {
      ...run,
      currentFloor: floor,
      phase: 'combat',
      combat,
      currentEvent: null,
      lastEventResult: null,
      lastRoomSummary: null,
      recentDrops: [],
    },
  };
}

export function startDungeonRun(
  state: GameState,
  startCheckpoint: number,
  rng: RngFn = defaultRng
): GameState {
  if (
    !CHECKPOINT_FLOORS.includes(startCheckpoint as (typeof CHECKPOINT_FLOORS)[number]) ||
    startCheckpoint > state.unlockedCheckpoint
  ) {
    return { ...state, townNotice: `ยังไม่ปลดล็อก Checkpoint ชั้น ${startCheckpoint}` };
  }

  const livingParty = state.partyIds
    .map((id) => state.roster.find((h) => h.id === id && h.status === 'alive'))
    .filter((h): h is Hero => Boolean(h));

  if (livingParty.length === 0) {
    return { ...state, townNotice: 'กรุณาจัดปาร์ตี้อย่างน้อย 1 คนก่อนลงดันเจี้ยน' };
  }

  const heroSnapshots: ActiveRunState['heroSnapshots'] = {};
  for (const hero of livingParty) {
    const stats = computeHeroStats(hero);
    heroSnapshots[hero.id] = {
      hp: stats.maxHp,
      ultimateGauge: 0,
      isDead: false,
      isDeathsDoor: false,
      expGained: 0,
    };
  }

  const potionsTaken = Math.min(3, state.potionsOwned);
  const resistPotionsTaken = Math.min(3, state.resistPotionsOwned ?? 0);

  const nextRun: ActiveRunState = {
    startCheckpoint,
    currentFloor: startCheckpoint,
    phase: 'combat',
    partyHeroIds: livingParty.map((h) => h.id),
    heroSnapshots,
    potionsLeft: potionsTaken,
    resistPotionsLeft: resistPotionsTaken,
    elementBuffFloorsLeft: 0,
    bag: {
      gold: 0,
      shards: 0,
      phoenixTears: 0,
      items: [],
      expEarned: 0,
    },
    combat: null,
    currentEvent: null,
    lastEventResult: null,
    lastRoomSummary: null,
    recentDrops: [],
  };

  return enterFloor(
    {
      ...state,
      potionsOwned: state.potionsOwned - potionsTaken,
      resistPotionsOwned: (state.resistPotionsOwned ?? 0) - resistPotionsTaken,
      activeRun: nextRun,
      townNotice: null,
    },
    startCheckpoint,
    { rng, forceRoomType: 'combat' }
  );
}

export function resolveCombatAftermath(state: GameState, rng: RngFn = defaultRng): GameState {
  const run = state.activeRun;
  if (!run || !run.combat) return state;

  const combat = run.combat;
  if (combat.status === 'ongoing') return state;

  const nextSnapshots = { ...run.heroSnapshots };
  for (const hUnit of combat.heroes) {
    const prev = nextSnapshots[hUnit.sourceId] ?? {
      hp: hUnit.hp,
      ultimateGauge: 0,
      isDead: false,
      isDeathsDoor: false,
      expGained: 0,
    };
    nextSnapshots[hUnit.sourceId] = {
      ...prev,
      hp: hUnit.isDead ? 0 : Math.max(1, hUnit.hp),
      ultimateGauge: hUnit.isDead ? 0 : hUnit.ultimateGauge,
      isDead: hUnit.isDead,
      isDeathsDoor: false,
    };
  }

  if (combat.status === 'defeat') {
    return {
      ...state,
      activeRun: {
        ...run,
        heroSnapshots: nextSnapshots,
        phase: 'party_wipe',
        recentDrops: [],
        lastRoomSummary: 'ปาร์ตี้ถูกกำจัดทั้งหมด! อุปกรณ์ทั้งหมดและตัวละครชุดนี้สูญหายถาวร',
      },
    };
  }

  if (combat.status === 'fled') {
    return retreatFromDungeon({
      ...state,
      activeRun: {
        ...run,
        heroSnapshots: nextSnapshots,
      },
    });
  }

  const livingHeroes = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => h !== undefined && !nextSnapshots[h.id]?.isDead);

  let baseGoldGain = 0;
  let expGain = 0;
  for (const e of combat.enemies) {
    const def = e.monsterId ? MONSTERS[e.monsterId] : undefined;
    if (def) {
      baseGoldGain += def.goldReward;
      expGain += def.expReward;
    }
  }
  const goldBonusPct = getPartyGoldBonusPct(livingHeroes);
  let goldGain = Math.round(baseGoldGain * (1 + goldBonusPct / 100));
  const isBossFloor = run.currentFloor % 5 === 0;
  let shardsGain = isBossFloor
    ? 4 + Math.floor(run.currentFloor / 5)
    : randInt(1, 2 + Math.floor(run.currentFloor / 15), rng);

  const droppedItems: EquipmentItem[] = [];
  const classHint =
    livingHeroes.length > 0 ? pickRandom(livingHeroes, rng).primaryClassId : undefined;

  let nextClaimedArtifacts = { ...(state.claimedBossArtifacts ?? {}) };
  let artifactDropNote = '';

  const bossId = getBossIdForFloor(run.currentFloor);
  if (isBossFloor && bossId) {
    droppedItems.push(generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng }));

    // One-Time Boss Artifact drop check!
    const artifactDef = getArtifactByBossId(bossId);
    if (artifactDef && !nextClaimedArtifacts[bossId]) {
      const relicItem = createArtifactEquipmentItem(artifactDef.id);
      if (relicItem) {
        droppedItems.unshift(relicItem);
        nextClaimedArtifacts[bossId] = true;
        artifactDropNote = `🏆 ดรอป Boss Artifact (ครั้งเดียวต่อเซฟ!): [${artifactDef.name}] — ${artifactDef.uniqueEffectSummary}`;
      }
    } else if (artifactDef) {
      // Repeat boss kill -> bonus farm rewards instead of duplicate artifact!
      const repeatGold = 120 + run.currentFloor * 10;
      const repeatShards = 4 + Math.floor(run.currentFloor / 10);
      goldGain += repeatGold;
      shardsGain += repeatShards;
      artifactDropNote = `✨ เคยเก็บ [${artifactDef.name}] แล้ว — เปลี่ยนเป็นรางวัลฟาร์มแทน (+${repeatGold} ทอง, +${repeatShards} หินตีบวก)`;
    }
  } else {
    droppedItems.push(generateEquipment(run.currentFloor, { classHint, rng }));
  }

  let phoenixTearsGain = 0;
  if (run.currentFloor % 10 === 0 || run.currentFloor === 5) {
    phoenixTearsGain = 1;
  }

  const levelUpNotes: string[] = [];
  const traitExpNotes: string[] = [];
  const updatedRoster = state.roster.map((hero) => {
    const snap = nextSnapshots[hero.id];
    if (!run.partyHeroIds.includes(hero.id) || !snap || snap.isDead) return hero;
    const { hero: nextHero, leveledUp, effectiveExp, ascendancyPointsGained } = applyExpToHero(
      hero,
      expGain
    );
    nextSnapshots[hero.id] = {
      ...snap,
      expGained: snap.expGained + effectiveExp,
    };
    if (effectiveExp !== expGain) {
      traitExpNotes.push(`${hero.name} ได้ ${effectiveExp} EXP`);
    }
    if (leveledUp > 0) {
      levelUpNotes.push(
        `${hero.name} อัปเป็น LV.${nextHero.level} (+${leveledUp} SP${
          ascendancyPointsGained > 0 ? `, +${ascendancyPointsGained} แต้มคลาสย่อย!` : ''
        })`
      );
    }
    return nextHero;
  });

  const nextBag = {
    gold: run.bag.gold + goldGain,
    shards: run.bag.shards + shardsGain,
    phoenixTears: run.bag.phoenixTears + phoenixTearsGain,
    items: [...run.bag.items, ...droppedItems],
    expEarned: run.bag.expEarned + expGain,
  };

  for (const h of livingHeroes) {
    const stats = computeHeroStats(h);
    const snap = nextSnapshots[h.id];
    if (snap && !snap.isDead) {
      const breather = Math.max(4, Math.round(stats.maxHp * 0.12));
      nextSnapshots[h.id] = {
        ...snap,
        hp: clamp(snap.hp + breather, 1, stats.maxHp),
      };
    }
  }

  const deadCount = Object.values(nextSnapshots).filter((s) => s.isDead).length;
  const rewardSummary = [
    `ชนะชั้นที่ ${run.currentFloor}! ได้รับ +${goldGain} ทอง${
      goldBonusPct > 0 ? ` (โบนัส +${goldBonusPct}%)` : ''
    }, +${shardsGain} หินตีบวก, พื้นฐาน +${expGain} EXP (พักหายใจ +12% HP)`,
    artifactDropNote,
    traitExpNotes.length > 0 ? `ผลจากปูมหลัง/นิสัย EXP: ${traitExpNotes.join(', ')}` : '',
    droppedItems.length > 0 ? `ดรอปอุปกรณ์: ${droppedItems.map((i) => i.name).join(', ')}` : '',
    phoenixTearsGain > 0 ? `ได้รับไอเทมหายาก: หยดน้ำตาฟีนิกซ์ +${phoenixTearsGain}!` : '',
    levelUpNotes.length > 0 ? levelUpNotes.join(' | ') : '',
    deadCount > 0
      ? `⚠️ มีเพื่อนเสียชีวิต ${deadCount} คน — เลือกฝืนลุยต่อ หรือถอยกลับเมืองเพื่อรักษาของและนำไปชุบชีวิต`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const nextElementBuff = Math.max(0, run.elementBuffFloorsLeft - 1);
  const nextHighest = Math.max(state.highestFloorCleared, run.currentFloor);

  // ★ Floor 100 cleared (Lucifer, 7th Sin Boss) -> V2.0 Grand Finale Victory!
  if (run.currentFloor >= MAX_DUNGEON_FLOOR) {
    return {
      ...state,
      roster: updatedRoster,
      claimedBossArtifacts: nextClaimedArtifacts,
      unlockedCheckpoint: Math.max(state.unlockedCheckpoint, 95),
      highestFloorCleared: MAX_DUNGEON_FLOOR,
      v1Cleared: true,
      v2Cleared: true,
      activeRun: {
        ...run,
        heroSnapshots: nextSnapshots,
        bag: nextBag,
        elementBuffFloorsLeft: nextElementBuff,
        phase: 'victory_v2',
        combat: null,
        recentDrops: droppedItems,
        lastRoomSummary: rewardSummary,
      },
    };
  }

  // ★ Floor 50 cleared (Mammon, 3rd Sin Boss) -> V1.0 Milestone + Unlocks Checkpoint 50 & Floors 51-100!
  if (run.currentFloor === 50) {
    return {
      ...state,
      roster: updatedRoster,
      claimedBossArtifacts: nextClaimedArtifacts,
      unlockedCheckpoint: Math.max(state.unlockedCheckpoint, 50),
      highestFloorCleared: nextHighest,
      v1Cleared: true,
      activeRun: {
        ...run,
        heroSnapshots: nextSnapshots,
        bag: nextBag,
        elementBuffFloorsLeft: nextElementBuff,
        phase: 'victory_v1',
        combat: null,
        recentDrops: droppedItems,
        lastRoomSummary: rewardSummary,
      },
    };
  }

  // Every 5th floor (5, 10, 15, 20, 25, 30, 35, 40, 45) unlocks Checkpoint!
  if (isBossFloor) {
    const nextUnlocked = Math.max(state.unlockedCheckpoint, run.currentFloor);
    return {
      ...state,
      roster: updatedRoster,
      claimedBossArtifacts: nextClaimedArtifacts,
      unlockedCheckpoint: nextUnlocked,
      highestFloorCleared: nextHighest,
      activeRun: {
        ...run,
        heroSnapshots: nextSnapshots,
        bag: nextBag,
        elementBuffFloorsLeft: nextElementBuff,
        phase: 'checkpoint_choice',
        combat: null,
        recentDrops: droppedItems,
        lastRoomSummary: rewardSummary,
      },
    };
  }

  return {
    ...state,
    roster: updatedRoster,
    claimedBossArtifacts: nextClaimedArtifacts,
    highestFloorCleared: nextHighest,
    activeRun: {
      ...run,
      heroSnapshots: nextSnapshots,
      bag: nextBag,
      elementBuffFloorsLeft: nextElementBuff,
      phase: 'post_room',
      combat: null,
      recentDrops: droppedItems,
      lastRoomSummary: rewardSummary,
    },
  };
}

export function payMammonTollInCombat(state: GameState): GameState {
  const run = state.activeRun;
  if (!run || !run.combat || run.combat.status !== 'ongoing') return state;
  const hasMammon = run.combat.enemies.some((e) => !e.isDead && e.sinBossId === 'mammon');
  if (!hasMammon) return state;
  if (run.combat.mammonTollPaidRound === run.combat.round) return state;

  // Prefer spending from Run Bag gold first, then town gold if needed
  let nextBagGold = run.bag.gold;
  let nextTownGold = state.gold;
  if (nextBagGold >= MAMMON_TOLL_GOLD_COST) {
    nextBagGold -= MAMMON_TOLL_GOLD_COST;
  } else if (nextBagGold + nextTownGold >= MAMMON_TOLL_GOLD_COST) {
    const rem = MAMMON_TOLL_GOLD_COST - nextBagGold;
    nextBagGold = 0;
    nextTownGold -= rem;
  } else {
    return state;
  }

  return {
    ...state,
    gold: nextTownGold,
    activeRun: {
      ...run,
      bag: {
        ...run.bag,
        gold: nextBagGold,
      },
      combat: {
        ...run.combat,
        runGoldSnapshot: nextBagGold,
        mammonTollPaidRound: run.combat.round,
        logs: [
          `💰 ปาร์ตี้ยอมจ่ายภาษีให้แมมมอน -${MAMMON_TOLL_GOLD_COST} ทอง! ท่า [Golden Toll] ของแมมมอนในรอบนี้เบาลง 40% และไม่ได้โบนัสความโลภ!`,
          ...run.combat.logs,
        ].slice(0, 60),
      },
    },
  };
}

export function reorderRunPartyRank(
  state: GameState,
  heroId: string,
  direction: 'front' | 'back'
): GameState {
  const run = state.activeRun;
  if (!run || (run.phase !== 'post_room' && run.phase !== 'checkpoint_choice')) return state;

  const idx = run.partyHeroIds.indexOf(heroId);
  if (idx === -1) return state;
  const targetIdx = direction === 'front' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= run.partyHeroIds.length) return state;

  const nextRunParty = [...run.partyHeroIds];
  const temp = nextRunParty[idx];
  nextRunParty[idx] = nextRunParty[targetIdx];
  nextRunParty[targetIdx] = temp;

  return {
    ...state,
    partyIds: nextRunParty,
    activeRun: {
      ...run,
      partyHeroIds: nextRunParty,
    },
  };
}

export function equipRunBagItem(
  state: GameState,
  heroId: string,
  itemId: string
): GameState {
  const run = state.activeRun;
  if (!run || (run.phase !== 'post_room' && run.phase !== 'checkpoint_choice')) {
    return state;
  }

  const snap = run.heroSnapshots[heroId];
  if (!snap || snap.isDead || !run.partyHeroIds.includes(heroId)) {
    return state;
  }

  const hero = state.roster.find((h) => h.id === heroId);
  const item = run.bag.items.find((i) => i.id === itemId);
  if (!hero || !item) return state;

  if (!canEquipItem(hero.primaryClassId, item)) {
    return state;
  }

  const previousItem = hero.equipment[item.slot];
  const updatedHero: Hero = {
    ...hero,
    equipment: {
      ...hero.equipment,
      [item.slot]: item,
    },
  };
  const newStats = computeHeroStats(updatedHero);

  // Preserve absolute HP clamped to new maxHp (and preserve 0 HP at Death's Door)
  // so swapping +HP gear back and forth cannot be exploited as free healing.
  const adjustedHp =
    snap.hp <= 0 || snap.isDeathsDoor ? 0 : clamp(snap.hp, 1, newStats.maxHp);

  const nextBagItems = run.bag.items.filter((i) => i.id !== itemId);
  if (previousItem) {
    nextBagItems.push(previousItem);
  }

  const nextRecentDrops = run.recentDrops.filter((i) => i.id !== itemId);

  return {
    ...state,
    roster: state.roster.map((h) => (h.id === heroId ? updatedHero : h)),
    activeRun: {
      ...run,
      heroSnapshots: {
        ...run.heroSnapshots,
        [heroId]: {
          ...snap,
          hp: adjustedHp,
        },
      },
      bag: {
        ...run.bag,
        items: nextBagItems,
      },
      recentDrops: nextRecentDrops,
      lastRoomSummary: `${run.lastRoomSummary ? `${run.lastRoomSummary}\n` : ''}🎒 ${hero.name} สวมใส่ [${item.name}] ทันที!${
        previousItem ? ` (เก็บ ${previousItem.name} ลงกระเป๋า)` : ''
      }`,
    },
  };
}

export function resolveRoomEventChoice(
  state: GameState,
  choiceId: string,
  rng: RngFn = defaultRng
): GameState {
  const run = state.activeRun;
  if (!run || run.phase !== 'event' || !run.currentEvent) return state;

  const eventId = run.currentEvent.id;
  const nextSnapshots = { ...run.heroSnapshots };
  let potionsLeft = run.potionsLeft;
  let resistPotionsLeft = run.resistPotionsLeft;
  let elementBuffFloorsLeft = run.elementBuffFloorsLeft;
  let nextBag = { ...run.bag, items: [...run.bag.items] };
  let recentDrops: EquipmentItem[] = [];
  let summary = '';

  const livingParty = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => h !== undefined && !nextSnapshots[h.id]?.isDead);

  const hasClass = (cls: Hero['primaryClassId']) =>
    livingParty.some((h) => h.primaryClassId === cls);

  if (eventId === 'healing_spring') {
    if (choiceId === 'drink') {
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: clamp(snap.hp + Math.round(stats.maxHp * 0.45), 1, stats.maxHp),
        };
      }
      summary = 'ดื่มน้ำจากน้ำพุแห่งแสง ฟื้นฟู HP ทั้งทีม 45%!';
    } else if (choiceId === 'bottle') {
      potionsLeft = Math.min(3, potionsLeft + 1);
      summary = 'กรอกน้ำพุศักดิ์สิทธิ์เป็นโพชันฟื้นฟูฉุกเฉิน +1 ขวด!';
    } else if (choiceId === 'bless' && hasClass('healer')) {
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: clamp(snap.hp + Math.round(stats.maxHp * 0.75), 1, stats.maxHp),
          ultimateGauge: clamp(snap.ultimateGauge + 30, 0, 100),
        };
      }
      summary = 'นักบวชอวยพรน้ำพุศักดิ์สิทธิ์! ฟื้นฟู HP ทั้งทีม 75% และเติม Ultimate +30%!';
    }
  } else if (eventId === 'mysterious_chest') {
    if (choiceId === 'disarm' && hasClass('rogue')) {
      const rarity = rng() < 0.55 ? 'epic' : 'rare';
      const item = generateEquipment(run.currentFloor, { forcedRarity: rarity, rng });
      const goldFound = 55 + run.currentFloor * 8;
      nextBag = {
        ...nextBag,
        gold: nextBag.gold + goldFound,
        items: [...nextBag.items, item],
      };
      recentDrops = [item];
      summary = `🗡️ โจรปลดกับดักและไขล็อกสำเร็จ 100%! พบ ${item.name} (${rarity.toUpperCase()}) และ +${goldFound} ทอง`;
    } else if (choiceId === 'open') {
      if (rng() < 0.65) {
        const rarity = rng() < 0.45 ? 'epic' : 'rare';
        const item = generateEquipment(run.currentFloor, { forcedRarity: rarity, rng });
        const goldFound = 40 + run.currentFloor * 6;
        nextBag = {
          ...nextBag,
          gold: nextBag.gold + goldFound,
          items: [...nextBag.items, item],
        };
        recentDrops = [item];
        summary = `เปิดหีบสำเร็จ! พบ ${item.name} (${rarity.toUpperCase()}) และ +${goldFound} ทอง`;
      } else {
        for (const h of livingParty) {
          const stats = computeHeroStats(h);
          const snap = nextSnapshots[h.id];
          nextSnapshots[h.id] = {
            ...snap,
            hp: Math.max(1, snap.hp - Math.round(stats.maxHp * 0.15)),
          };
        }
        summary = '💥 กับดักไฟทำงาน! ทุกคนในปาร์ตี้ได้รับความเสียหาย 15% Max HP';
      }
    } else {
      summary = 'ปล่อยหีบต้องสงสัยผ่านไปอย่างปลอดภัย';
    }
  } else if (eventId === 'elemental_shrine') {
    if (choiceId === 'channel' && hasClass('mage')) {
      elementBuffFloorsLeft = 4;
      for (const h of livingParty) {
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = { ...snap, ultimateGauge: clamp(snap.ultimateGauge + 20, 0, 100) };
      }
      summary = '✨ นักเวทสกัดพลังธาตุอย่างปลอดภัย! ได้บัฟ +25% ดาเมจธาตุ นาน 4 ชั้น + Ult +20% ทั้งทีม!';
    } else if (choiceId === 'offer_blood') {
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: Math.max(1, snap.hp - Math.round(stats.maxHp * 0.15)),
        };
      }
      elementBuffFloorsLeft = 4;
      summary = 'ถวายพลังชีวิต 15% — ปาร์ตี้ได้รับบัฟ +25% ดาเมจธาตุ นาน 4 ชั้น!';
    } else if (choiceId === 'shatter') {
      const epicItem = generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng });
      nextBag = {
        ...nextBag,
        shards: nextBag.shards + 4,
        items: [...nextBag.items, epicItem],
      };
      const monsterIds = pickEncounterMonsters(run.currentFloor, rng).slice(0, 3);
      const combat = buildCombatState(
        run.currentFloor,
        run.partyHeroIds
          .map((id) => state.roster.find((h) => h.id === id))
          .filter((h): h is Hero => Boolean(h)),
        nextSnapshots,
        monsterIds,
        rng,
        { runGoldSnapshot: nextBag.gold }
      );
      return {
        ...state,
        activeRun: {
          ...run,
          heroSnapshots: nextSnapshots,
          bag: nextBag,
          phase: 'combat',
          combat: {
            ...combat,
            logs: [
              `ทำลายแท่นบูชา! ได้รับ ${epicItem.name} (Epic) และหินตีบวก +4 — มอนสเตอร์พิทักษ์ปรากฏตัว!`,
              ...combat.logs,
            ],
          },
          currentEvent: null,
          lastEventResult: null,
          recentDrops: [epicItem],
        },
      };
    } else {
      summary = 'เดินผ่านแท่นบูชาธาตุโดยไม่แตะต้อง';
    }
  } else if (eventId === 'stranded_adventurer') {
    if (choiceId === 'share_potion') {
      if (potionsLeft > 0) {
        potionsLeft -= 1;
        const goldBonus = 70 + run.currentFloor * 6;
        nextBag = { ...nextBag, gold: nextBag.gold + goldBonus, shards: nextBag.shards + 4 };
        for (const h of livingParty) {
          const snap = nextSnapshots[h.id];
          nextSnapshots[h.id] = { ...snap, ultimateGauge: clamp(snap.ultimateGauge + 20, 0, 100) };
        }
        summary = `แบ่งยาฮีล 1 ขวด! นักผจญภัยมอบ +${goldBonus} ทอง, +4 หินตีบวก และเติม Ult +20% ทั้งทีม`;
      } else {
        summary = 'ไม่มียาฮีลเหลือในกระเป๋า จึงได้เพียงกล่าวลาและเดินหน้าต่อ';
      }
    } else if (choiceId === 'escort_guard' && hasClass('tank')) {
      const item = generateEquipment(run.currentFloor, { forcedRarity: 'rare', rng });
      const goldBonus = 50 + run.currentFloor * 5;
      nextBag = { ...nextBag, gold: nextBag.gold + goldBonus, items: [...nextBag.items, item] };
      recentDrops = [item];
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: clamp(snap.hp + Math.round(stats.maxHp * 0.2), 1, stats.maxHp),
        };
      }
      summary = `🛡️ แทงก์คุ้มกันนักผจญภัยสำเร็จ! ได้ ${item.name}, +${goldBonus} ทอง และฟื้น HP 20%`;
    } else {
      summary = 'กล่าวลานักผจญภัยและมุ่งหน้าลงชั้นถัดไป';
    }
  } else if (eventId === 'trial_obelisk') {
    if (choiceId === 'duel_trial' && hasClass('swordsman')) {
      const item = generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng });
      nextBag = { ...nextBag, shards: nextBag.shards + 5, items: [...nextBag.items, item] };
      recentDrops = [item];
      for (const h of livingParty) {
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = { ...snap, ultimateGauge: clamp(snap.ultimateGauge + 35, 0, 100) };
      }
      summary = `⚔️ นักดาบฟันทำลายอักขระทดสอบ! ได้รับ ${item.name} (Epic), +5 หินตีบวก และ Ult +35% ทั้งทีม!`;
    } else if (choiceId === 'challenge') {
      const epicItem = generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng });
      nextBag = { ...nextBag, phoenixTears: nextBag.phoenixTears + 1, items: [...nextBag.items, epicItem] };
      const monsterIds = pickEncounterMonsters(run.currentFloor, rng);
      const combat = buildCombatState(
        run.currentFloor,
        run.partyHeroIds
          .map((id) => state.roster.find((h) => h.id === id))
          .filter((h): h is Hero => Boolean(h)),
        nextSnapshots,
        monsterIds,
        rng,
        { runGoldSnapshot: nextBag.gold }
      );
      return {
        ...state,
        activeRun: {
          ...run,
          heroSnapshots: nextSnapshots,
          bag: nextBag,
          phase: 'combat',
          combat: {
            ...combat,
            logs: [
              `ท้าทายแท่นศิลา! ได้รับ ${epicItem.name} + หยดน้ำตาฟีนิกซ์ +1 — ผู้พิทักษ์โจมตีแล้ว!`,
              ...combat.logs,
            ],
          },
          currentEvent: null,
          lastEventResult: null,
          recentDrops: [epicItem],
        },
      };
    } else {
      summary = 'เดินผ่านแท่นทดสอบอย่างสงบ';
    }
  } else if (eventId === 'hunters_cache') {
    if (choiceId === 'shoot_rope' && hasClass('archer')) {
      const item = generateEquipment(run.currentFloor, { forcedRarity: rng() < 0.5 ? 'epic' : 'rare', rng });
      const goldBonus = 50 + run.currentFloor * 6;
      resistPotionsLeft = Math.min(3, resistPotionsLeft + 1);
      nextBag = { ...nextBag, gold: nextBag.gold + goldBonus, items: [...nextBag.items, item] };
      recentDrops = [item];
      summary = `🏹 นักธนูยิงตัดเชือกแม่นยำ! ได้ ${item.name}, ยาต้านธาตุ +1 และ +${goldBonus} ทอง!`;
    } else if (choiceId === 'climb') {
      const goldBonus = 45 + run.currentFloor * 5;
      nextBag = { ...nextBag, gold: nextBag.gold + goldBonus, shards: nextBag.shards + 3 };
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: Math.max(1, snap.hp - Math.round(stats.maxHp * 0.1)),
        };
      }
      summary = `ปีนเก็บเสบียงได้ +${goldBonus} ทอง และ +3 หินตีบวก (หินถล่มโดน -10% HP)`;
    } else {
      summary = 'ปล่อยรังเสบียงไว้และเดินต่อ';
    }
  } else if (eventId === 'wandering_peddler') {
    if (choiceId === 'buy_bundle') {
      if (nextBag.gold >= 60) {
        nextBag.gold -= 60;
        potionsLeft = Math.min(3, potionsLeft + 2);
        resistPotionsLeft = Math.min(3, resistPotionsLeft + 1);
        summary = 'ซื้อชุดเสบียงฉุกเฉิน (-60 ทองในกระเป๋า Run) ได้ยาฮีล +2 และยาต้านธาตุ +1!';
      } else {
        summary = 'ทองในกระเป๋า Run ไม่พอ (ต้องการ 60 ทอง)';
      }
    } else if (choiceId === 'gamble_box') {
      if (nextBag.gold >= 80) {
        nextBag.gold -= 80;
        const item = generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng });
        nextBag = { ...nextBag, items: [...nextBag.items, item] };
        recentDrops = [item];
        summary = `สุ่มกล่องลึกลับ (-80 ทอง) ได้รับ ${item.name} (Epic)!`;
      } else {
        summary = 'ทองในกระเป๋า Run ไม่พอ (ต้องการ 80 ทอง)';
      }
    } else {
      summary = 'เดินผ่านพ่อค้าพเนจรเพื่อเก็บทองไว้ใช้ในชั้นลึก';
    }
  } else if (eventId === 'sin_whisper_altar') {
    if (choiceId === 'purify_altar' && hasClass('healer')) {
      nextBag.phoenixTears += 1;
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: clamp(snap.hp + Math.round(stats.maxHp * 0.5), 1, stats.maxHp),
        };
      }
      summary = '✨ นักบวชชำระล้างแท่นบาปสำเร็จ! ฟื้น HP 50% ทั้งทีม และได้รับหยดน้ำตาฟีนิกซ์ +1!';
    } else if (choiceId === 'embrace_greed') {
      nextBag.gold += 160;
      nextBag.shards += 6;
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: Math.max(1, snap.hp - Math.round(stats.maxHp * 0.18)),
        };
      }
      summary = 'รับพลังต้องห้าม! ได้ +160 ทอง และ +6 หินตีบวก (เสีย HP 18% ทั้งทีม)';
    } else {
      summary = 'ปฏิเสธเสียงกระซิบแห่งบาปและก้าวต่อไปอย่างมั่นคง';
    }
  }

  return {
    ...state,
    activeRun: {
      ...run,
      heroSnapshots: nextSnapshots,
      potionsLeft,
      resistPotionsLeft,
      elementBuffFloorsLeft,
      bag: nextBag,
      phase: 'post_room',
      currentEvent: null,
      lastEventResult: summary,
      lastRoomSummary: summary,
      recentDrops,
    },
  };
}

export function usePotionDuringCombat(
  state: GameState,
  targetHeroUnitId: string,
  rng: RngFn = defaultRng
): GameState {
  const run = state.activeRun;
  if (!run || !run.combat || run.potionsLeft <= 0) return state;

  return {
    ...state,
    activeRun: {
      ...run,
      potionsLeft: run.potionsLeft - 1,
      combat: applyPotionInCombat(run.combat, targetHeroUnitId, rng),
    },
  };
}

export function useResistPotionDuringCombat(
  state: GameState,
  rng: RngFn = defaultRng
): GameState {
  const run = state.activeRun;
  if (!run || !run.combat || (run.resistPotionsLeft ?? 0) <= 0) return state;

  return {
    ...state,
    activeRun: {
      ...run,
      resistPotionsLeft: (run.resistPotionsLeft ?? 0) - 1,
      combat: applyResistPotionInCombat(run.combat, rng),
    },
  };
}

export function retreatFromDungeon(
  state: GameState,
  options: { isSafeReturn?: boolean; customNotice?: string; rng?: RngFn } = {}
): GameState {
  const run = state.activeRun;
  if (!run) return state;

  const deadIds = new Set(
    Object.entries(run.heroSnapshots)
      .filter(([, s]) => s.isDead)
      .map(([id]) => id)
  );

  const nextRoster = state.roster.map((h) =>
    deadIds.has(h.id) ? { ...h, status: 'dead_in_temple' as const } : h
  );

  // Register any brought-back Boss Artifacts into Relic Vault!
  const vaultSet = new Set(state.relicVault ?? []);
  for (const item of run.bag.items) {
    if (item.artifactId) vaultSet.add(item.artifactId);
  }
  for (const hero of nextRoster) {
    if (hero.equipment.artifact?.artifactId) {
      vaultSet.add(hero.equipment.artifact.artifactId);
    }
  }

  const nextPartyIds = state.partyIds.filter((id) => !deadIds.has(id));
  const deadCount = deadIds.size;

  const defaultNotice = options.isSafeReturn
    ? `กลับเมืองอย่างปลอดภัย! เก็บ +${run.bag.gold} ทอง, +${run.bag.shards} หินตีบวก, อุปกรณ์ ${run.bag.items.length} ชิ้น${
        deadCount > 0 ? ` (พาร่างเพื่อน ${deadCount} คนกลับไปรอชุบที่วิหารแล้ว)` : ''
      }`
    : `ถอยกลับเมืองกลางคัน (รีเซ็ตชั้นกลับ Checkpoint ${state.unlockedCheckpoint}) — เก็บของทั้งหมด + EXP กลับเมืองครบแล้ว${
        deadCount > 0 ? ` (เพื่อนที่ตาย ${deadCount} คนรอชุบที่วิหาร)` : ''
      }`;

  const floorHint = Math.max(1, Math.min(50, state.highestFloorCleared + 1));

  return {
    ...state,
    gold: state.gold + run.bag.gold,
    shards: state.shards + run.bag.shards,
    phoenixTears: state.phoenixTears + run.bag.phoenixTears,
    potionsOwned: state.potionsOwned + run.potionsLeft,
    resistPotionsOwned: (state.resistPotionsOwned ?? 0) + (run.resistPotionsLeft ?? 0),
    stash: [...state.stash, ...run.bag.items],
    relicVault: Array.from(vaultSet),
    roster: nextRoster,
    partyIds: nextPartyIds,
    recruitBoard: generateRecruitBoard(
      nextRoster.map((h) => h.name),
      options.rng
    ),
    forgeShop: generateForgeShop(floorHint, options.rng),
    activeRun: null,
    townNotice: options.customNotice ?? defaultNotice,
  };
}

export function finalizePartyWipe(state: GameState, rng: RngFn = defaultRng): GameState {
  const run = state.activeRun;
  if (!run) return state;

  const wipedSet = new Set(run.partyHeroIds);
  const remainingRoster = state.roster.filter((h) => !wipedSet.has(h.id));
  const remainingLiving = remainingRoster.filter((h) => h.status === 'alive');
  const nextPartyIds = state.partyIds.filter((id) => !wipedSet.has(id)).slice(0, 4);

  return {
    ...state,
    roster: remainingRoster,
    partyIds:
      nextPartyIds.length > 0 ? nextPartyIds : remainingLiving.slice(0, 4).map((h) => h.id),
    recruitBoard: generateRecruitBoard(
      remainingRoster.map((h) => h.name),
      rng
    ),
    activeRun: null,
    townNotice:
      '💀 ปาร์ตี้ถูกกำจัดทั้งหมด! ตัวละครทั้งชุดและอุปกรณ์ทั้งหมดของรอบนั้นสูญหายถาวร (คลังเมือง, Checkpoint และ Relic Vault ยังคงอยู่ สามารถจ้างฮีโร่มือใหม่ฟรีที่กิลด์)',
  };
}
