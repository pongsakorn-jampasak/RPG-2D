import { ROOM_EVENTS } from '../data/events';
import { MONSTERS } from '../data/monsters';
import type { ActiveRunState, EquipmentItem, GameState, Hero } from '../types/game';
import { applyPotionInCombat, applyResistPotionInCombat, buildCombatState } from './combat';
import { canEquipItem, generateEquipment } from './items';
import { defaultRng, pickRandom, randInt, type RngFn } from './rng';
import { applyExpToHero, clamp, computeHeroStats, getPartyGoldBonusPct } from './stats';
import { generateRecruitBoard } from './town';

export function pickEncounterMonsters(floor: number, rng: RngFn = defaultRng): string[] {
  if (floor === 5) {
    return ['flame_goblin_knight', 'water_slime', 'ember_imp', 'goblin_archer'];
  }
  if (floor === 10) {
    return ['ancient_vine_lord', 'water_slime', 'ember_imp'];
  }

  const eligible = Object.values(MONSTERS).filter(
    (m) => !m.isBoss && !m.isMiniBoss && floor >= m.minFloor && floor <= m.maxFloor
  );
  const frontPool = eligible.filter((m) => m.preferredRanks.some((r) => r <= 2));
  const backPool = eligible.filter((m) => m.preferredRanks.some((r) => r >= 3));

  // Harder pacing: Floor 1 starts with 3 enemies, Floors 2-4 have 3-4, Floors 6-9 always 4!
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
  floor: number,
  options: { rng?: RngFn; forceRoomType?: 'combat' | 'event' } = {}
): GameState {
  const rng = options.rng ?? defaultRng;
  const run = state.activeRun;
  if (!run) return state;

  const partyHeroes = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => Boolean(h));

  const isMilestone = floor === 5 || floor === 10;
  const shouldBeEvent =
    !isMilestone &&
    floor > 1 &&
    (options.forceRoomType === 'event' ||
      (options.forceRoomType !== 'combat' && rng() < 0.3));

  if (shouldBeEvent) {
    const eventDef = pickRandom(ROOM_EVENTS, rng);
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
  const combat = buildCombatState(floor, partyHeroes, run.heroSnapshots, monsterIds, rng);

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
  startCheckpoint: 1 | 5,
  rng: RngFn = defaultRng
): GameState {
  if (startCheckpoint === 5 && state.unlockedCheckpoint < 5) {
    return { ...state, townNotice: 'ยังไม่ปลดล็อก Checkpoint ชั้น 5' };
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
  const goldGain = Math.round(baseGoldGain * (1 + goldBonusPct / 100));
  const shardsGain = run.currentFloor === 10 ? 6 : run.currentFloor === 5 ? 4 : randInt(1, 2, rng);

  const droppedItems: EquipmentItem[] = [];
  const classHint =
    livingHeroes.length > 0 ? pickRandom(livingHeroes, rng).primaryClassId : undefined;
  if (run.currentFloor === 5 || run.currentFloor === 10) {
    droppedItems.push(
      generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng })
    );
  } else {
    droppedItems.push(generateEquipment(run.currentFloor, { classHint, rng }));
  }

  let phoenixTearsGain = 0;
  if (run.currentFloor === 5 || run.currentFloor === 10) {
    phoenixTearsGain = 1;
  }

  // Apply EXP respecting each hero's personality traits (e.g. slow_learner -25%, quick_learner +25%)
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

  // Post-room breather: surviving heroes recover +12% Max HP to keep early dungeon attrition fair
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
      goldBonusPct > 0 ? ` (โบนัสนิสัย +${goldBonusPct}%)` : ''
    }, +${shardsGain} หินตีบวก, พื้นฐาน +${expGain} EXP (พักหายใจ +12% HP)`,
    traitExpNotes.length > 0 ? `ผลจากนิสัย EXP: ${traitExpNotes.join(', ')}` : '',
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

  if (run.currentFloor === 10) {
    return {
      ...state,
      roster: updatedRoster,
      highestFloorCleared: Math.max(state.highestFloorCleared, 10),
      demoCleared: true,
      activeRun: {
        ...run,
        heroSnapshots: nextSnapshots,
        bag: nextBag,
        elementBuffFloorsLeft: nextElementBuff,
        phase: 'victory_demo',
        combat: null,
        recentDrops: droppedItems,
        lastRoomSummary: rewardSummary,
      },
    };
  }

  if (run.currentFloor === 5) {
    return {
      ...state,
      roster: updatedRoster,
      unlockedCheckpoint: 5,
      highestFloorCleared: Math.max(state.highestFloorCleared, 5),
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
    highestFloorCleared: Math.max(state.highestFloorCleared, run.currentFloor),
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

/**
 * Instantly equip a dropped item from run.bag.items onto a living party hero
 * right in the post-room / checkpoint screen without returning to Town.
 */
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

  const oldStats = computeHeroStats(hero);
  const previousItem = hero.equipment[item.slot];
  const updatedHero: Hero = {
    ...hero,
    equipment: {
      ...hero.equipment,
      [item.slot]: item,
    },
  };
  const newStats = computeHeroStats(updatedHero);

  // Adjust current HP smoothly if Max HP increased or decreased
  const hpDelta = newStats.maxHp - oldStats.maxHp;
  const adjustedHp =
    hpDelta > 0
      ? clamp(snap.hp + hpDelta, 1, newStats.maxHp)
      : clamp(snap.hp, 1, newStats.maxHp);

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
  let elementBuffFloorsLeft = run.elementBuffFloorsLeft;
  let nextBag = { ...run.bag, items: [...run.bag.items] };
  let recentDrops: EquipmentItem[] = [];
  let summary = '';

  const livingParty = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => h !== undefined && !nextSnapshots[h.id]?.isDead);

  if (eventId === 'healing_spring') {
    if (choiceId === 'drink') {
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: clamp(snap.hp + Math.round(stats.maxHp * 0.4), 1, stats.maxHp),
        };
      }
      summary = 'ดื่มน้ำจากน้ำพุแห่งแสง ฟื้นฟู HP ทั้งทีม 40%!';
    } else if (choiceId === 'bottle') {
      potionsLeft = Math.min(3, potionsLeft + 1);
      summary = 'กรอกน้ำพุศักดิ์สิทธิ์เป็นโพชันฟื้นฟูฉุกเฉิน +1 ขวด!';
    } else if (choiceId === 'bless') {
      const hasHealer = livingParty.some((h) => h.primaryClassId === 'healer');
      if (!hasHealer) return state;
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: clamp(snap.hp + Math.round(stats.maxHp * 0.7), 1, stats.maxHp),
          ultimateGauge: clamp(snap.ultimateGauge + 25, 0, 100),
        };
      }
      summary = 'หมอได้อวยพรน้ำพุศักดิ์สิทธิ์! ฟื้นฟู HP ทั้งทีม 70% และเติม Ultimate +25%!';
    }
  } else if (eventId === 'mysterious_chest') {
    if (choiceId === 'open') {
      if (rng() < 0.65) {
        const rarity = rng() < 0.45 ? 'epic' : 'rare';
        const item = generateEquipment(run.currentFloor, { forcedRarity: rarity, rng });
        const goldFound = 35 + run.currentFloor * 5;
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
          const dmg = Math.round(stats.maxHp * 0.15);
          nextSnapshots[h.id] = {
            ...snap,
            hp: Math.max(1, snap.hp - dmg),
          };
        }
        summary = '💥 กับดักไฟทำงาน! ทุกคนในปาร์ตี้ได้รับความเสียหาย 15% Max HP';
      }
    } else {
      summary = 'ปล่อยหีบต้องสงสัยผ่านไปอย่างปลอดภัย';
    }
  } else if (eventId === 'elemental_shrine') {
    if (choiceId === 'offer_blood') {
      for (const h of livingParty) {
        const stats = computeHeroStats(h);
        const snap = nextSnapshots[h.id];
        nextSnapshots[h.id] = {
          ...snap,
          hp: Math.max(1, snap.hp - Math.round(stats.maxHp * 0.15)),
        };
      }
      elementBuffFloorsLeft = 3;
      summary = 'ถวายพลังชีวิต 15% — ปาร์ตี้ได้รับบัฟ +20% ดาเมจไฟและน้ำ นาน 3 ชั้น!';
    } else if (choiceId === 'shatter') {
      const rareItem = generateEquipment(run.currentFloor, { forcedRarity: 'epic', rng });
      nextBag = {
        ...nextBag,
        shards: nextBag.shards + 3,
        items: [...nextBag.items, rareItem],
      };
      const combat = buildCombatState(
        run.currentFloor,
        run.partyHeroIds
          .map((id) => state.roster.find((h) => h.id === id))
          .filter((h): h is Hero => Boolean(h)),
        nextSnapshots,
        ['water_slime', 'ember_imp', 'goblin_fighter'],
        rng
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
              `ทำลายแท่นบูชา! ได้รับ ${rareItem.name} (Rare) และหินตีบวก +3 — มอนสเตอร์พิทักษ์ปรากฏตัว!`,
              ...combat.logs,
            ],
          },
          currentEvent: null,
          lastEventResult: null,
          recentDrops: [rareItem],
        },
      };
    } else {
      summary = 'เดินผ่านแท่นบูชาธาตุโดยไม่แตะต้อง';
    }
  }

  return {
    ...state,
    activeRun: {
      ...run,
      heroSnapshots: nextSnapshots,
      potionsLeft,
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

  const nextPartyIds = state.partyIds.filter((id) => !deadIds.has(id));
  const deadCount = deadIds.size;

  const defaultNotice = options.isSafeReturn
    ? `กลับเมืองอย่างปลอดภัย! เก็บ +${run.bag.gold} ทอง, +${run.bag.shards} หินตีบวก, อุปกรณ์ ${run.bag.items.length} ชิ้น${
        deadCount > 0 ? ` (พาร่างเพื่อน ${deadCount} คนกลับไปรอชุบที่วิหารแล้ว)` : ''
      }`
    : `ถอยกลับเมืองกลางคัน (รีเซ็ตชั้นกลับ Checkpoint ${state.unlockedCheckpoint}) — เก็บของทั้งหมด + EXP กลับเมืองครบแล้ว${
        deadCount > 0 ? ` (เพื่อนที่ตาย ${deadCount} คนรอชุบที่วิหาร)` : ''
      }`;

  return {
    ...state,
    gold: state.gold + run.bag.gold,
    shards: state.shards + run.bag.shards,
    phoenixTears: state.phoenixTears + run.bag.phoenixTears,
    potionsOwned: state.potionsOwned + run.potionsLeft,
    resistPotionsOwned: (state.resistPotionsOwned ?? 0) + (run.resistPotionsLeft ?? 0),
    stash: [...state.stash, ...run.bag.items],
    roster: nextRoster,
    partyIds: nextPartyIds,
    recruitBoard: generateRecruitBoard(
      nextRoster.map((h) => h.name),
      options.rng
    ),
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
      '💀 ปาร์ตี้ถูกกำจัดทั้งหมด! ตัวละครทั้งชุดและอุปกรณ์ทั้งหมดของรอบนั้นสูญหายถาวร (คลังเมืองและ Checkpoint ยังคงอยู่ สามารถจ้างฮีโร่มือใหม่ฟรีที่กิลด์)',
  };
}
