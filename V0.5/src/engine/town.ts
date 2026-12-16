import {
  ASCENDANCIES,
  ASCENDANCY_UNLOCK_LEVEL,
  canUnlockAscendancyNode,
  getAscendancyNode,
} from '../data/ascendancies';
import { CLASS_ORDER, HERO_NAME_POOL } from '../data/classes';
import { AFFIX_LABELS } from '../data/items';
import {
  canUnlockOrUpgradeSkill,
  getAllUnlockedHeroSkills,
  getInitialSkillLevels,
  getRootSkillId,
  MAX_EQUIPPED_ACTIVES,
  normalizeEquippedLoadout,
  SKILLS,
} from '../data/skills';
import {
  ALL_TRAIT_IDS,
  HERO_RARITIES,
  POSITIVE_TRAIT_IDS,
  TRADEOFF_TRAIT_IDS,
} from '../data/traits';
import type {
  AscendancyId,
  ClassId,
  EquipmentItem,
  EquipmentSlot,
  ForgeShopOffer,
  GameState,
  Hero,
  HeroRarity,
  HeroTraitId,
  RecruitCandidate,
} from '../types/game';
import {
  canEquipItem,
  createStarterItem,
  generateEquipment,
  salvageEquipmentItem,
  upgradeEquipmentItem,
} from './items';
import { defaultRng, makeId, pickRandom, randInt, type RngFn } from './rng';

export const RECRUIT_BASE_COST = 45;
export const RECRUIT_REFRESH_COST = 20;
export const POTION_PRICE = 30;
export const RESIST_POTION_PRICE = 35;
export const SHARD_PRICE = 25;
export const FORGE_SHOP_REFRESH_COST = 25;
export const MAX_SKILL_LEVEL = 3;

export function getForgeItemPrice(item: EquipmentItem): number {
  return Math.max(35, Math.round(item.sellValue * 2.2));
}

export function generateForgeShop(
  floorHint = 1,
  rng: RngFn = defaultRng
): ForgeShopOffer[] {
  const effectiveFloor = Math.max(1, Math.min(10, floorHint));
  const slots: EquipmentSlot[] = [
    'weapon',
    'armor',
    'accessory',
    pickRandom(['weapon', 'armor', 'accessory'] as EquipmentSlot[], rng),
  ];

  return slots.map((slot, idx) => {
    const forcedRarity = idx === 1 ? 'rare' : undefined;
    const item = generateEquipment(effectiveFloor, {
      forcedSlot: slot,
      forcedRarity,
      rng,
    });
    return {
      id: makeId('shop', rng),
      item,
      price: getForgeItemPrice(item),
    };
  });
}

export function rollHeroRarity(rng: RngFn = defaultRng): HeroRarity {
  const r = rng();
  if (r < 0.6) return 'common';
  if (r < 0.9) return 'rare';
  return 'epic';
}

export function rollHeroTraits(rarity: HeroRarity, rng: RngFn = defaultRng): HeroTraitId[] {
  const pickWithoutConflict = (pool: HeroTraitId[], chosen: HeroTraitId[]): HeroTraitId | null => {
    const filtered = pool.filter((id) => {
      if (chosen.includes(id)) return false;
      if (id === 'quick_learner' && chosen.includes('slow_learner')) return false;
      if (id === 'slow_learner' && chosen.includes('quick_learner')) return false;
      return true;
    });
    if (filtered.length === 0) return null;
    return pickRandom(filtered, rng);
  };

  if (rarity === 'common') {
    return [pickRandom(ALL_TRAIT_IDS, rng)];
  }

  if (rarity === 'rare') {
    const count = randInt(1, 2, rng);
    const chosen: HeroTraitId[] = [pickRandom(POSITIVE_TRAIT_IDS, rng)];
    if (count === 2) {
      const second = pickWithoutConflict(ALL_TRAIT_IDS, chosen);
      if (second) chosen.push(second);
    }
    return chosen;
  }

  const chosen: HeroTraitId[] = [pickRandom(POSITIVE_TRAIT_IDS, rng)];
  const second = pickWithoutConflict([...POSITIVE_TRAIT_IDS, ...TRADEOFF_TRAIT_IDS], chosen);
  if (second) chosen.push(second);
  return chosen;
}

export function generateRecruitBoard(
  existingNames: string[] = [],
  rng: RngFn = defaultRng
): RecruitCandidate[] {
  const used = new Set(existingNames);
  const classesToRoll: ClassId[] = [...CLASS_ORDER, pickRandom(CLASS_ORDER, rng)];

  return classesToRoll.map((classId) => {
    const rarity = rollHeroRarity(rng);
    const traits = rollHeroTraits(rarity, rng);
    const pool = HERO_NAME_POOL[classId].filter((n) => !used.has(n));
    const name =
      pool.length > 0
        ? pickRandom(pool, rng)
        : `${pickRandom(HERO_NAME_POOL[classId], rng)} #${randInt(2, 99, rng)}`;
    used.add(name);

    return {
      id: makeId('cand', rng),
      name,
      classId,
      rarity,
      traits,
      cost: HERO_RARITIES[rarity].recruitCost,
    };
  });
}

export interface CreateHeroOptions {
  rarity?: HeroRarity;
  traits?: HeroTraitId[];
}

export function createHero(
  classId: ClassId,
  name?: string,
  rng: RngFn = defaultRng,
  options: CreateHeroOptions = {}
): Hero {
  const rarity = options.rarity ?? 'common';
  const traits = options.traits ?? [];
  const chosenName = name ?? pickRandom(HERO_NAME_POOL[classId], rng);
  const rootId = getRootSkillId(classId);
  return {
    id: makeId('hero', rng),
    name: chosenName,
    primaryClassId: classId,
    secondaryClassId: null,
    ascendancyId: null,
    ascendancyPoints: 0,
    ascendancyNodes: [],
    rarity,
    traits,
    level: 1,
    exp: 0,
    skillPoints: 1,
    skillLevels: getInitialSkillLevels(classId),
    equippedActiveIds: [rootId],
    equippedUltimateId: null,
    equipment: {
      weapon: createStarterItem(classId, 'weapon', rng),
      armor: null,
      accessory: null,
    },
    status: 'alive',
    deathCount: 0,
  };
}

export function createInitialGameState(rng: RngFn = defaultRng): GameState {
  const tank = createHero('tank', 'อาร์เธอร์', rng, {
    rarity: 'common',
    traits: ['steadfast'],
  });

  const roster = [tank];
  const usedNames = new Set([tank.name]);
  const pickUniqueName = (cid: ClassId) => {
    const pool = HERO_NAME_POOL[cid].filter((n) => !usedNames.has(n));
    const chosen = pool.length > 0 ? pickRandom(pool, rng) : `${pickRandom(HERO_NAME_POOL[cid], rng)} #2`;
    usedNames.add(chosen);
    return chosen;
  };
  const guaranteedMage: RecruitCandidate = {
    id: makeId('cand', rng),
    name: pickUniqueName('mage'),
    classId: 'mage',
    rarity: 'common',
    traits: rollHeroTraits('common', rng),
    cost: HERO_RARITIES.common.recruitCost,
  };
  const guaranteedHealer: RecruitCandidate = {
    id: makeId('cand', rng),
    name: pickUniqueName('healer'),
    classId: 'healer',
    rarity: 'common',
    traits: rollHeroTraits('common', rng),
    cost: HERO_RARITIES.common.recruitCost,
  };
  const extraRolls = generateRecruitBoard(Array.from(usedNames), rng).slice(0, 2);
  const starterBoard: RecruitCandidate[] = [guaranteedMage, guaranteedHealer, ...extraRolls];

  return {
    version: 1,
    gold: 300,
    shards: 6,
    phoenixTears: 1,
    potionsOwned: 2,
    resistPotionsOwned: 1,
    unlockedCheckpoint: 1,
    highestFloorCleared: 0,
    demoCleared: false,
    roster,
    partyIds: [tank.id],
    recruitBoard: starterBoard,
    forgeShop: generateForgeShop(1, rng),
    stash: [],
    activeRun: null,
    townNotice:
      'ยินดีต้อนรับสู่ Radiant Spire V0.8! ครบ 4 ธาตุ 6 คอมโบ, สกิลชุดใหม่ 3 อาชีพ, คลาสย่อยสไตล์ PoE (ปลดล็อก LV.3) และกด [📖 คู่มือเกม] ด้านบนเพื่อดูข้อมูลได้ทุกเมื่อ!',
  };
}

export function needsEmergencyFreeRecruit(state: GameState): boolean {
  const livingCount = state.roster.filter((h) => h.status === 'alive').length;
  return livingCount === 0 || (livingCount < 4 && state.gold < RECRUIT_BASE_COST);
}

export function getRecruitCost(state: GameState): number {
  return needsEmergencyFreeRecruit(state) ? 0 : RECRUIT_BASE_COST;
}

export function recruitHero(
  state: GameState,
  classId: ClassId,
  rng: RngFn = defaultRng
): GameState {
  const cost = getRecruitCost(state);
  if (state.gold < cost) {
    return { ...state, townNotice: `ทองไม่พอสำหรับจ้างฮีโร่ (ต้องการ ${cost} ทอง)` };
  }
  const existingNames = new Set(state.roster.map((h) => h.name));
  const pool = HERO_NAME_POOL[classId].filter((n) => !existingNames.has(n));
  const name =
    pool.length > 0
      ? pickRandom(pool, rng)
      : `${pickRandom(HERO_NAME_POOL[classId], rng)} รุ่นใหม่`;
  const traits = rollHeroTraits('common', rng);
  const newHero = createHero(classId, name, rng, { rarity: 'common', traits });

  const nextPartyIds =
    state.partyIds.length < 4 ? [...state.partyIds, newHero.id] : state.partyIds;

  return {
    ...state,
    gold: state.gold - cost,
    roster: [...state.roster, newHero],
    partyIds: nextPartyIds,
    townNotice: `จ้าง ${newHero.name} (Common) เข้ากิลด์สำเร็จ${
      cost === 0 ? ' (ฟรี — สนับสนุนทีมมือใหม่)' : ` (-${cost} ทอง)`
    }`,
  };
}

export function hireCandidateFromBoard(
  state: GameState,
  candidateId: string,
  rng: RngFn = defaultRng
): GameState {
  const candidate = state.recruitBoard.find((c) => c.id === candidateId);
  if (!candidate) return state;

  const isEmergency = needsEmergencyFreeRecruit(state);
  const effectiveCost =
    isEmergency && candidate.rarity === 'common' ? 0 : candidate.cost;

  if (state.gold < effectiveCost) {
    return {
      ...state,
      townNotice: `ทองไม่พอสำหรับจ้าง ${candidate.name} (ต้องการ ${effectiveCost} ทอง)`,
    };
  }

  const newHero = createHero(candidate.classId, candidate.name, rng, {
    rarity: candidate.rarity,
    traits: candidate.traits,
  });

  const nextPartyIds =
    state.partyIds.length < 4 ? [...state.partyIds, newHero.id] : state.partyIds;

  return {
    ...state,
    gold: state.gold - effectiveCost,
    roster: [...state.roster, newHero],
    partyIds: nextPartyIds,
    recruitBoard: state.recruitBoard.filter((c) => c.id !== candidateId),
    townNotice: `จ้าง ${newHero.name} (${HERO_RARITIES[newHero.rarity].label}) เข้ากิลด์สำเร็จ!${
      effectiveCost === 0 ? ' (ฟรี — สนับสนุนทีมมือใหม่)' : ` (-${effectiveCost} ทอง)`
    }`,
  };
}

export function refreshRecruitBoard(state: GameState, rng: RngFn = defaultRng): GameState {
  if (state.gold < RECRUIT_REFRESH_COST) {
    return {
      ...state,
      townNotice: `ทองไม่พอรีเฟรชบอร์ดรับสมัคร (ต้องการ ${RECRUIT_REFRESH_COST} ทอง)`,
    };
  }

  return {
    ...state,
    gold: state.gold - RECRUIT_REFRESH_COST,
    recruitBoard: generateRecruitBoard(
      state.roster.map((h) => h.name),
      rng
    ),
    townNotice: `รีเฟรชรายชื่อผู้สมัครในกิลด์แล้ว (-${RECRUIT_REFRESH_COST} ทอง)`,
  };
}

export function toggleHeroInParty(state: GameState, heroId: string): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  if (!hero) return state;

  if (state.partyIds.includes(heroId)) {
    return {
      ...state,
      partyIds: state.partyIds.filter((id) => id !== heroId),
    };
  }
  if (state.partyIds.length >= 4) {
    return { ...state, townNotice: 'ปาร์ตี้เต็ม 4 คนแล้ว กรุณานำสมาชิกเดิมออกก่อน' };
  }
  return {
    ...state,
    partyIds: [...state.partyIds, heroId],
    townNotice: null,
  };
}

export function movePartyMemberRank(
  state: GameState,
  heroId: string,
  direction: 'front' | 'back'
): GameState {
  const idx = state.partyIds.indexOf(heroId);
  if (idx === -1) return state;
  const targetIdx = direction === 'front' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= state.partyIds.length) return state;

  const next = [...state.partyIds];
  const temp = next[idx];
  next[idx] = next[targetIdx];
  next[targetIdx] = temp;
  return { ...state, partyIds: next };
}

export function assignHeroToPartySlot(
  state: GameState,
  heroId: string,
  slotIndex: number
): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  if (!hero) {
    return { ...state, townNotice: 'สามารถจัดลงปาร์ตี้ได้เฉพาะฮีโร่ที่ยังมีชีวิตเท่านั้น' };
  }
  const clampedSlot = Math.max(0, Math.min(3, slotIndex));
  const current = [...state.partyIds];
  const existingIdx = current.indexOf(heroId);

  if (existingIdx !== -1) {
    if (clampedSlot < current.length) {
      const temp = current[clampedSlot];
      current[clampedSlot] = heroId;
      current[existingIdx] = temp;
    } else {
      current.splice(existingIdx, 1);
      current.push(heroId);
    }
    return { ...state, partyIds: current, townNotice: null };
  }

  if (clampedSlot < current.length) {
    if (current.length >= 4) {
      current[clampedSlot] = heroId;
    } else {
      current.splice(clampedSlot, 0, heroId);
    }
  } else {
    if (current.length >= 4) {
      current[3] = heroId;
    } else {
      current.push(heroId);
    }
  }
  return { ...state, partyIds: current.slice(0, 4), townNotice: null };
}

export function upgradeHeroSkill(state: GameState, heroId: string, skillId: string): GameState {
  const hero = state.roster.find((h) => h.id === heroId);
  const skill = SKILLS[skillId];
  if (!hero || !skill || skill.classId !== hero.primaryClassId) return state;

  const check = canUnlockOrUpgradeSkill(
    hero.skillLevels,
    hero.skillPoints,
    skillId,
    MAX_SKILL_LEVEL
  );
  if (!check.ok) {
    return { ...state, townNotice: check.reason ?? 'ไม่สามารถอัปสกิลนี้ได้' };
  }
  const currentLv = hero.skillLevels[skillId] ?? 0;

  const nextRoster = state.roster.map((h) => {
    if (h.id !== heroId) return h;
    const nextSkillLevels = { ...h.skillLevels, [skillId]: currentLv + 1 };
    let nextActives = [...(h.equippedActiveIds ?? [])];
    let nextUlt = h.equippedUltimateId ?? null;

    // Auto-equip newly unlocked skill if a slot is still open!
    if (currentLv === 0) {
      if (skill.kind === 'ultimate') {
        if (!nextUlt) nextUlt = skillId;
      } else if (!nextActives.includes(skillId) && nextActives.length < MAX_EQUIPPED_ACTIVES) {
        nextActives.push(skillId);
      }
    }

    const updated: Hero = {
      ...h,
      skillPoints: h.skillPoints - 1,
      skillLevels: nextSkillLevels,
      equippedActiveIds: nextActives,
      equippedUltimateId: nextUlt,
    };
    const norm = normalizeEquippedLoadout(updated);
    return { ...updated, ...norm };
  });

  return {
    ...state,
    roster: nextRoster,
    townNotice:
      currentLv === 0
        ? `${hero.name} ปลดล็อกสกิล [${skill.name}] สำเร็จ!`
        : `${hero.name} อัปเกรด [${skill.name}] เป็น LV.${currentLv + 1}!`,
  };
}

export function toggleHeroEquippedSkill(
  state: GameState,
  heroId: string,
  skillId: string
): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  const skill = SKILLS[skillId];
  if (!hero || !skill || skill.classId !== hero.primaryClassId) return state;

  const unlocked = getAllUnlockedHeroSkills(hero);
  if (!unlocked.some((s) => s.id === skillId)) {
    return { ...state, townNotice: `ยังไม่ได้ปลดล็อกสกิล [${skill.name}]` };
  }

  if (skill.kind === 'ultimate') {
    const isEquipped = hero.equippedUltimateId === skillId;
    const nextUlt = isEquipped ? null : skillId;
    return {
      ...state,
      roster: state.roster.map((h) =>
        h.id === heroId ? { ...h, equippedUltimateId: nextUlt } : h
      ),
      townNotice: nextUlt
        ? `ติดตั้งท่าไม้ตาย [${skill.name}] ให้ ${hero.name} แล้ว`
        : `ถอดท่าไม้ตาย [${skill.name}] ออกจากชุดสกิลของ ${hero.name} แล้ว`,
    };
  }

  const currentActives = [...(hero.equippedActiveIds ?? [])];
  if (currentActives.includes(skillId)) {
    if (currentActives.length <= 1) {
      return { ...state, townNotice: 'ต้องติดตั้งสกิลใช้งานไว้อย่างน้อย 1 ท่าเสมอ' };
    }
    const nextActives = currentActives.filter((id) => id !== skillId);
    return {
      ...state,
      roster: state.roster.map((h) =>
        h.id === heroId ? { ...h, equippedActiveIds: nextActives } : h
      ),
      townNotice: `ถอดสกิล [${skill.name}] ออกจากช่องใช้งาน (${nextActives.length}/${MAX_EQUIPPED_ACTIVES})`,
    };
  }

  if (currentActives.length >= MAX_EQUIPPED_ACTIVES) {
    return {
      ...state,
      townNotice: `ช่องสกิลใช้งานเต็ม ${MAX_EQUIPPED_ACTIVES} ช่องแล้ว กรุณาถอดสกิลเดิมออก 1 ท่าก่อน`,
    };
  }

  const nextActives = [...currentActives, skillId];
  return {
    ...state,
    roster: state.roster.map((h) =>
      h.id === heroId ? { ...h, equippedActiveIds: nextActives } : h
    ),
    townNotice: `ติดตั้งสกิล [${skill.name}] ลงสนาม (${nextActives.length}/${MAX_EQUIPPED_ACTIVES})`,
  };
}

export function chooseHeroAscendancy(
  state: GameState,
  heroId: string,
  ascendancyId: AscendancyId
): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  const asc = ASCENDANCIES[ascendancyId];
  if (!hero || !asc || asc.classId !== hero.primaryClassId) return state;

  if (hero.level < ASCENDANCY_UNLOCK_LEVEL) {
    return {
      ...state,
      townNotice: `ต้องเลเวลอย่างน้อย LV.${ASCENDANCY_UNLOCK_LEVEL} จึงจะเลือกคลาสย่อยได้`,
    };
  }

  if (hero.ascendancyId) {
    return {
      ...state,
      townNotice: `${hero.name} เลือกคลาสย่อย [${ASCENDANCIES[hero.ascendancyId].name}] ถาวรไปแล้ว ไม่สามารถเปลี่ยนได้`,
    };
  }

  return {
    ...state,
    roster: state.roster.map((h) =>
      h.id === heroId ? { ...h, ascendancyId } : h
    ),
    townNotice: `✦ ${hero.name} เลื่อนขั้นสู่คลาสย่อย [${asc.name}] สำเร็จ! (มี ${hero.ascendancyPoints} แต้มคลาสย่อยให้ใช้งาน)`,
  };
}

export function unlockAscendancyNode(
  state: GameState,
  heroId: string,
  nodeId: string
): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  if (!hero) return state;

  const check = canUnlockAscendancyNode(
    hero.ascendancyId,
    hero.ascendancyNodes ?? [],
    hero.ascendancyPoints ?? 0,
    nodeId
  );
  if (!check.ok) {
    return { ...state, townNotice: check.reason ?? 'ไม่สามารถปลดล็อกโหนดคลาสย่อยนี้ได้' };
  }

  const node = getAscendancyNode(hero.ascendancyId, nodeId);
  if (!node) return state;

  const nextRoster = state.roster.map((h) => {
    if (h.id !== heroId) return h;
    const nextNodes = [...(h.ascendancyNodes ?? []), nodeId];
    let nextActives = [...(h.equippedActiveIds ?? [])];
    let nextUlt = h.equippedUltimateId ?? null;

    if (node.grantsSkillId) {
      const granted = SKILLS[node.grantsSkillId];
      if (granted) {
        if (granted.kind === 'ultimate') {
          if (!nextUlt) nextUlt = granted.id;
        } else if (!nextActives.includes(granted.id) && nextActives.length < MAX_EQUIPPED_ACTIVES) {
          nextActives.push(granted.id);
        }
      }
    }

    return {
      ...h,
      ascendancyPoints: (h.ascendancyPoints ?? 0) - 1,
      ascendancyNodes: nextNodes,
      equippedActiveIds: nextActives,
      equippedUltimateId: nextUlt,
    };
  });

  return {
    ...state,
    roster: nextRoster,
    townNotice: `✦ ${hero.name} ปลดล็อกโหนดคลาสย่อย [${node.name}] สำเร็จ!${
      node.grantsSkillId ? ' (ได้รับสกิลเฉพาะของคลาสย่อยแล้ว)' : ''
    }`,
  };
}

export function equipStashItem(state: GameState, heroId: string, itemId: string): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  const item = state.stash.find((i) => i.id === itemId);
  if (!hero || !item) return state;

  if (!canEquipItem(hero.primaryClassId, item)) {
    return { ...state, townNotice: `อาชีพนี้ไม่สามารถสวมใส่อุปกรณ์ [${item.name}] ได้` };
  }

  const previous = hero.equipment[item.slot];
  const nextStash = state.stash.filter((i) => i.id !== itemId);
  if (previous) nextStash.push(previous);

  const nextRoster = state.roster.map((h) =>
    h.id === heroId ? { ...h, equipment: { ...h.equipment, [item.slot]: item } } : h
  );

  return {
    ...state,
    roster: nextRoster,
    stash: nextStash,
    townNotice: `${hero.name} สวมใส่ ${item.name} แล้ว`,
  };
}

export function unequipHeroItem(
  state: GameState,
  heroId: string,
  slot: EquipmentSlot
): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'alive');
  if (!hero) return state;
  const item = hero.equipment[slot];
  if (!item) return state;

  const nextRoster = state.roster.map((h) =>
    h.id === heroId ? { ...h, equipment: { ...h.equipment, [slot]: null } } : h
  );

  return {
    ...state,
    roster: nextRoster,
    stash: [...state.stash, item],
    townNotice: `ถอด ${item.name} เก็บเข้าคลังเมืองแล้ว`,
  };
}

export function upgradeItemInTown(
  state: GameState,
  itemId: string,
  ownerHeroId?: string,
  rng: RngFn = defaultRng
): GameState {
  const formatSubstat = (stat: keyof typeof AFFIX_LABELS, value: number) => {
    const meta = AFFIX_LABELS[stat];
    return `+${value}${meta.suffix} ${meta.label}`;
  };

  if (ownerHeroId) {
    const hero = state.roster.find((h) => h.id === ownerHeroId);
    if (!hero) return state;
    const slot = (['weapon', 'armor', 'accessory'] as EquipmentSlot[]).find(
      (s) => hero.equipment[s]?.id === itemId
    );
    if (!slot || !hero.equipment[slot]) return state;
    const res = upgradeEquipmentItem(hero.equipment[slot]!, state.gold, state.shards, rng);
    if (!res.ok) return { ...state, townNotice: res.reason };

    return {
      ...state,
      gold: res.gold,
      shards: res.shards,
      roster: state.roster.map((h) =>
        h.id === ownerHeroId
          ? { ...h, equipment: { ...h.equipment, [slot]: res.item } }
          : h
      ),
      townNotice: `ตีบวก ${res.item.name} เป็น +${res.item.upgradeLevel} สำเร็จ! ปลดล็อก Substat: ${formatSubstat(
        res.unlockedSubstat.stat,
        res.unlockedSubstat.value
      )}`,
    };
  }

  const item = state.stash.find((i) => i.id === itemId);
  if (!item) return state;
  const res = upgradeEquipmentItem(item, state.gold, state.shards, rng);
  if (!res.ok) return { ...state, townNotice: res.reason };

  return {
    ...state,
    gold: res.gold,
    shards: res.shards,
    stash: state.stash.map((i) => (i.id === itemId ? res.item : i)),
    townNotice: `ตีบวก ${res.item.name} เป็น +${res.item.upgradeLevel} สำเร็จ! ปลดล็อก Substat: ${formatSubstat(
      res.unlockedSubstat.stat,
      res.unlockedSubstat.value
    )}`,
  };
}

export function salvageStashItem(state: GameState, itemId: string): GameState {
  const item = state.stash.find((i) => i.id === itemId);
  if (!item) return state;
  const yieldVal = salvageEquipmentItem(item);
  return {
    ...state,
    shards: state.shards + yieldVal.shards,
    gold: state.gold + yieldVal.gold,
    stash: state.stash.filter((i) => i.id !== itemId),
    townNotice: `ย่อย ${item.name} ได้รับ +${yieldVal.shards} หินตีบวก และ +${yieldVal.gold} ทอง`,
  };
}

export function sellStashItem(state: GameState, itemId: string): GameState {
  const item = state.stash.find((i) => i.id === itemId);
  if (!item) return state;
  return {
    ...state,
    gold: state.gold + item.sellValue,
    stash: state.stash.filter((i) => i.id !== itemId),
    townNotice: `ขาย ${item.name} ได้รับ +${item.sellValue} ทอง`,
  };
}

export function buyPotionInTown(state: GameState): GameState {
  if (state.gold < POTION_PRICE) {
    return { ...state, townNotice: `ทองไม่พอซื้อยาฮีล (ราคา ${POTION_PRICE} ทอง)` };
  }
  return {
    ...state,
    gold: state.gold - POTION_PRICE,
    potionsOwned: state.potionsOwned + 1,
    townNotice: `ซื้อยาฮีลสำเร็จ (มีทั้งหมด ${state.potionsOwned + 1} ขวด)`,
  };
}

export function buyResistPotionInTown(state: GameState): GameState {
  if (state.gold < RESIST_POTION_PRICE) {
    return { ...state, townNotice: `ทองไม่พอซื้อยาต้านธาตุ (ราคา ${RESIST_POTION_PRICE} ทอง)` };
  }
  const nextCount = (state.resistPotionsOwned ?? 0) + 1;
  return {
    ...state,
    gold: state.gold - RESIST_POTION_PRICE,
    resistPotionsOwned: nextCount,
    townNotice: `ซื้อยาต้านธาตุสำเร็จ (มีทั้งหมด ${nextCount} ขวด)`,
  };
}

export function buyShardInTown(state: GameState): GameState {
  if (state.gold < SHARD_PRICE) {
    return { ...state, townNotice: `ทองไม่พอซื้อหินตีบวก (ราคา ${SHARD_PRICE} ทอง)` };
  }
  return {
    ...state,
    gold: state.gold - SHARD_PRICE,
    shards: state.shards + 1,
    townNotice: `ซื้อหินตีบวก +1 สำเร็จ (มีทั้งหมด ${state.shards + 1} ชิ้น)`,
  };
}

export function buyForgeShopItem(state: GameState, offerId: string): GameState {
  const offer = state.forgeShop.find((o) => o.id === offerId);
  if (!offer) return state;

  if (state.gold < offer.price) {
    return {
      ...state,
      townNotice: `ทองไม่พอซื้อ ${offer.item.name} (ราคา ${offer.price} ทอง)`,
    };
  }

  return {
    ...state,
    gold: state.gold - offer.price,
    stash: [...state.stash, offer.item],
    forgeShop: state.forgeShop.filter((o) => o.id !== offerId),
    townNotice: `ซื้อ ${offer.item.name} เข้าคลังเมืองแล้ว (-${offer.price} ทอง)`,
  };
}

export function refreshForgeShop(state: GameState, rng: RngFn = defaultRng): GameState {
  if (state.gold < FORGE_SHOP_REFRESH_COST) {
    return {
      ...state,
      townNotice: `ทองไม่พอรีเฟรชร้านค้าโรงตีเหล็ก (ต้องการ ${FORGE_SHOP_REFRESH_COST} ทอง)`,
    };
  }

  const floorHint = Math.max(1, Math.min(10, state.highestFloorCleared + 1));
  return {
    ...state,
    gold: state.gold - FORGE_SHOP_REFRESH_COST,
    forgeShop: generateForgeShop(floorHint, rng),
    townNotice: `รีเฟรชสินค้าในโรงตีเหล็กแล้ว (-${FORGE_SHOP_REFRESH_COST} ทอง)`,
  };
}

export function getResurrectionCost(hero: Hero): { phoenixTears: number; gold: number } {
  return {
    phoenixTears: 1,
    gold: 100 * (hero.deathCount + 1),
  };
}

export function resurrectHeroInTemple(state: GameState, heroId: string): GameState {
  const hero = state.roster.find((h) => h.id === heroId && h.status === 'dead_in_temple');
  if (!hero) return state;

  const cost = getResurrectionCost(hero);
  if (state.phoenixTears < cost.phoenixTears || state.gold < cost.gold) {
    return {
      ...state,
      townNotice: `ทรัพยากรไม่พอชุบชีวิต (ต้องการ ${cost.phoenixTears} หยดน้ำตาฟีนิกซ์ และ ${cost.gold} ทอง)`,
    };
  }

  const nextRoster = state.roster.map((h) =>
    h.id === heroId
      ? {
          ...h,
          status: 'alive' as const,
          deathCount: h.deathCount + 1,
        }
      : h
  );

  return {
    ...state,
    phoenixTears: state.phoenixTears - cost.phoenixTears,
    gold: state.gold - cost.gold,
    roster: nextRoster,
    townNotice: `✨ ชุบชีวิต ${hero.name} (LV.${hero.level}) สำเร็จ! เลเวล สกิล คลาสย่อย และอุปกรณ์ยังคงเดิมครบถ้วน`,
  };
}

export function renameHeroInTown(state: GameState, heroId: string, newName: string): GameState {
  const trimmed = newName.trim().slice(0, 20);
  if (!trimmed) return state;
  const hero = state.roster.find((h) => h.id === heroId);
  if (!hero) return state;
  return {
    ...state,
    roster: state.roster.map((h) => (h.id === heroId ? { ...h, name: trimmed } : h)),
    townNotice: `เปลี่ยนชื่อ ${hero.name} เป็น "${trimmed}" แล้ว`,
  };
}

export function dismissHeroFromGuild(state: GameState, heroId: string): GameState {
  if (state.activeRun) return state;
  const hero = state.roster.find((h) => h.id === heroId);
  if (!hero) return state;

  const returnedItems = (['weapon', 'armor', 'accessory'] as EquipmentSlot[])
    .map((slot) => hero.equipment[slot])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return {
    ...state,
    roster: state.roster.filter((h) => h.id !== heroId),
    partyIds: state.partyIds.filter((id) => id !== heroId),
    stash: [...state.stash, ...returnedItems],
    townNotice: `ปลดประจำการ ${hero.name} ออกจากกิลด์แล้ว${
      returnedItems.length > 0 ? ` (เก็บอุปกรณ์ ${returnedItems.length} ชิ้นคืนคลังเมือง)` : ''
    }`,
  };
}
