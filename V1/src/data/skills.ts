import type { AscendancyId, ClassId, Hero, SkillDef } from '../types/game';

export const MAX_EQUIPPED_ACTIVES = 4;

export const SKILLS: Record<string, SkillDef> = {
  // ================= TANK (8 Base Skills + 2 Unique Ascendancy Skills) =================
  shield_bash: {
    id: 'shield_bash',
    classId: 'tank',
    name: 'กระแทกโล่',
    nameEn: 'Shield Bash',
    description: 'โจมตีกายภาพ 100% DMG ผลักศัตรูถอย 1 Rank + แปะ [เสียหลัก] (โดนตีครั้งหน้าแรง +20%)',
    kind: 'basic',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 0,
    multiplier: 1.0,
    accuracy: 92,
    critMod: 2,
    push: 1,
    pushChance: 0.85,
    applyExposedTurns: 1,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · กายภาพ',
    treePos: { x: 0, y: 0 },
  },
  provoke: {
    id: 'provoke',
    classId: 'tank',
    name: 'ยั่วยุท้าชน',
    nameEn: 'Provoke',
    description: 'ยั่วยุศัตรูให้เล็งตนเอง +20% PROT (2 เทิร์น) + ล้างออร่าธาตุบนตัวเองออก',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'self',
    cooldown: 2,
    multiplier: 0,
    accuracy: 100,
    tauntTurns: 2,
    cleanseSelfAura: true,
    buff: {
      turns: 2,
      protFlat: 20,
    },
    parentSkillId: 'shield_bash',
    branchLabel: 'สาย A · พิทักษ์',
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
    branchLabel: 'สาย A · พิทักษ์',
    treePos: { x: -2, y: 0 },
  },
  iron_bastion: {
    id: 'iron_bastion',
    classId: 'tank',
    name: 'ป้อมปราการนิรันดร์',
    nameEn: 'Aegis Bastion',
    description: 'Ultimate: สร้างเกราะดูดซับดาเมจ (35% Max HP) ให้ทั้งทีม 2 เทิร์น',
    kind: 'ultimate',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'ally_all',
    cooldown: 0,
    multiplier: 0,
    accuracy: 100,
    shieldAllRatio: 0.35,
    parentSkillId: 'provoke',
    branchLabel: 'ท่าไม้ตาย · พิทักษ์',
    treePos: { x: -1, y: 1 },
  },
  bastion_riposte: {
    id: 'bastion_riposte',
    classId: 'tank',
    name: 'ตั้งโล่สวนกลับ',
    nameEn: 'Bastion Riposte',
    description: 'ฟาด 95% DMG + เข้าสถานะ [Riposte] 2 เทิร์น (โดนตีหรือรับแทนเพื่อน = สวนกลับ 85% ATK ทันที!)',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 0.95,
    accuracy: 92,
    critMod: 5,
    riposteTurns: 2,
    parentSkillId: 'shield_bash',
    branchLabel: 'สาย B · สวนกลับ',
    treePos: { x: 0, y: 1 },
  },
  shield_hook: {
    id: 'shield_hook',
    classId: 'tank',
    name: 'ตะขอโล่กระชาก',
    nameEn: 'Shield Hook',
    description: 'เกี่ยวศัตรูแถวหลัง (Rank 3–4) 90% DMG + ดึงมาข้างหน้า 2 ช่อง + แปะ [เสียหลัก]',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [2, 3, 4],
    cooldown: 2,
    multiplier: 0.9,
    accuracy: 92,
    pull: 2,
    pullChance: 0.95,
    applyExposedTurns: 1,
    parentSkillId: 'bastion_riposte',
    branchLabel: 'สาย B · สวนกลับ',
    treePos: { x: 1, y: 1 },
  },
  tidal_slam: {
    id: 'tidal_slam',
    classId: 'tank',
    name: 'คลื่นโล่วารี',
    nameEn: 'Tidal Slam',
    description: 'ฟาดคลื่นน้ำ 90% DMG ใส่ Rank 1–2 พร้อมกัน + แปะ [เปียกชุ่ม]',
    kind: 'active',
    element: 'water',
    launchRanks: [1, 2],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 0.9,
    accuracy: 90,
    critMod: 4,
    applyAura: 'water',
    parentSkillId: 'shield_bash',
    branchLabel: 'สาย C · วารี-เหมันต์',
    treePos: { x: 1, y: 0 },
  },
  frost_bulwark: {
    id: 'frost_bulwark',
    classId: 'tank',
    name: 'กำแพงโล่น้ำแข็ง',
    nameEn: 'Frost Bulwark',
    description: 'กางเกราะให้ตนเอง 22% Max HP + สะท้อน [หนาวเย็น] ใส่ศัตรูที่ตีแทงก์ 2 เทิร์น (คุมสมดุลเป้าเดี่ยว)',
    kind: 'active',
    element: 'ice',
    launchRanks: [1, 2],
    targetScope: 'self',
    cooldown: 3,
    multiplier: 0,
    accuracy: 100,
    selfShieldRatio: 0.22,
    applyReflectIceTurns: 2,
    parentSkillId: 'tidal_slam',
    branchLabel: 'สาย C · วารี-เหมันต์',
    treePos: { x: 2, y: 0 },
  },

  // --- Tank Unique Ascendancy Skills ---
  aegis_intervention: {
    id: 'aegis_intervention',
    classId: 'tank',
    name: 'แทรกแซงแห่งปราการ',
    nameEn: 'Aegis Intervention',
    description: 'คลาสย่อย (Aegis Warden): สลับตำแหน่งกับเพื่อน 1 คน + ล้างดีบัฟ/ออร่า + กางเกราะ 25% Max HP ให้ทั้งคู่',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'ally_single',
    cooldown: 3,
    multiplier: 0,
    accuracy: 100,
    swapAndShieldRatio: 0.25,
    cleanse: true,
    ascendancyId: 'aegis_warden',
    ascendancyNodeId: 'aw_intervention',
    branchLabel: 'สกิลเฉพาะ · Aegis Warden',
    treePos: { x: -2, y: 1 },
  },
  vengeance_cleave: {
    id: 'vengeance_cleave',
    classId: 'tank',
    name: 'กงล้อล้างแค้น',
    nameEn: 'Vengeance Cleave',
    description: 'คลาสย่อย (Dreadnought): ฟาด 115% ATK บวกเพิ่ม 65% ของดาเมจที่แทงก์รับมาตั้งแต่เทิร์นก่อน!',
    kind: 'active',
    element: 'physical',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 3,
    multiplier: 1.15,
    accuracy: 95,
    critMod: 8,
    vengeanceDamageBonusRatio: 0.65,
    ascendancyId: 'vengeance_dreadnought',
    ascendancyNodeId: 'vd_cleave',
    branchLabel: 'สกิลเฉพาะ · Dreadnought',
    treePos: { x: 2, y: 1 },
  },

  // ================= MAGE (8 Base Skills + 4 Unique Ascendancy Skills) =================
  arcane_strike: {
    id: 'arcane_strike',
    classId: 'mage',
    name: 'ศรเวทแกนกลาง',
    nameEn: 'Arcane Bolt',
    description: 'โจมตีกายภาพ 85% DMG ได้ทุกแถว (ไม่ล้างออร่าธาตุ + ยืดอายุออร่าบนเป้าเพิ่ม 1 รอบ)',
    kind: 'basic',
    element: 'physical',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 0.85,
    accuracy: 92,
    extendAuraTurns: 1,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · กายภาพ',
    treePos: { x: 0, y: 0 },
  },
  fire_bolt: {
    id: 'fire_bolt',
    classId: 'mage',
    name: 'ศรเพลิง',
    nameEn: 'Fire Bolt',
    description: 'ยิงเวทไฟ 110% DMG ใส่ Rank 1–3 + แปะ [ติดไฟ] (ระเหย 1.75× / ละลาย 2.0× / โอเวอร์โหลด)',
    kind: 'basic',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 0,
    multiplier: 1.1,
    accuracy: 92,
    critMod: 5,
    applyAura: 'fire',
    parentSkillId: 'arcane_strike',
    branchLabel: 'สาย A · อัคคี',
    treePos: { x: -1, y: 0 },
  },
  fire_wall: {
    id: 'fire_wall',
    classId: 'mage',
    name: 'กำแพงไฟ',
    nameEn: 'Fire Wall',
    description: 'เผา 2 ช่องติดกัน 95% DMG + เผาต่อเนื่อง 2 เทิร์นและคง [ติดไฟ]',
    kind: 'active',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2, 3],
    cooldown: 3,
    multiplier: 0.95,
    accuracy: 90,
    critMod: 4,
    applyAura: 'fire',
    burnDotTurns: 2,
    burnDotMultiplier: 0.38,
    parentSkillId: 'fire_bolt',
    branchLabel: 'สาย A · อัคคี',
    treePos: { x: -2, y: 0 },
  },
  pyroclasm: {
    id: 'pyroclasm',
    classId: 'mage',
    name: 'พายุเพลิงระเหย',
    nameEn: 'Pyroclasm',
    description: 'Ultimate: พายุไฟ 165% DMG ใส่ศัตรูทั้ง 4 แถว (ระเบิดระเหย 1.75× / ละลาย 2.0× ยกแผง!)',
    kind: 'ultimate',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.65,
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
    accuracy: 94,
    critMod: 4,
    applyAura: 'water',
    parentSkillId: 'arcane_strike',
    branchLabel: 'สาย B · วารี-เหมันต์',
    treePos: { x: 1, y: 0 },
  },
  ice_lance: {
    id: 'ice_lance',
    classId: 'mage',
    name: 'หอกน้ำแข็งทะลวง',
    nameEn: 'Ice Lance',
    description: 'ยิงหอกน้ำแข็งเป้าเดี่ยว 135% DMG ได้ทุกแถว + แปะ [หนาวเย็น] (ปิด Melt 2.0× หรือ Freeze!)',
    kind: 'active',
    element: 'ice',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.35,
    accuracy: 92,
    critMod: 8,
    applyAura: 'ice',
    parentSkillId: 'water_ball',
    branchLabel: 'สาย B · วารี-เหมันต์',
    treePos: { x: 2, y: 0 },
  },
  chain_lightning: {
    id: 'chain_lightning',
    classId: 'mage',
    name: 'โซ่สายฟ้า',
    nameEn: 'Chain Lightning',
    description: 'ยิงสายฟ้า 95% DMG + ชิ่งช่องข้างเคียง 75% DMG + แปะ [ประจุไฟฟ้า] (เปิด Overload / ชาร์จไฟฟ้า)',
    kind: 'active',
    element: 'lightning',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 0.95,
    accuracy: 92,
    critMod: 5,
    applyAura: 'lightning',
    chainAdjacent: true,
    parentSkillId: 'arcane_strike',
    branchLabel: 'สาย C · อัสนี-สื่อนำ',
    treePos: { x: 0, y: 1 },
  },
  elemental_catalyst: {
    id: 'elemental_catalyst',
    classId: 'mage',
    name: 'วงเวทแพร่ธาตุ',
    nameEn: 'Elemental Catalyst',
    description: 'เลือกศัตรูที่มีออร่าธาตุ: แพร่ออร่านั้นลามไปยังศัตรูทั้ง 4 ช่อง + ทำดาเมจธาตุนั้น 75% ATK ทุกตัว!',
    kind: 'active',
    element: 'lightning',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 0.75,
    accuracy: 96,
    spreadAura: true,
    parentSkillId: 'chain_lightning',
    branchLabel: 'สาย C · อัสนี-สื่อนำ',
    treePos: { x: 1, y: 1 },
  },

  // --- Mage Unique Ascendancy Skills ---
  prismatic_cataclysm: {
    id: 'prismatic_cataclysm',
    classId: 'mage',
    name: 'พายุมหาธาตุปริซึม',
    nameEn: 'Prismatic Cataclysm',
    description: 'Ultimate เฉพาะ (Elementalist): 175% ATK ทั้งสนาม โดยสลับธาตุปิดคอมโบอัตโนมัติตามออร่าของศัตรูแต่ละตัว!',
    kind: 'ultimate',
    element: 'fire',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.75,
    accuracy: 98,
    critMod: 10,
    prismaticAutoReact: true,
    ascendancyId: 'elementalist',
    ascendancyNodeId: 'el_prismatic_ult',
    branchLabel: 'อัลติเฉพาะ · Elementalist',
    treePos: { x: -2, y: 1 },
  },
  summon_ember_golem: {
    id: 'summon_ember_golem',
    classId: 'mage',
    name: 'เรียกโกเลมศิลาเพลิง',
    nameEn: 'Summon Ember Golem',
    description: 'คลาสย่อย (Summoner): อัญเชิญโกเลมเพลิงลง Summon Layer ช่วยรับดาเมจแนวหน้า 30% + ฟาดไฟแปะ [ติดไฟ] ทุกเทิร์น!',
    kind: 'active',
    element: 'fire',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'self',
    cooldown: 3,
    multiplier: 0,
    accuracy: 100,
    summonKind: 'ember_golem',
    ascendancyId: 'summoner',
    ascendancyNodeId: 'su_ember_golem',
    branchLabel: 'สกิลเฉพาะ · Summoner',
    treePos: { x: 2, y: 1 },
  },
  summon_tide_sprite: {
    id: 'summon_tide_sprite',
    classId: 'mage',
    name: 'เรียกภูตวารี-อัสนี',
    nameEn: 'Summon Tide Sprite',
    description: 'คลาสย่อย (Summoner): อัญเชิญภูตวารีลง Summon Layer ยิงสายน้ำใส่ศัตรู + แปะ [เปียกชุ่ม] ทุกเทิร์น!',
    kind: 'active',
    element: 'water',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'self',
    cooldown: 3,
    multiplier: 0,
    accuracy: 100,
    summonKind: 'tide_sprite',
    ascendancyId: 'summoner',
    ascendancyNodeId: 'su_tide_sprite',
    branchLabel: 'สกิลเฉพาะ · Summoner',
    treePos: { x: 2, y: 1 },
  },
  detonate_summon: {
    id: 'detonate_summon',
    classId: 'mage',
    name: 'สั่งระเบิดพลีชีพ',
    nameEn: 'Unstable Detonation',
    description: 'คลาสย่อย (Summoner): เสียสละสัตว์อัญเชิญ 1 ตัวระเบิด AoE ใส่ศัตรูทั้ง 4 ช่องตามธาตุของตัวนั้น!',
    kind: 'active',
    element: 'fire',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 0.95,
    accuracy: 96,
    detonateSummon: true,
    ascendancyId: 'summoner',
    ascendancyNodeId: 'su_detonate',
    branchLabel: 'สกิลเฉพาะ · Summoner',
    treePos: { x: 2, y: 1 },
  },

  // ================= HEALER / CLERIC (7 Base Skills + 3 Unique Ascendancy Skills) =================
  purifying_stream: {
    id: 'purifying_stream',
    classId: 'healer',
    name: 'สายน้ำชำระล้าง',
    nameEn: 'Purifying Stream',
    description: 'ยิงสายน้ำ 80% DMG ได้ทุกแถว + แปะ [เปียกชุ่ม] + ละอองน้ำฟื้นฟูเพื่อนที่เลือดน้อยที่สุด 30% ATK',
    kind: 'basic',
    element: 'water',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 0.8,
    accuracy: 92,
    applyAura: 'water',
    healLowestAllyRatio: 0.3,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · วารี',
    treePos: { x: 0, y: 0 },
  },
  healing_tide: {
    id: 'healing_tide',
    classId: 'healer',
    name: 'พรแห่งวารี',
    nameEn: 'Healing Tide',
    description: 'ฟื้นฟู HP เพื่อน 1 คน 165% ATK (Triage: แรงขึ้น +40% เมื่อ HP < 40% หรือ Death\'s Door) + ล้างเผา/ช็อต',
    kind: 'active',
    element: 'water',
    launchRanks: [2, 3, 4],
    targetScope: 'ally_single',
    cooldown: 1,
    multiplier: 1.65,
    accuracy: 100,
    isHeal: true,
    triageThresholdPct: 40,
    triageBonusPct: 40,
    cleanse: true,
    parentSkillId: 'purifying_stream',
    branchLabel: 'สาย A · กู้วิกฤต',
    treePos: { x: -1, y: 0 },
  },
  sanctuary_light: {
    id: 'sanctuary_light',
    classId: 'healer',
    name: 'น้ำพุฟื้นฟูหมู่',
    nameEn: 'Sanctuary Spring',
    description: 'ฟื้นฟู HP ทั้งทีม 95% ATK + ล้างออร่าธาตุฝั่งเรา + เพิ่มต้านทุกธาตุ +15% (2 เทิร์น)',
    kind: 'active',
    element: 'water',
    launchRanks: [3, 4],
    targetScope: 'ally_all',
    cooldown: 3,
    multiplier: 0.95,
    accuracy: 100,
    isHeal: true,
    cleanseAllyAura: true,
    buff: {
      turns: 2,
      allResFlat: 15,
      speedFlat: 2,
    },
    parentSkillId: 'healing_tide',
    branchLabel: 'สาย A · กู้วิกฤต',
    treePos: { x: -2, y: 0 },
  },
  divine_miracle: {
    id: 'divine_miracle',
    classId: 'healer',
    name: 'ปาฏิหาริย์แห่งแสง',
    nameEn: 'Divine Miracle',
    description: 'Ultimate: ฟื้นฟู HP ทั้งทีม 195% ATK (ทำงานร่วมกับ Triage!) + ล้างสถานะเผา/ช็อต/ออร่าทั้งหมด',
    kind: 'ultimate',
    element: 'water',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'ally_all',
    cooldown: 0,
    multiplier: 1.95,
    accuracy: 100,
    isHeal: true,
    triageThresholdPct: 40,
    triageBonusPct: 40,
    cleanse: true,
    cleanseAllyAura: true,
    parentSkillId: 'healing_tide',
    branchLabel: 'ท่าไม้ตาย · กู้วิกฤต',
    treePos: { x: -1, y: 1 },
  },
  blessing_of_haste: {
    id: 'blessing_of_haste',
    classId: 'healer',
    name: 'คำอวยพรเร่งจังหวะ',
    nameEn: 'Blessing of Haste',
    description: 'เพิ่ม +25% ATK, +3 SPD, +10% CRIT RATE (2 เทิร์น) + ดึงลำดับเทิร์นเพื่อนขึ้นมาออกทันทีเป็นคนถัดไป!',
    kind: 'active',
    element: 'physical',
    launchRanks: [2, 3, 4],
    targetScope: 'ally_single',
    cooldown: 2,
    multiplier: 0,
    accuracy: 100,
    pullTurnNext: true,
    buff: {
      turns: 2,
      atkPct: 25,
      speedFlat: 3,
      accFlat: 10,
      critRateFlat: 10,
    },
    parentSkillId: 'purifying_stream',
    branchLabel: 'สาย B · คุมจังหวะ',
    treePos: { x: 0, y: 1 },
  },
  judgment_bolt: {
    id: 'judgment_bolt',
    classId: 'healer',
    name: 'อัสนีพิพากษา',
    nameEn: 'Judgment Bolt',
    description: 'ฟ้าผ่าศัตรู 115% DMG (Rank 2–4) + แปะ [ประจุไฟฟ้า] + ลดต้านทานทุกธาตุศัตรู -15% นาน 2 เทิร์น',
    kind: 'active',
    element: 'lightning',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.15,
    accuracy: 92,
    critMod: 5,
    applyAura: 'lightning',
    debuffEnemyAllRes: 15,
    debuffEnemyTurns: 2,
    parentSkillId: 'purifying_stream',
    branchLabel: 'สาย C · อัสนี-วารี',
    treePos: { x: 1, y: 0 },
  },
  baptismal_wave: {
    id: 'baptismal_wave',
    classId: 'healer',
    name: 'คลื่นน้ำวนลดเกราะ',
    nameEn: 'Baptismal Wave',
    description: 'ซัดคลื่นน้ำ 95% DMG ใส่ Rank 1–2 + แปะ [เปียกชุ่ม] + แปะ [เสียหลัก] (โดนตีครั้งหน้าแรง +20%)',
    kind: 'active',
    element: 'water',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2],
    cooldown: 3,
    multiplier: 0.95,
    accuracy: 90,
    applyAura: 'water',
    applyExposedTurns: 1,
    parentSkillId: 'judgment_bolt',
    branchLabel: 'สาย C · อัสนี-วารี',
    treePos: { x: 2, y: 0 },
  },

  // --- Healer Unique Ascendancy Skills ---
  radiant_sanctuary: {
    id: 'radiant_sanctuary',
    classId: 'healer',
    name: 'วงแหวนแสงศักดิ์สิทธิ์',
    nameEn: 'Radiant Sanctuary',
    description: 'คลาสย่อย (Radiant Saint): กางแสงศักดิ์สิทธิ์ทั้งทีม +20% ต้านทุกธาตุ + ล้างดีบัฟ + ฮีลต่อเนื่องทุกเทิร์น 2 เทิร์น',
    kind: 'active',
    element: 'radiant',
    launchRanks: [2, 3, 4],
    targetScope: 'ally_all',
    cooldown: 3,
    multiplier: 0.65,
    accuracy: 100,
    isHeal: true,
    cleanse: true,
    cleanseAllyAura: true,
    isRadiantSanctuary: true,
    buff: {
      turns: 2,
      allResFlat: 20,
      protFlat: 8,
    },
    ascendancyId: 'radiant_saint',
    ascendancyNodeId: 'rs_sanctuary',
    branchLabel: 'สกิลเฉพาะ · Radiant Saint',
    treePos: { x: -2, y: 1 },
  },
  brand_of_judgment: {
    id: 'brand_of_judgment',
    classId: 'healer',
    name: 'ตราพิพากษาแห่งแสง',
    nameEn: 'Brand of Judgment',
    description: 'คลาสย่อย (Inquisitor): ยิงแสง 120% ATK (ไม่ล้างออร่าธาตุ) + แปะ [ตราพิพากษา] 3 เทิร์น (ลด PROT -15% & โดนตีแรง +15%)',
    kind: 'active',
    element: 'radiant',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.2,
    accuracy: 96,
    critMod: 8,
    applyBrandTurns: 3,
    ascendancyId: 'radiant_inquisitor',
    ascendancyNodeId: 'ri_brand',
    branchLabel: 'สกิลเฉพาะ · Inquisitor',
    treePos: { x: 1, y: 1 },
  },
  solar_judgment: {
    id: 'solar_judgment',
    classId: 'healer',
    name: 'หอกสุริยะลงทัณฑ์',
    nameEn: 'Solar Judgment',
    description: 'Ultimate เฉพาะ (Inquisitor): หอกแสง 230% ATK (ไม่ล้างออร่า) + แปะ [ตราพิพากษา] ทุกตัว + ฮีลทั้งทีม 115% ATK!',
    kind: 'ultimate',
    element: 'radiant',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 2.3,
    accuracy: 98,
    critMod: 12,
    applyBrandTurns: 3,
    ascendancyId: 'radiant_inquisitor',
    ascendancyNodeId: 'ri_solar_ult',
    branchLabel: 'อัลติเฉพาะ · Inquisitor',
    treePos: { x: 2, y: 1 },
  },

  // ================= SWORDSMAN (8 Base Skills + 3 Unique Ascendancy Skills) =================
  heroic_slash: {
    id: 'heroic_slash',
    classId: 'swordsman',
    name: 'ฟันพิชิต',
    nameEn: 'Heroic Slash',
    description: 'ฟันกายภาพ 110% ATK (ยืน Rank 1 แรงขึ้นเป็น 125% ATK!)',
    kind: 'basic',
    element: 'physical',
    vfxKey: '02-swordsman/heroic-slash',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 0,
    multiplier: 1.1,
    rank1BonusMult: 1.25,
    accuracy: 92,
    critMod: 4,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · กายภาพ',
    treePos: { x: 0, y: 0 },
  },
  lunge_strike: {
    id: 'lunge_strike',
    classId: 'swordsman',
    name: 'พุ่งทะลวง',
    nameEn: 'Lunge Strike',
    description: 'พุ่งขึ้นหน้า 1 ช่อง (Rank 2–3→1) ฟัน 145% ATK (+10% CRIT) เจาะเกราะ 20%',
    kind: 'active',
    element: 'physical',
    vfxKey: '02-swordsman/lunge-strike',
    launchRanks: [2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 1,
    multiplier: 1.45,
    accuracy: 94,
    critMod: 10,
    selfForward: 1,
    armorPenPct: 20,
    parentSkillId: 'heroic_slash',
    branchLabel: 'สาย A · รำดาบสลับแถว',
    treePos: { x: -1, y: 0 },
  },
  feint_retreat: {
    id: 'feint_retreat',
    classId: 'swordsman',
    name: 'ฟันถอยตั้งหลัก',
    nameEn: 'Feint Retreat',
    description: 'ฟัน 120% ATK + แปะ [เสียหลัก] แล้วถอยหลัง 1 ช่อง (1→2) ให้แทงก์/โจรขึ้นหน้า',
    kind: 'active',
    element: 'physical',
    vfxKey: '02-swordsman/feint-retreat',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 1,
    multiplier: 1.2,
    accuracy: 94,
    critMod: 6,
    selfBack: 1,
    applyExposedTurns: 1,
    parentSkillId: 'lunge_strike',
    branchLabel: 'สาย A · รำดาบสลับแถว',
    treePos: { x: -2, y: 0 },
  },
  phantom_thrust: {
    id: 'phantom_thrust',
    classId: 'swordsman',
    name: 'คมดาบผ่ามิติ',
    nameEn: 'Phantom Thrust',
    description: 'Ultimate: พุ่งขึ้นหน้า ฟัน 235% ATK เจาะ PROT 35% (เริ่มจาก Rank 2–3 การันตีคริ!)',
    kind: 'ultimate',
    element: 'physical',
    vfxKey: '02-swordsman/lunge-strike',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 0,
    multiplier: 2.35,
    accuracy: 98,
    critMod: 20,
    selfForward: 1,
    armorPenPct: 35,
    parentSkillId: 'lunge_strike',
    branchLabel: 'ท่าไม้ตาย · รำดาบ',
    treePos: { x: -1, y: 1 },
  },
  elemental_chaser: {
    id: 'elemental_chaser',
    classId: 'swordsman',
    name: 'ท่าฟันตามธาตุ',
    nameEn: 'Elemental Chaser',
    description: 'ตั้งท่า Chaser 2 เทิร์น: เมื่อเพื่อนตีด้วยธาตุ/คริโดนศัตรู Rank 1–2 นักดาบพุ่งฟันซ้ำฟรี 105% ATK!',
    kind: 'active',
    element: 'physical',
    vfxKey: '02-swordsman/heroic-slash',
    launchRanks: [1, 2],
    targetScope: 'self',
    cooldown: 2,
    multiplier: 0,
    accuracy: 100,
    chaserTurns: 2,
    parentSkillId: 'heroic_slash',
    branchLabel: 'สาย B · ดาบประสานทีม',
    treePos: { x: 0, y: 1 },
  },
  vanguard_rally: {
    id: 'vanguard_rally',
    classId: 'swordsman',
    name: 'เสียงคำรามนำทัพ',
    nameEn: 'Vanguard Rally',
    description: 'เพิ่ม +18% ATK และ +2 SPD ให้เพื่อนทั้งทีม 2 เทิร์น + ขยับนักดาบขึ้นหน้า 1 ช่อง',
    kind: 'active',
    element: 'physical',
    vfxKey: '02-swordsman/dawnbreaker',
    launchRanks: [1, 2, 3],
    targetScope: 'ally_all',
    cooldown: 3,
    multiplier: 0,
    accuracy: 100,
    selfForward: 1,
    buff: {
      turns: 2,
      atkPct: 18,
      speedFlat: 2,
    },
    parentSkillId: 'elemental_chaser',
    branchLabel: 'สาย B · ดาบประสานทีม',
    treePos: { x: 1, y: 1 },
  },
  flame_charge: {
    id: 'flame_charge',
    classId: 'swordsman',
    name: 'ดาบเพลิงพุ่งชน',
    nameEn: 'Flame Charge',
    description: 'พุ่งขึ้นหน้า 1 ช่อง ฟันไฟ 125% ATK + แปะ [ติดไฟ] + เผาไหม้ต่อเนื่อง 2 เทิร์น',
    kind: 'active',
    element: 'fire',
    vfxKey: '02-swordsman/flame-charge',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 1.25,
    accuracy: 92,
    critMod: 6,
    selfForward: 1,
    applyAura: 'fire',
    burnDotTurns: 2,
    burnDotMultiplier: 0.35,
    parentSkillId: 'heroic_slash',
    branchLabel: 'สาย C · เพลิง-อัสนี',
    treePos: { x: 1, y: 0 },
  },
  thunder_cleave: {
    id: 'thunder_cleave',
    classId: 'swordsman',
    name: 'คมดาบอัสนี',
    nameEn: 'Thunder Cleave',
    description: 'ฟันสายฟ้า 105% ATK โดน 2 แถวหน้าพร้อมกัน + แปะ [ประจุไฟฟ้า] (ทลายโล่ Overload!)',
    kind: 'active',
    element: 'lightning',
    vfxKey: '02-swordsman/thunder-cleave',
    launchRanks: [1, 2],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 1.05,
    accuracy: 92,
    critMod: 6,
    applyAura: 'lightning',
    parentSkillId: 'flame_charge',
    branchLabel: 'สาย C · เพลิง-อัสนี',
    treePos: { x: 2, y: 0 },
  },
  dawnbreaker: {
    id: 'dawnbreaker',
    classId: 'swordsman',
    name: 'คมดาบแห่งรุ่งอรุณ',
    nameEn: 'Dawnbreaker',
    description: 'Ultimate: คลื่นเพลิง 175% ATK ใส่ 3 แถวหน้า + แปะ [ติดไฟ] + ฟื้นฟูตัวเอง 20% Max HP + เปิด Chaser 1 เทิร์น',
    kind: 'ultimate',
    element: 'fire',
    vfxKey: '02-swordsman/dawnbreaker',
    launchRanks: [1, 2],
    targetScope: 'enemy_front3',
    targetRanks: [1, 2, 3],
    cooldown: 0,
    multiplier: 1.75,
    accuracy: 96,
    critMod: 10,
    applyAura: 'fire',
    chaserTurns: 1,
    lifestealPct: 20,
    parentSkillId: 'flame_charge',
    branchLabel: 'ท่าไม้ตาย · รุ่งอรุณ',
    treePos: { x: 2, y: 1 },
  },
  // Swordsman Ascendancy Unique Skills
  tempest_waltz: {
    id: 'tempest_waltz',
    classId: 'swordsman',
    name: 'พายุสลับแถว',
    nameEn: 'Tempest Waltz',
    description: 'สกิลเฉพาะ (Blade Dancer): พุ่งสลับแถว ฟันสายฟ้า 125% ATK ใส่ 2 เป้าหมาย + แปะ [ประจุไฟฟ้า] + เปิด Chaser ฟรี!',
    kind: 'active',
    element: 'lightning',
    vfxKey: '02-swordsman/thunder-cleave',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2, 3],
    cooldown: 3,
    multiplier: 1.25,
    accuracy: 96,
    critMod: 12,
    selfForward: 1,
    applyAura: 'lightning',
    chaserTurns: 2,
    ascendancyId: 'tempest_blade_dancer',
    ascendancyNodeId: 'tb_waltz',
    branchLabel: 'สกิลเฉพาะ · Blade Dancer',
    treePos: { x: -2, y: 1 },
  },
  crimson_sever: {
    id: 'crimson_sever',
    classId: 'swordsman',
    name: 'ฟันสะบั้นชีพจร',
    nameEn: 'Crimson Sever',
    description: 'สกิลเฉพาะ (Bloodblade): จ่าย 15% Max HP ฟัน 185% ATK เจาะเกราะ 40% + แปะ [เลือดไหล] (ถ้าเป้าเลือดไหลอยู่แล้ว ดูดเลือดคืน 35%!)',
    kind: 'active',
    element: 'physical',
    vfxKey: '02-swordsman/crimson-sever',
    launchRanks: [1, 2],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 1.85,
    accuracy: 95,
    critMod: 10,
    selfHpCostPct: 15,
    armorPenPct: 40,
    applyBleedTurns: 2,
    applyBleedMult: 0.45,
    lifestealPct: 35,
    ascendancyId: 'crimson_bloodblade',
    ascendancyNodeId: 'cb_crimson_sever',
    branchLabel: 'สกิลเฉพาะ · Bloodblade',
    treePos: { x: 1, y: 1 },
  },
  blood_moon_execution: {
    id: 'blood_moon_execution',
    classId: 'swordsman',
    name: 'จันทร์สีเลือด',
    nameEn: 'Blood Moon Execution',
    description: 'Ultimate เฉพาะ (Bloodblade): ฟันคลื่นโลหิต 200% ATK (แรงขึ้นตาม % HP ที่หายไปสูงสุด +80%) + ระเบิดดาเมจ [เลือดไหล] ทั้งสนามทันที!',
    kind: 'ultimate',
    element: 'physical',
    vfxKey: '02-swordsman/crimson-sever',
    launchRanks: [1, 2],
    targetScope: 'enemy_front3',
    targetRanks: [1, 2, 3],
    cooldown: 0,
    multiplier: 2.0,
    accuracy: 98,
    critMod: 15,
    missingHpBonusCapPct: 80,
    detonateBleed: true,
    lifestealPct: 25,
    ascendancyId: 'crimson_bloodblade',
    ascendancyNodeId: 'cb_blood_moon',
    branchLabel: 'อัลติเฉพาะ · Bloodblade',
    treePos: { x: 2, y: 1 },
  },

  // ================= ARCHER (8 Base Skills + 3 Unique Ascendancy Skills) =================
  precision_shot: {
    id: 'precision_shot',
    classId: 'archer',
    name: 'ศรเจาะจุดตาย',
    nameEn: 'Precision Shot',
    description: 'ยิงศรกายภาพ 105% ATK (ACC 96%, +12% CRIT) เจาะแนวหลัง Rank 2–4 (ยิง Rank 1 ได้ถ้าติด Mark)',
    kind: 'basic',
    element: 'physical',
    vfxKey: '05-archer/precision-shot',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.05,
    accuracy: 96,
    critMod: 12,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · สไนเปอร์',
    treePos: { x: 0, y: 0 },
  },
  hunters_mark: {
    id: 'hunters_mark',
    classId: 'archer',
    name: 'ล็อกเป้าสังหาร',
    nameEn: "Hunter's Mark",
    description: 'ยิงนำทาง 85% ATK + แปะ [Mark] 3 เทิร์น (ไม่ล้างออร่า; ทั้งทีมได้ +15% CRIT, เป้าลด PROT -10% & DODGE -20%)',
    kind: 'active',
    element: 'physical',
    vfxKey: '05-archer/hunters-mark',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 0.85,
    accuracy: 98,
    critMod: 10,
    applyMarkTurns: 3,
    parentSkillId: 'precision_shot',
    branchLabel: 'สาย A · ล็อกเป้า Over-Crit',
    treePos: { x: -1, y: 0 },
  },
  heartseeker: {
    id: 'heartseeker',
    classId: 'archer',
    name: 'ศรทะลวงหัวใจ',
    nameEn: 'Heartseeker',
    description: 'ยิง 155% ATK (+25% CRIT) — หากเป้าติด [Mark] ได้ +40% CRIT DMG (ดันเข้า Over-Crit!)',
    kind: 'active',
    element: 'physical',
    vfxKey: '05-archer/deadeye-snipe',
    launchRanks: [3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.55,
    accuracy: 96,
    critMod: 25,
    markBonusCritDmg: 40,
    parentSkillId: 'hunters_mark',
    branchLabel: 'สาย A · ล็อกเป้า Over-Crit',
    treePos: { x: -2, y: 0 },
  },
  deadeye_execution: {
    id: 'deadeye_execution',
    classId: 'archer',
    name: 'ศรพิพากษาจุดตาย',
    nameEn: 'Deadeye Execution',
    description: 'Ultimate: ศรเดี่ยว 250% ATK (+40% CRIT, เจาะ PROT 50%) — ปิดชีพบอส/แถวหลังด้วย Over-Crit!',
    kind: 'ultimate',
    element: 'physical',
    vfxKey: '05-archer/deadeye-snipe',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 2.5,
    accuracy: 100,
    critMod: 40,
    armorPenPct: 50,
    markBonusCritDmg: 45,
    parentSkillId: 'hunters_mark',
    branchLabel: 'ท่าไม้ตาย · สไนเปอร์',
    treePos: { x: -1, y: 1 },
  },
  snare_trap: {
    id: 'snare_trap',
    classId: 'archer',
    name: 'วางกับดักเหล็ก',
    nameEn: 'Snare Trap',
    description: 'วางกับดักบนช่อง Rank ศัตรู (3 เทิร์น): ศัตรูโดนผลัก/ดึงมาเหยียบ = ระเบิด 135% ATK + แปะ [เสียหลัก] + นักธนูยิงซ้ำฟรี 75% ATK!',
    kind: 'active',
    element: 'physical',
    vfxKey: '05-archer/snare-trap',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.35,
    accuracy: 100,
    placeTrapKind: 'snare',
    parentSkillId: 'precision_shot',
    branchLabel: 'สาย B · พรานกับดัก',
    treePos: { x: 0, y: 1 },
  },
  grapple_shot: {
    id: 'grapple_shot',
    classId: 'archer',
    name: 'ศรตะขอเกี่ยว',
    nameEn: 'Grapple Shot',
    description: 'ยิง 105% ATK + ดึงศัตรูแถวหลังมาข้างหน้า 2 ช่อง (ลากเข้ากับดักหรือส่งให้แทงก์/นักดาบสับ!)',
    kind: 'active',
    element: 'physical',
    vfxKey: '05-archer/precision-shot',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [2, 3, 4],
    cooldown: 2,
    multiplier: 1.05,
    accuracy: 95,
    critMod: 8,
    pull: 2,
    pullChance: 0.95,
    parentSkillId: 'snare_trap',
    branchLabel: 'สาย B · พรานกับดัก',
    treePos: { x: 1, y: 1 },
  },
  frost_arrow: {
    id: 'frost_arrow',
    classId: 'archer',
    name: 'ศรน้ำแข็งตรึงร่าง',
    nameEn: 'Frost Arrow',
    description: 'ยิงน้ำแข็ง 118% ATK ใส่ Rank 2–4 + แปะ [หนาวเย็น] + ลด SPD -2 (2 เทิร์น)',
    kind: 'active',
    element: 'ice',
    vfxKey: '05-archer/frost-arrow',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.18,
    accuracy: 95,
    critMod: 10,
    applyAura: 'ice',
    speedDebuffFlat: 2,
    speedDebuffTurns: 2,
    parentSkillId: 'precision_shot',
    branchLabel: 'สาย C · ศรธาตุ',
    treePos: { x: 1, y: 0 },
  },
  explosive_arrow: {
    id: 'explosive_arrow',
    classId: 'archer',
    name: 'ศรเพลิงระเบิด',
    nameEn: 'Explosive Arrow',
    description: 'ยิงไฟ 112% ATK ใส่คู่แถวหลัง (Rank 3–4) + แปะ [ติดไฟ] + ผลักถอย 1 ช่อง',
    kind: 'active',
    element: 'fire',
    vfxKey: '05-archer/arrow-explosion',
    launchRanks: [3, 4],
    targetScope: 'enemy_back2',
    targetRanks: [2, 3, 4],
    cooldown: 3,
    multiplier: 1.12,
    accuracy: 94,
    critMod: 10,
    applyAura: 'fire',
    push: 1,
    pushChance: 0.85,
    parentSkillId: 'frost_arrow',
    branchLabel: 'สาย C · ศรธาตุ',
    treePos: { x: 2, y: 0 },
  },
  storm_volley: {
    id: 'storm_volley',
    classId: 'archer',
    name: 'ห่าฝนศรสายฟ้า',
    nameEn: 'Storm Volley',
    description: 'Ultimate: ฝนศรสายฟ้า 145% ATK ทั้ง 4 ช่อง + แปะ [ประจุไฟฟ้า] (เป้าติด [Mark] โดนแรงขึ้น +50%!)',
    kind: 'ultimate',
    element: 'lightning',
    vfxKey: '05-archer/storm-volley',
    launchRanks: [3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.45,
    accuracy: 96,
    critMod: 12,
    applyAura: 'lightning',
    parentSkillId: 'frost_arrow',
    branchLabel: 'ท่าไม้ตาย · พายุศร',
    treePos: { x: 2, y: 1 },
  },
  // Archer Ascendancy Unique Skills
  focused_snipe: {
    id: 'focused_snipe',
    classId: 'archer',
    name: 'เล็งยิงปลิดวิญญาณ',
    nameEn: 'Focused Snipe',
    description: 'สกิลเฉพาะ (Deadeye): ยิง 195% ATK การันตีโดน 100% + การันตีติดคริเมื่อเป้า HP > 75% หรือติด [Mark]!',
    kind: 'active',
    element: 'physical',
    vfxKey: '05-archer/deadeye-snipe',
    launchRanks: [3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 3,
    multiplier: 1.95,
    accuracy: 100,
    critMod: 25,
    guaranteedHit: true,
    guaranteedCritHighHpPct: 75,
    ascendancyId: 'deadeye_sniper',
    ascendancyNodeId: 'ds_focused_snipe',
    branchLabel: 'สกิลเฉพาะ · Deadeye',
    treePos: { x: -2, y: 1 },
  },
  elemental_mine: {
    id: 'elemental_mine',
    classId: 'archer',
    name: 'กับดักสลักธาตุเหมันต์',
    nameEn: 'Elemental Mine',
    description: 'สกิลเฉพาะ (Trapper): วางกับดักน้ำแข็งบนช่อง Rank ศัตรู — เหยียบแล้วระเบิด 135% ATK น้ำแข็ง + แปะ [หนาวเย็น] ปิดคอมโบกลางเทิร์นทันที!',
    kind: 'active',
    element: 'ice',
    vfxKey: '05-archer/snare-trap',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.35,
    accuracy: 100,
    placeTrapKind: 'ice',
    ascendancyId: 'warden_trapper',
    ascendancyNodeId: 'wt_elem_mine',
    branchLabel: 'สกิลเฉพาะ · Trapper',
    treePos: { x: 1, y: 1 },
  },
  cataclysm_snare: {
    id: 'cataclysm_snare',
    classId: 'archer',
    name: 'ตาข่ายธาตุพิฆาต',
    nameEn: 'Cataclysm Snare',
    description: 'Ultimate เฉพาะ (Trapper): วางกับดักธาตุทั้ง 4 ช่อง Rank ศัตรูแล้วสลับแถวศัตรูทันทีเพื่อให้เหยียบระเบิดคอมโบยกแผง!',
    kind: 'ultimate',
    element: 'fire',
    vfxKey: '05-archer/arrow-explosion',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.3,
    accuracy: 100,
    placeTrapAll: true,
    shuffleEnemies: true,
    ascendancyId: 'warden_trapper',
    ascendancyNodeId: 'wt_cataclysm',
    branchLabel: 'อัลติเฉพาะ · Trapper',
    treePos: { x: 2, y: 1 },
  },

  // ================= ROGUE (8 Base Skills + 4 Unique Ascendancy Skills) =================
  twin_daggers: {
    id: 'twin_daggers',
    classId: 'rogue',
    name: 'มีดคู่ฉับไว',
    nameEn: 'Twin Daggers',
    description: 'ฟันเร็ว 2 ฮิต (55% × 2 = 110% ATK, +10% CRIT แยกแต่ละฮิต!) ออกคนแรกของรอบแปะ [เสียหลัก]',
    kind: 'basic',
    element: 'physical',
    vfxKey: '06-rogue/twin-daggers',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 0,
    multiplier: 0.55,
    hitCount: 2,
    accuracy: 95,
    critMod: 10,
    unlockedAtStart: true,
    branchLabel: 'แกนกลาง · มีดคู่',
    treePos: { x: 0, y: 0 },
  },
  smoke_veil: {
    id: 'smoke_veil',
    classId: 'rogue',
    name: 'ระเบิดหมอกพรางตา',
    nameEn: 'Smoke Veil',
    description: 'ปาหมอกน้ำ 90% ATK + แปะ [เปียกชุ่ม] + ถอยหลัง 2 ช่อง + เข้า [พรางตัว] 2 เทิร์น (กันเป้าเดี่ยว + ตีครั้งหน้าการันตีคริ!)',
    kind: 'active',
    element: 'water',
    vfxKey: '06-rogue/smoke-veil',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2],
    cooldown: 2,
    multiplier: 0.9,
    accuracy: 95,
    applyAura: 'water',
    selfBack: 2,
    applyStealthTurns: 2,
    parentSkillId: 'twin_daggers',
    branchLabel: 'สาย A · พรางตัว',
    treePos: { x: -1, y: 0 },
  },
  shadow_ambush: {
    id: 'shadow_ambush',
    classId: 'rogue',
    name: 'คมมีดทะลวงหลัง',
    nameEn: 'Shadow Ambush',
    description: 'พุ่งขึ้นหน้า 2 ช่อง แทง 155% ATK ใส่ Rank 2–4 (ขณะ [พรางตัว] แรงเป็น 195% ATK + เจาะ PROT 30%!)',
    kind: 'active',
    element: 'physical',
    vfxKey: '06-rogue/shadow-ambush',
    launchRanks: [2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.55,
    stealthBonusMult: 1.95,
    stealthArmorPenPct: 30,
    accuracy: 96,
    critMod: 12,
    selfForward: 2,
    parentSkillId: 'smoke_veil',
    branchLabel: 'สาย A · พรางตัว',
    treePos: { x: -2, y: 0 },
  },
  phantom_flurry: {
    id: 'phantom_flurry',
    classId: 'rogue',
    name: 'เงาสังหารพันพริบตา',
    nameEn: 'Phantom Flurry',
    description: 'Ultimate: กระหน่ำแทง 4 ฮิตรวด (65% × 4 = 260% ATK) เจาะ PROT 30% + เข้า [พรางตัว] หลังโจมตี!',
    kind: 'ultimate',
    element: 'physical',
    vfxKey: '06-rogue/twin-daggers',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 0.65,
    hitCount: 4,
    accuracy: 98,
    critMod: 18,
    armorPenPct: 30,
    applyStealthTurns: 2,
    parentSkillId: 'smoke_veil',
    branchLabel: 'ท่าไม้ตาย · เงาสังหาร',
    treePos: { x: -1, y: 1 },
  },
  expose_weakness: {
    id: 'expose_weakness',
    classId: 'rogue',
    name: 'ฟันตัดเอ็นเปิดจุดอ่อน',
    nameEn: 'Expose Weakness',
    description: 'ฟัน 100% ATK + แปะ [เสียหลัก] 2 เทิร์น (ทั้งทีมตีแรงขึ้น +20% & ลด Move Res) + ผลัก 1 ช่อง',
    kind: 'active',
    element: 'physical',
    vfxKey: '06-rogue/twin-daggers',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 1,
    multiplier: 1.0,
    accuracy: 96,
    critMod: 8,
    applyExposedTurns: 2,
    push: 1,
    pushChance: 0.85,
    parentSkillId: 'twin_daggers',
    branchLabel: 'สาย B · ฉวยโอกาส',
    treePos: { x: 0, y: 1 },
  },
  coup_de_grace: {
    id: 'coup_de_grace',
    classId: 'rogue',
    name: 'มีดปลิดชีพ',
    nameEn: 'Coup de Grâce',
    description: 'แทง 140% ATK (หากเป้า HP < 50% หรือติดสถานะ ≥2 อย่าง แรงพุ่งเป็น 210% ATK + เจาะเกราะ 30%!)',
    kind: 'active',
    element: 'physical',
    vfxKey: '06-rogue/shadow-ambush',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 2,
    multiplier: 1.4,
    lowHpTargetMult: 2.1,
    opportunistBonusPct: 30,
    armorPenPct: 30,
    accuracy: 96,
    critMod: 15,
    parentSkillId: 'expose_weakness',
    branchLabel: 'สาย B · ฉวยโอกาส',
    treePos: { x: 1, y: 1 },
  },
  volt_ambush: {
    id: 'volt_ambush',
    classId: 'rogue',
    name: 'มีดอาบสายฟ้า',
    nameEn: 'Volt Ambush',
    description: 'พุ่งขึ้นหน้า 2 ช่อง แทงสายฟ้า 130% ATK + แปะ [ประจุไฟฟ้า] (ปิดคอมโบลด CD 1 เทิร์น!)',
    kind: 'active',
    element: 'lightning',
    vfxKey: '06-rogue/volt-ambush',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 2,
    multiplier: 1.3,
    accuracy: 95,
    critMod: 10,
    selfForward: 2,
    applyAura: 'lightning',
    parentSkillId: 'twin_daggers',
    branchLabel: 'สาย C · มีดอาบธาตุ',
    treePos: { x: 1, y: 0 },
  },
  rime_backstab: {
    id: 'rime_backstab',
    classId: 'rogue',
    name: 'มีดน้ำแข็งลอบสังหาร',
    nameEn: 'Rime Backstab',
    description: 'แทงน้ำแข็ง 135% ATK + แปะ [หนาวเย็น] (ปิด Superconduct ลด PROT -30% ทั้งแนว!)',
    kind: 'active',
    element: 'ice',
    vfxKey: '06-rogue/rime-backstab',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 2,
    multiplier: 1.35,
    accuracy: 96,
    critMod: 12,
    applyAura: 'ice',
    parentSkillId: 'volt_ambush',
    branchLabel: 'สาย C · มีดอาบธาตุ',
    treePos: { x: 2, y: 0 },
  },
  executioners_dance: {
    id: 'executioners_dance',
    classId: 'rogue',
    name: 'ประหารจุดตาย',
    nameEn: "Executioner's Dance",
    description: 'Ultimate: 220% ATK + แรงขึ้น +35% ต่อทุกสถานะดีบัฟ/ออร่าบนตัวศัตรู (สูงสุด +105%)!',
    kind: 'ultimate',
    element: 'physical',
    vfxKey: '06-rogue/shadow-ambush',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3],
    cooldown: 0,
    multiplier: 2.2,
    debuffScalingPct: 35,
    armorPenPct: 30,
    accuracy: 98,
    critMod: 18,
    parentSkillId: 'expose_weakness',
    branchLabel: 'ท่าไม้ตาย · ประหาร',
    treePos: { x: 2, y: 1 },
  },
  // Rogue Ascendancy Unique Skills
  phantom_blink: {
    id: 'phantom_blink',
    classId: 'rogue',
    name: 'สลับร่างเงาลอบฆ่า',
    nameEn: 'Phantom Blink',
    description: 'สกิลเฉพาะ (Shadow Phantom): วาร์ปแทงเป้าหมายไหนก็ได้ 145% ATK ทะลุ Taunt + เข้า [พรางตัว] ทันที!',
    kind: 'active',
    element: 'physical',
    vfxKey: '06-rogue/shadow-ambush',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 2,
    multiplier: 1.45,
    accuracy: 100,
    critMod: 15,
    applyStealthTurns: 2,
    blinkAndStealth: true,
    ascendancyId: 'shadow_phantom',
    ascendancyNodeId: 'sp_phantom_blink',
    branchLabel: 'สกิลเฉพาะ · Shadow Phantom',
    treePos: { x: -2, y: 1 },
  },
  venom_rupture: {
    id: 'venom_rupture',
    classId: 'rogue',
    name: 'ระเบิดสารพิษ',
    nameEn: 'Venom Rupture',
    description: 'สกิลเฉพาะ (Venom Saboteur): จุดชนวน [พิษ] ทุก Stack บนเป้าหมายให้ระเบิดดาเมจคงเหลือทั้งหมดทันที (คูณ 1.25×) แล้วแพร่กระจาย!',
    kind: 'active',
    element: 'poison',
    vfxKey: '06-rogue/venom-rupture',
    launchRanks: [1, 2, 3],
    targetScope: 'enemy_single',
    targetRanks: [1, 2, 3, 4],
    cooldown: 3,
    multiplier: 0.9,
    accuracy: 98,
    detonatePoison: true,
    ascendancyId: 'venom_saboteur',
    ascendancyNodeId: 'vs_venom_rupture',
    branchLabel: 'สกิลเฉพาะ · Venom Saboteur',
    treePos: { x: 1, y: 1 },
  },
  hex_of_frailty: {
    id: 'hex_of_frailty',
    classId: 'rogue',
    name: 'คำสาปอ่อนแอ',
    nameEn: 'Hex of Frailty',
    description: 'สกิลเฉพาะ (Venom Saboteur): ปาขวดคำสาปใส่ศัตรู 2 ช่อง ลด ATK -20%, CRIT -15% และโดนดาเมจ DoT ทั้งทีมแรงขึ้น +35% (3 เทิร์น)!',
    kind: 'active',
    element: 'curse',
    vfxKey: '06-rogue/venom-rupture',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_pair',
    targetRanks: [1, 2, 3, 4],
    cooldown: 3,
    multiplier: 0.75,
    accuracy: 98,
    applyCurseTurns: 3,
    applyPoisonStacks: 1,
    ascendancyId: 'venom_saboteur',
    ascendancyNodeId: 'vs_hex_frailty',
    branchLabel: 'สกิลเฉพาะ · Venom Saboteur',
    treePos: { x: 2, y: 0 },
  },
  plague_deluge: {
    id: 'plague_deluge',
    classId: 'rogue',
    name: 'ฝนพิษกลืนวิญญาณ',
    nameEn: 'Plague Deluge',
    description: 'Ultimate เฉพาะ (Venom Saboteur): ปามีดพิษ 130% ATK ทั้ง 4 ช่อง + แปะ 3 Stack พิษทุกตัว + ยืดอายุพิษ/คำสาปเพิ่ม 2 เทิร์น!',
    kind: 'ultimate',
    element: 'poison',
    vfxKey: '06-rogue/plague-deluge',
    launchRanks: [1, 2, 3, 4],
    targetScope: 'enemy_all',
    targetRanks: [1, 2, 3, 4],
    cooldown: 0,
    multiplier: 1.3,
    accuracy: 98,
    applyPoisonStacks: 3,
    extendDotTurns: 2,
    ascendancyId: 'venom_saboteur',
    ascendancyNodeId: 'vs_plague_deluge',
    branchLabel: 'อัลติเฉพาะ · Venom Saboteur',
    treePos: { x: 2, y: 1 },
  },
};

export function getSkillsByClass(classId: ClassId, includeAscendancy = false): SkillDef[] {
  return Object.values(SKILLS).filter(
    (s) => s.classId === classId && (includeAscendancy || !s.ascendancyId)
  );
}

export function getAscendancySkills(ascendancyId: AscendancyId | null | undefined): SkillDef[] {
  if (!ascendancyId) return [];
  return Object.values(SKILLS).filter((s) => s.ascendancyId === ascendancyId);
}

export function getAllUnlockedHeroSkills(hero: Pick<Hero, 'primaryClassId' | 'ascendancyId' | 'ascendancyNodes' | 'skillLevels'>): SkillDef[] {
  const baseUnlocked = getSkillsByClass(hero.primaryClassId, false).filter(
    (s) => (hero.skillLevels[s.id] ?? 0) >= 1
  );
  const ascUnlocked = getAscendancySkills(hero.ascendancyId).filter(
    (s) => s.ascendancyNodeId && (hero.ascendancyNodes ?? []).includes(s.ascendancyNodeId)
  );
  return [...baseUnlocked, ...ascUnlocked];
}

export function getRootSkillId(classId: ClassId): string {
  const root = getSkillsByClass(classId, false).find((s) => s.unlockedAtStart);
  return root ? root.id : getSkillsByClass(classId, false)[0].id;
}

export function getInitialSkillLevels(classId: ClassId): Record<string, number> {
  const levels: Record<string, number> = {};
  for (const skill of getSkillsByClass(classId, false)) {
    levels[skill.id] = skill.unlockedAtStart ? 1 : 0;
  }
  return levels;
}

export function normalizeEquippedLoadout(
  hero: Pick<
    Hero,
    | 'primaryClassId'
    | 'ascendancyId'
    | 'ascendancyNodes'
    | 'skillLevels'
    | 'equippedActiveIds'
    | 'equippedUltimateId'
  >
): { equippedActiveIds: string[]; equippedUltimateId: string | null } {
  const unlocked = getAllUnlockedHeroSkills(hero);
  const unlockedActiveIds = new Set(unlocked.filter((s) => s.kind !== 'ultimate').map((s) => s.id));
  const unlockedUltIds = new Set(unlocked.filter((s) => s.kind === 'ultimate').map((s) => s.id));

  let actives = (hero.equippedActiveIds ?? []).filter((id) => unlockedActiveIds.has(id));
  // Deduplicate
  actives = Array.from(new Set(actives)).slice(0, MAX_EQUIPPED_ACTIVES);
  if (actives.length === 0) {
    for (const id of unlockedActiveIds) {
      if (actives.length < MAX_EQUIPPED_ACTIVES) actives.push(id);
    }
  }

  let ult = hero.equippedUltimateId && unlockedUltIds.has(hero.equippedUltimateId)
    ? hero.equippedUltimateId
    : null;
  if (!ult && unlockedUltIds.size > 0) {
    ult = Array.from(unlockedUltIds)[0];
  }

  return { equippedActiveIds: actives, equippedUltimateId: ult };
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
  selfShieldRatio?: number;
  riposteTurns?: number;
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
  const selfShieldRatio = skill.selfShieldRatio
    ? Number((skill.selfShieldRatio + step * 0.08).toFixed(2))
    : undefined;
  const riposteTurns = skill.riposteTurns ? skill.riposteTurns + (level === 3 ? 1 : 0) : undefined;

  const buff = skill.buff
    ? {
        turns: skill.buff.turns + (level === 3 ? 1 : 0),
        atkPct:
          skill.buff.atkPct !== undefined ? skill.buff.atkPct + step * 10 : undefined,
        protFlat:
          skill.buff.protFlat !== undefined ? skill.buff.protFlat + step * 8 : undefined,
        accFlat:
          skill.buff.accFlat !== undefined ? skill.buff.accFlat + step * 4 : undefined,
        critRateFlat:
          skill.buff.critRateFlat !== undefined ? skill.buff.critRateFlat + step * 4 : undefined,
        critDmgFlat:
          skill.buff.critDmgFlat !== undefined ? skill.buff.critDmgFlat + step * 8 : undefined,
        speedFlat:
          skill.buff.speedFlat !== undefined ? skill.buff.speedFlat + step : undefined,
        allResFlat:
          skill.buff.allResFlat !== undefined ? skill.buff.allResFlat + step * 7 : undefined,
        healBonusPct:
          skill.buff.healBonusPct !== undefined ? skill.buff.healBonusPct + step * 5 : undefined,
      }
    : undefined;

  const pct = (m: number) => `${Math.round(m * 100)}%`;

  let dynamicDescription = skill.description;
  switch (skill.id) {
    case 'shield_bash':
      dynamicDescription = `โจมตีกายภาพ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ผลักศัตรูถอย 1 Rank + แปะ [เสียหลัก]`;
      break;
    case 'provoke':
      dynamicDescription = `ยั่วยุศัตรูทุกตัวเล็งตนเอง +${buff?.protFlat}% PROT (${tauntTurns} เทิร์น) + ล้างออร่าธาตุบนตนเอง`;
      break;
    case 'guard_ally':
      dynamicDescription = `รับดาเมจแทนเพื่อน 1 คน (${guardAllyTurns} เทิร์น)${
        guardSelfProtFlat > 0 ? ` + ตนเองได้ +${guardSelfProtFlat}% PROT` : ''
      } + ขยับขึ้นหน้า 1 Rank`;
      break;
    case 'bastion_riposte':
      dynamicDescription = `ฟาด ${pct(multiplier)} DMG + เปิด [Riposte] นาน ${riposteTurns} เทิร์น (โดนตีหรือรับแทนเพื่อน = สวนกลับทันที!)`;
      break;
    case 'shield_hook':
      dynamicDescription = `เกี่ยวศัตรูแถวหลัง ${pct(multiplier)} DMG (ACC ${accuracy}) + ดึงมาข้างหน้า 2 ช่อง + แปะ [เสียหลัก]`;
      break;
    case 'tidal_slam':
      dynamicDescription = `ฟาดคลื่นน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ Rank 1–2 + แปะ [เปียกชุ่ม]`;
      break;
    case 'frost_bulwark':
      dynamicDescription = `กางเกราะ ${pct(selfShieldRatio ?? 0.22)} Max HP ให้ตนเอง + สะท้อน [หนาวเย็น] ใส่ผู้โจมตี 2 เทิร์น`;
      break;
    case 'iron_bastion':
      dynamicDescription = `Ultimate: สร้างเกราะดูดซับดาเมจ (${pct(shieldAllRatio ?? 0.35)} Max HP) ให้ทั้งทีม 2 เทิร์น`;
      break;
    case 'arcane_strike':
      dynamicDescription = `โจมตีกายภาพ ${pct(multiplier)} DMG (ACC ${accuracy}) ได้ทุกแถว (ไม่ล้างออร่า + ยืดอายุออร่า +1 รอบ)`;
      break;
    case 'fire_bolt':
      dynamicDescription = `ยิงเวทไฟ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ Rank 1–3 + แปะ [ติดไฟ] (ระเหย 1.75× / ละลาย 2.0×)`;
      break;
    case 'fire_wall':
      dynamicDescription = `เผา 2 ช่องติดกัน ${pct(multiplier)} DMG (ACC ${accuracy}) + เผาต่อเนื่อง ${pct(burnDotMultiplier ?? 0.38)} ATK นาน ${burnDotTurns} เทิร์นและคง [ติดไฟ]`;
      break;
    case 'pyroclasm':
      dynamicDescription = `Ultimate: พายุไฟ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ใส่ทั้ง 4 แถว (ระเบิดระเหย/ละลายยกแผง!)`;
      break;
    case 'water_ball':
      dynamicDescription = `ยิงบอลน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ได้ทุกแถว + แปะ [เปียกชุ่ม] (ระเหย 1.75×)`;
      break;
    case 'ice_lance':
      dynamicDescription = `ยิงหอกน้ำแข็งเป้าเดี่ยว ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) ได้ทุกแถว + แปะ [หนาวเย็น] (ละลาย 2.0× / แช่แข็ง)`;
      break;
    case 'chain_lightning':
      dynamicDescription = `ยิงสายฟ้า ${pct(multiplier)} DMG (ACC ${accuracy}) + ชิ่งช่องข้างเคียง + แปะ [ประจุไฟฟ้า] (โอเวอร์โหลด / ชาร์จไฟฟ้า)`;
      break;
    case 'elemental_catalyst':
      dynamicDescription = `แพร่ออร่าธาตุจากเป้าหมายลามใส่ศัตรูทั้ง 4 ช่อง + ทำดาเมจธาตุนั้น ${pct(multiplier)} ATK ทุกตัว!`;
      break;
    case 'purifying_stream':
      dynamicDescription = `ยิงสายน้ำ ${pct(multiplier)} DMG (ACC ${accuracy}) ได้ทุกแถว + แปะ [เปียกชุ่ม] + ฮีลเพื่อนเลือดน้อยสุด 30% ATK`;
      break;
    case 'healing_tide':
      dynamicDescription = `ฟื้นฟู HP เพื่อน 1 คน ${pct(multiplier)} ATK (Triage +40% เมื่อ HP < 40% หรือ Death's Door) + ล้างเผา/ช็อต`;
      break;
    case 'sanctuary_light':
      dynamicDescription = `ฟื้นฟู HP ทั้งทีม ${pct(multiplier)} ATK + ล้างออร่าฝั่งเรา + ต้านทุกธาตุ +${buff?.allResFlat}% (${buff?.turns} เทิร์น)`;
      break;
    case 'divine_miracle':
      dynamicDescription = `Ultimate: ฟื้นฟู HP ทั้งทีม ${pct(multiplier)} ATK (รวมโบนัส Triage!) + ล้างสถานะเผา/ช็อต/ออร่าทั้งหมด`;
      break;
    case 'blessing_of_haste':
      dynamicDescription = `เพิ่ม +${buff?.atkPct}% ATK, +${buff?.speedFlat} SPD, +${buff?.critRateFlat}% CRIT (${buff?.turns} เทิร์น) + ดึงลำดับเทิร์นเพื่อนขึ้นถัดไปทันที!`;
      break;
    case 'judgment_bolt':
      dynamicDescription = `ฟ้าผ่า ${pct(multiplier)} DMG (ACC ${accuracy}, +${critMod}% CRIT) + แปะ [ประจุไฟฟ้า] + ลดต้านทานทุกธาตุศัตรู -15%`;
      break;
    case 'baptismal_wave':
      dynamicDescription = `ซัดคลื่นน้ำ ${pct(multiplier)} DMG ใส่ Rank 1–2 + แปะ [เปียกชุ่ม] + แปะ [เสียหลัก]`;
      break;
  }

  let nextLevelPreview: string | null = null;
  if (!skill.ascendancyId && level < 3) {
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
    if (next.selfShieldRatio && selfShieldRatio && next.selfShieldRatio > selfShieldRatio) {
      changes.push(`เกราะตัวเอง ${pct(selfShieldRatio)} → ${pct(next.selfShieldRatio)} Max HP`);
    }
    if (next.buff?.protFlat && buff?.protFlat && next.buff.protFlat > buff.protFlat) {
      changes.push(`PROT +${buff.protFlat}% → +${next.buff.protFlat}%`);
    }
    if (next.guardSelfProtFlat > guardSelfProtFlat) {
      changes.push(`ผู้คุ้มครองได้ PROT +${next.guardSelfProtFlat}%`);
    }
    if (next.buff?.atkPct && buff?.atkPct && next.buff.atkPct > buff.atkPct) {
      changes.push(`ATK +${buff.atkPct}% → +${next.buff.atkPct}%`);
    }
    if (next.buff?.allResFlat && buff?.allResFlat && next.buff.allResFlat > buff.allResFlat) {
      changes.push(`ต้านธาตุ +${buff.allResFlat}% → +${next.buff.allResFlat}%`);
    }
    if (next.riposteTurns && riposteTurns && next.riposteTurns > riposteTurns) {
      changes.push(`Riposte นาน ${riposteTurns} → ${next.riposteTurns} เทิร์น`);
    } else if (next.tauntTurns && tauntTurns && next.tauntTurns > tauntTurns) {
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
    selfShieldRatio,
    riposteTurns,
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
  if (skill.ascendancyId) return { ok: false, reason: 'สกิลนี้ปลดล็อกจากผังคลาสย่อย' };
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
