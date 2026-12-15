import type { ClassId, SkillDef } from '../types/game';

export const SKILLS: Record<string, SkillDef> = {
  // ================= TANK (5 Skills) =================
  shield_bash: {
    id: 'shield_bash',
    classId: 'tank',
    name: 'กระแทกโล่',
    nameEn: 'Shield Bash',
    description: 'โจมตีกายภาพ 100% DMG และมีโอกาสผลักศัตรูถอยหลัง 1 Rank',
    kind: 'basic',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 0,
    multiplier: 1.0,
    accuracy: 90,
    critMod: 2,
    push: 1,
    pushChance: 0.75,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · กายภาพ',
    treePos: { x: 0, y: 0 },
  },
  provoke: {
    id: 'provoke',
    classId: 'tank',
    name: 'ยั่วยุท้าชน',
    nameEn: 'Provoke',
    description: 'ยั่วยุศัตรูให้เล็งตนเอง +18% PROT และ +15% Deathblow Res (2 เทิร์น)',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'self',
    cooldown: 2,
    multiplier: 0,
    accuracy: 100,
    tauntTurns: 2,
    buff: {
      turns: 2,
      protFlat: 18,
      deathblowResFlat: 15,
    },
    parentSkillId: 'shield_bash',
    branchLabel: 'สายพิทักษ์',
    treePos: { x: -1, y: 0 },
  },
  guard_ally: {
    id: 'guard_ally',
    classId: 'tank',
    name: 'โล่คุ้มครอง',
    nameEn: 'Guard Ally',
    description: 'รับดาเมจแทนเพื่อน 1 คน (2 เทิร์น) + ขยับขึ้นหน้า 1 Rank',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2, 3],
    targetScope: 'ally_single',
    cooldown: 2,
    multiplier: 0,
    accuracy: 100,
    guardAllyTurns: 2,
    selfForward: 1,
    parentSkillId: 'provoke',
    branchLabel: 'สายพิทักษ์',
    treePos: { x: -2, y: 0 },
  },
  tidal_slam: {
    id: 'tidal_slam',
    classId: 'tank',
    name: 'คลื่นโล่วารี',
    nameEn: 'Tidal Slam',
    description: 'ฟาดคลื่นน้ำ 85% DMG ใส่ Rank 1–2 พร้อมกัน + แปะ [เปียกชุ่ม]',
    kind: 'active',
    element: 'water',
    launchRanks: [1, 2],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 0.85,
    accuracy: 88,
    critMod: 4,
    applyAura: 'water',
    parentSkillId: 'shield_bash',
    branchLabel: 'สายธาตุน้ำ',
    treePos: { x: 1, y: 0 },
  },
  iron_bastion: {
    id: 'iron_bastion',
    classId: 'tank',
    name: 'ปราการเหล็ก',
    nameEn: 'Iron Bastion',
    description: 'Ultimate: สร้างเกราะดูดซับดาเมจ (30% Max HP) ให้ทั้งทีม 2 เทิร์น',
    kind: 'ultimate',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'ally_all',
    cooldown: 0,
    multiplier: 0,
    accuracy: 100,
    shieldAllRatio: 0.3,
    parentSkillId: 'provoke',
    branchLabel: 'ท่าไม้ตาย',
    treePos: { x: -1, y: 1 },
  },

  // ================= MAGE (6 Skills) =================
  arcane_strike: {
    id: 'arcane_strike',
    classId: 'mage',
    name: 'หวดคทาเวท',
    nameEn: 'Arcane Strike',
    description: 'โจมตีกายภาพพื้นฐาน 85% DMG ตีได้ทุกแถว (เริ่มต้นก่อนปลดล็อกสายธาตุ)',
    kind: 'basic',
    element: 'physical',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 0.85,
    accuracy: 90,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · กายภาพ',
    treePos: { x: 0, y: 0 },
  },
  fire_bolt: {
    id: 'fire_bolt',
    classId: 'mage',
    name: 'ศรเพลิง',
    nameEn: 'Fire Bolt',
    description: 'ยิงเวทไฟ 110% DMG ใส่ Rank 1–3 + แปะ [ติดไฟ] (ปิดบนน้ำ = ระเหย 1.5×)',
    kind: 'basic',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 0,
    multiplier: 1.1,
    accuracy: 90,
    critMod: 5,
    applyAura: 'fire',
    parentSkillId: 'arcane_strike',
    branchLabel: 'สายธาตุไฟ',
    treePos: { x: -1, y: 0 },
  },
  fire_wall: {
    id: 'fire_wall',
    classId: 'mage',
    name: 'กำแพงไฟ',
    nameEn: 'Fire Wall',
    description: 'เผา 2 ช่องติดกัน 90% DMG + เผาต่อเนื่อง 2 เทิร์นและคง [ติดไฟ]',
    kind: 'active',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2, 3],
    cooldown: 3,
    multiplier: 0.9,
    accuracy: 88,
    critMod: 4,
    applyAura: 'fire',
    burnDotTurns: 2,
    burnDotMultiplier: 0.35,
    parentSkillId: 'fire_bolt',
    branchLabel: 'สายธาตุไฟ',
    treePos: { x: -2, y: 0 },
  },
  pyroclasm: {
    id: 'pyroclasm',
    classId: 'mage',
    name: 'พายุเพลิงระเหย',
    nameEn: 'Pyroclasm',
    description: 'Ultimate: พายุไฟ 160% DMG ใส่ศัตรูทั้ง 4 แถว (ระเบิดระเหยทุกตัวที่เปียก!)',
    kind: 'ultimate',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.6,
    accuracy: 95,
    critMod: 8,
    applyAura: 'fire',
    parentSkillId: 'fire_bolt',
    branchLabel: 'ท่าไม้ตาย · ไฟ',
    treePos: { x: -1, y: 1 },
  },
  water_ball: {
    id: 'water_ball',
    classId: 'mage',
    name: 'บอลน้ำ',
    nameEn: 'Water Ball',
    description: 'ยิงบอลน้ำ 100% DMG ได้ทุกแถว + แปะ [เปียกชุ่ม] (ปิดบนไฟ = ระเหย 1.75×)',
    kind: 'basic',
    element: 'water',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.0,
    accuracy: 92,
    critMod: 4,
    applyAura: 'water',
    parentSkillId: 'arcane_strike',
    branchLabel: 'สายธาตุน้ำ',
    treePos: { x: 1, y: 0 },
  },
  hydro_surge: {
    id: 'hydro_surge',
    classId: 'mage',
    name: 'คลื่นวารีซัดสาด',
    nameEn: 'Hydro Surge',
    description: 'คลื่นน้ำ 85% DMG ใส่ Rank 2–4 + แปะ [เปียกชุ่ม] + ผลักถอย 1 Rank',
    kind: 'active',
    element: 'water',
    launchRanks: [3, 4],
    targetScope: 'enemy_back3',
    targetRanks: [2, 3, 4],
    cooldown: 3,
    multiplier: 0.85,
    accuracy: 88,
    applyAura: 'water',
    push: 1,
    pushChance: 1.0,
    parentSkillId: 'water_ball',
    branchLabel: 'สายธาตุน้ำ',
    treePos: { x: 2, y: 0 },
  },

  // ================= HEALER (6 Skills) =================
  staff_strike: {
    id: 'staff_strike',
    classId: 'healer',
    name: 'ฟาดคทาแสง',
    nameEn: 'Staff Strike',
    description: 'โจมตีกายภาพพื้นฐาน 80% DMG ตีได้ทุกแถว (เริ่มต้นก่อนปลดล็อกสายฟื้นฟู)',
    kind: 'basic',
    element: 'physical',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 0.8,
    accuracy: 88,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · กายภาพ',
    treePos: { x: 0, y: 0 },
  },
  healing_tide: {
    id: 'healing_tide',
    classId: 'healer',
    name: 'พรแห่งวารี',
    nameEn: 'Healing Tide',
    description: 'ฟื้นฟู HP เพื่อน 1 คน 160% ATK (ดึงออกจาก Death\'s Door ทันที)',
    kind: 'active',
    element: 'water',
    launchRanks: [2, 3, 4],
    targetScope: 'ally_single',
    cooldown: 1,
    multiplier: 1.6,
    accuracy: 100,
    isHeal: true,
    parentSkillId: 'staff_strike',
    branchLabel: 'สายฟื้นฟู',
    treePos: { x: -1, y: 0 },
  },
  sanctuary_light: {
    id: 'sanctuary_light',
    classId: 'healer',
    name: 'แสงฟื้นฟูหมู่',
    nameEn: 'Sanctuary Light',
    description: 'ฟื้นฟู HP ทั้งทีม 90% ATK + เพิ่มต้านไฟ/น้ำ +15% และ DODGE +8 (2 เทิร์น)',
    kind: 'active',
    element: 'water',
    launchRanks: [3, 4],
    targetScope: 'ally_all',
    cooldown: 3,
    multiplier: 0.9,
    accuracy: 100,
    isHeal: true,
    buff: {
      turns: 2,
      allResFlat: 15,
      dodgeFlat: 8,
    },
    parentSkillId: 'healing_tide',
    branchLabel: 'สายฟื้นฟู',
    treePos: { x: -2, y: 0 },
  },
  divine_miracle: {
    id: 'divine_miracle',
    classId: 'healer',
    name: 'ปาฏิหาริย์แห่งแสง',
    nameEn: 'Divine Miracle',
    description: 'Ultimate: ฟื้นฟู HP ทั้งทีม 180% ATK + ล้างสถานะเผาไหม้/ออร่าทั้งหมด',
    kind: 'ultimate',
    element: 'water',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'ally_all',
    cooldown: 0,
    multiplier: 1.8,
    accuracy: 100,
    isHeal: true,
    cleanse: true,
    parentSkillId: 'healing_tide',
    branchLabel: 'ท่าไม้ตาย · ฟื้นฟู',
    treePos: { x: -1, y: 1 },
  },
  purifying_stream: {
    id: 'purifying_stream',
    classId: 'healer',
    name: 'สายน้ำชำระล้าง',
    nameEn: 'Purifying Stream',
    description: 'ยิงสายน้ำ 80% DMG ได้ทุกแถว + แปะ [เปียกชุ่ม] ช่วยเปิดคอมโบ',
    kind: 'basic',
    element: 'water',
    launchRanks: [3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 0.8,
    accuracy: 92,
    applyAura: 'water',
    parentSkillId: 'staff_strike',
    branchLabel: 'สายธาตุน้ำ',
    treePos: { x: 1, y: 0 },
  },
  blessing_of_haste: {
    id: 'blessing_of_haste',
    classId: 'healer',
    name: 'คำอวยพรเร่งจังหวะ',
    nameEn: 'Blessing of Haste',
    description: 'เพิ่ม +25% DMG, +3 SPD, +10 ACC และ +8% CRIT ให้เพื่อน 1 คน (2 เทิร์น)',
    kind: 'active',
    element: 'physical',
    launchRanks: [2, 3, 4],
    targetScope: 'ally_single',
    cooldown: 2,
    multiplier: 0,
    accuracy: 100,
    buff: {
      turns: 2,
      atkPct: 25,
      speedFlat: 3,
      accModFlat: 10,
      critFlat: 8,
    },
    parentSkillId: 'purifying_stream',
    branchLabel: 'สายเสริมพลัง',
    treePos: { x: 2, y: 0 },
  },
};

export function getSkillsByClass(classId: ClassId): SkillDef[] {
  return Object.values(SKILLS).filter((s) => s.classId === classId);
}

export function getRootSkillId(classId: ClassId): string {
  const root = getSkillsByClass(classId).find((s) => s.unlockedAtStart);
  return root ? root.id : getSkillsByClass(classId)[0].id;
}

export function getInitialSkillLevels(classId: ClassId): Record<string, number> {
  const levels: Record<string, number> = {};
  for (const skill of getSkillsByClass(classId)) {
    levels[skill.id] = skill.unlockedAtStart ? 1 : 0;
  }
  return levels;
}

export interface ScaledSkillInfo {
  level: number;
  multiplier: number;
  accuracy: number;
  critMod: number;
  cooldown: number;
  burnDotTurns?: number;
  burnDotMultiplier?: number;
  tauntTurns?: number;
  guardAllyTurns?: number;
  guardSelfProtFlat: number;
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
  dynamicDescription: string;
  nextLevelPreview: string | null;
}

export function getScaledSkill(skill: SkillDef, rawLevel: number): ScaledSkillInfo {
  const level = Math.max(1, Math.min(3, rawLevel || 1));
  const step = level - 1;

  const multiplier =
    skill.multiplier > 0 ? Number((skill.multiplier * (1 + 0.2 * step)).toFixed(2)) : 0;
  const accuracy = skill.accuracy < 100 ? Math.min(100, skill.accuracy + step * 4) : 100;
  const critMod =
    skill.multiplier > 0 && !skill.isHeal
      ? (skill.critMod ?? 0) + step * 3
      : (skill.critMod ?? 0);
  const cooldown =
    skill.cooldown >= 2 && level === 3 ? skill.cooldown - 1 : skill.cooldown;
  const burnDotTurns = skill.burnDotTurns;
  const burnDotMultiplier = skill.burnDotMultiplier
    ? Number((skill.burnDotMultiplier + step * 0.1).toFixed(2))
    : undefined;
  const tauntTurns = skill.tauntTurns ? skill.tauntTurns + (level === 3 ? 1 : 0) : undefined;
  const guardAllyTurns = skill.guardAllyTurns
    ? skill.guardAllyTurns + (level === 3 ? 1 : 0)
    : undefined;
  const guardSelfProtFlat = skill.guardAllyTurns ? (level === 1 ? 0 : level === 2 ? 10 : 18) : 0;
  const shieldAllRatio = skill.shieldAllRatio
    ? Number((skill.shieldAllRatio + step * 0.12).toFixed(2))
    : undefined;

  const buff = skill.buff
    ? {
        turns: skill.buff.turns + (level === 3 ? 1 : 0),
        atkPct:
          skill.buff.atkPct !== undefined ? skill.buff.atkPct + step * 10 : undefined,
        protFlat:
          skill.buff.protFlat !== undefined ? skill.buff.protFlat + step * 8 : undefined,
        dodgeFlat:
          skill.buff.dodgeFlat !== undefined ? skill.buff.dodgeFlat + step * 4 : undefined,
        accModFlat:
          skill.buff.accModFlat !== undefined ? skill.buff.accModFlat + step * 4 : undefined,
        critFlat:
          skill.buff.critFlat !== undefined ? skill.buff.critFlat + step * 4 : undefined,
        speedFlat:
          skill.buff.speedFlat !== undefined ? skill.buff.speedFlat + step : undefined,
        allResFlat:
          skill.buff.allResFlat !== undefined ? skill.buff.allResFlat + step * 7 : undefined,
        deathblowResFlat:
          skill.buff.deathblowResFlat !== undefined
            ? skill.buff.deathblowResFlat + step * 5
            : undefined,
      }
    : undefined;

  const pct = (m: number) => `${Math.round(m * 100)}%`;

  let dynamicDescription = skill.description;
  switch (skill.id) {
    case 'shield_bash':
      dynamicDescription = `โจมตีกายภาพ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) และมีโอกาสผลักศัตรูถอย 1 Rank`;
      break;
    case 'provoke':
      dynamicDescription = `บังคับศัตรูทุกตัวเล็งโจมตีตนเอง +${buff?.protFlat}% PROT และ +${buff?.deathblowResFlat}% Deathblow Res (${tauntTurns} เทิร์น)`;
      break;
    case 'guard_ally':
      dynamicDescription = `รับดาเมจแทนเพื่อน 1 คน (${guardAllyTurns} เทิร์น)${
        guardSelfProtFlat > 0 ? ` + ตนเองได้ +${guardSelfProtFlat}% PROT` : ''
      } + ขยับขึ้นหน้า 1 Rank`;
      break;
    case 'tidal_slam':
      dynamicDescription = `ฟาดคลื่นน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ Rank 1–2 + แปะ [เปียกชุ่ม]`;
      break;
    case 'iron_bastion':
      dynamicDescription = `Ultimate: สร้างเกราะดูดซับดาเมจ (${pct(shieldAllRatio ?? 0.3)} Max HP) ให้ทั้งทีม 2 เทิร์น`;
      break;
    case 'arcane_strike':
      dynamicDescription = `โจมตีกายภาพ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ตีได้ทุกแถว`;
      break;
    case 'fire_bolt':
      dynamicDescription = `ยิงเวทไฟ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ Rank 1–3 + แปะ [ติดไฟ] (ปิดบนน้ำ = ระเหย 1.5×)`;
      break;
    case 'fire_wall':
      dynamicDescription = `เผา 2 ช่องติดกัน ${pct(multiplier)} DMG (ACC ${accuracy}) + เผาต่อเนื่อง ${pct(burnDotMultiplier ?? 0.35)} ATK นาน ${burnDotTurns} เทิร์นและคง [ติดไฟ]`;
      break;
    case 'pyroclasm':
      dynamicDescription = `Ultimate: พายุไฟ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ศัตรูทั้ง 4 แถว (ระเบิดระเหยทุกตัวที่เปียก!)`;
      break;
    case 'water_ball':
      dynamicDescription = `ยิงบอลน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ได้ทุกแถว + แปะ [เปียกชุ่ม] (ปิดบนไฟ = ระเหย 1.75×)`;
      break;
    case 'hydro_surge':
      dynamicDescription = `คลื่นน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ Rank 2–4 + แปะ [เปียกชุ่ม] + ผลักถอย 1 Rank`;
      break;
    case 'staff_strike':
      dynamicDescription = `โจมตีกายภาพ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ตีได้ทุกแถว`;
      break;
    case 'healing_tide':
      dynamicDescription = `ฟื้นฟู HP เพื่อน 1 คน ${pct(multiplier)} ATK (ดึงออกจาก Death's Door ทันที)`;
      break;
    case 'sanctuary_light':
      dynamicDescription = `ฟื้นฟู HP ทั้งทีม ${pct(multiplier)} ATK + ต้านไฟ/น้ำ +${buff?.allResFlat}% และ DODGE +${buff?.dodgeFlat} (${buff?.turns} เทิร์น)`;
      break;
    case 'divine_miracle':
      dynamicDescription = `Ultimate: ฟื้นฟู HP ทั้งทีม ${pct(multiplier)} ATK + ล้างสถานะเผาไหม้/ออร่าทั้งหมด`;
      break;
    case 'purifying_stream':
      dynamicDescription = `ยิงสายน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ได้ทุกแถว + แปะ [เปียกชุ่ม]`;
      break;
    case 'blessing_of_haste':
      dynamicDescription = `เพิ่ม +${buff?.atkPct}% DMG, +${buff?.speedFlat} SPD, +${buff?.accModFlat} ACC และ +${buff?.critFlat}% CRIT ให้เพื่อน 1 คน (${buff?.turns} เทิร์น)`;
      break;
  }

  let nextLevelPreview: string | null = null;
  if (level < 3) {
    const next = getScaledSkill(skill, level + 1);
    const changes: string[] = [];
    if (next.multiplier > multiplier) {
      changes.push(`${skill.isHeal ? 'ฮีล' : 'DMG'} ${pct(multiplier)} → ${pct(next.multiplier)}`);
    }
    if (next.accuracy > accuracy) changes.push(`ACC ${accuracy} → ${next.accuracy}`);
    if (next.critMod > critMod) changes.push(`CRIT +${critMod}% → +${next.critMod}%`);
    if (next.burnDotMultiplier && burnDotMultiplier && next.burnDotMultiplier > burnDotMultiplier) {
      changes.push(`เผาต่อเทิร์น ${pct(burnDotMultiplier)} → ${pct(next.burnDotMultiplier)}`);
    }
    if (next.shieldAllRatio && shieldAllRatio && next.shieldAllRatio > shieldAllRatio) {
      changes.push(`เกราะ ${pct(shieldAllRatio)} → ${pct(next.shieldAllRatio)} Max HP`);
    }
    if (next.buff?.protFlat && buff?.protFlat && next.buff.protFlat > buff.protFlat) {
      changes.push(`PROT +${buff.protFlat}% → +${next.buff.protFlat}%`);
    }
    if (next.guardSelfProtFlat > guardSelfProtFlat) {
      changes.push(`ผู้คุ้มครองได้ PROT +${next.guardSelfProtFlat}%`);
    }
    if (next.buff?.atkPct && buff?.atkPct && next.buff.atkPct > buff.atkPct) {
      changes.push(`DMG +${buff.atkPct}% → +${next.buff.atkPct}%`);
    }
    if (next.buff?.allResFlat && buff?.allResFlat && next.buff.allResFlat > buff.allResFlat) {
      changes.push(`ต้านธาตุ +${buff.allResFlat}% → +${next.buff.allResFlat}%`);
    }
    if (next.tauntTurns && tauntTurns && next.tauntTurns > tauntTurns) {
      changes.push(`นาน ${tauntTurns} → ${next.tauntTurns} เทิร์น`);
    } else if (next.guardAllyTurns && guardAllyTurns && next.guardAllyTurns > guardAllyTurns) {
      changes.push(`นาน ${guardAllyTurns} → ${next.guardAllyTurns} เทิร์น`);
    } else if (next.buff && buff && next.buff.turns > buff.turns) {
      changes.push(`นาน ${buff.turns} → ${next.buff.turns} เทิร์น`);
    }
    if (next.cooldown < cooldown) {
      changes.push(`ลด CD ${cooldown} → ${next.cooldown} เทิร์น`);
    }
    nextLevelPreview = `อัปเป็น LV.${level + 1}: ${changes.join(' · ')}`;
  }

  return {
    level,
    multiplier,
    accuracy,
    critMod,
    cooldown,
    burnDotTurns,
    burnDotMultiplier,
    tauntTurns,
    guardAllyTurns,
    guardSelfProtFlat,
    shieldAllRatio,
    buff,
    dynamicDescription,
    nextLevelPreview,
  };
}

export function canUnlockOrUpgradeSkill(
  skillLevels: Record<string, number>,
  skillPoints: number,
  skillId: string,
  maxSkillLevel = 3
): { ok: boolean; reason?: string } {
  const skill = SKILLS[skillId];
  if (!skill) return { ok: false, reason: 'ไม่พบสกิล' };
  const lv = skillLevels[skillId] ?? 0;
  if (lv >= maxSkillLevel) return { ok: false, reason: `สกิลอยู่ที่ระดับสูงสุด LV.${maxSkillLevel} แล้ว` };
  if (lv === 0 && skill.parentSkillId) {
    const parentLv = skillLevels[skill.parentSkillId] ?? 0;
    if (parentLv <= 0) {
      const parentName = SKILLS[skill.parentSkillId]?.name ?? skill.parentSkillId;
      return { ok: false, reason: `ต้องปลดล็อก [${parentName}] ก่อน` };
    }
  }
  if (skillPoints <= 0) return { ok: false, reason: 'แต้มสกิลไม่พอ' };
  return { ok: true };
}
