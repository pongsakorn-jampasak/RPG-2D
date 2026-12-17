import type { BossArtifactDef, EquipmentItem } from '../types/game';

/**
 * 10 One-Time Boss Artifacts across Floors 5 -> 50
 * Floors 30, 40, 50 are the signature Artifacts of the first 3 Deadly Sin Bosses!
 */
export const BOSS_ARTIFACTS: Record<string, BossArtifactDef> = {
  artifact_f05_ember_crest: {
    id: 'artifact_f05_ember_crest',
    bossId: 'flame_goblin_knight',
    floor: 5,
    name: 'ตราอัศวินกอบลินเพลิง',
    nameEn: 'Flame Knight Crest',
    lore: 'ตราเหล็กหลอมจากเกราะของอัศวินกอบลินผู้เฝ้าผนึกชั้นที่ 5',
    uniqueEffectSummary: '+15% โบนัสไฟ · ปิดคอมโบธาตุได้รับเกจ Ultimate เพิ่ม +10%',
    baseStats: { atkFlat: 10, fireDmgPct: 15, fireRes: 12 },
    reforgeGoldCost: 180,
    reforgeShardCost: 6,
  },
  artifact_f10_vine_heart: {
    id: 'artifact_f10_vine_heart',
    bossId: 'ancient_vine_lord',
    floor: 10,
    name: 'แก่นเถาวัลย์แสงอรุณ',
    nameEn: 'Heart of the Ancient Vine',
    lore: 'หัวใจพฤกษาโบราณที่หล่อเลี้ยงป่าแสงอรุณใต้หอคอย',
    uniqueEffectSummary: '+10% Max HP · ฟื้นฟู HP ตนเอง 6% ทุกต้นเทิร์น',
    baseStats: { hpFlat: 45, hpPct: 10, waterRes: 15 },
    reforgeGoldCost: 260,
    reforgeShardCost: 8,
  },
  artifact_f15_glacier_sigil: {
    id: 'artifact_f15_glacier_sigil',
    bossId: 'glacier_warden',
    floor: 15,
    name: 'ตราน้ำแข็งนิรันดร์',
    nameEn: 'Glacier Warden Sigil',
    lore: 'ผลึกเยือกแข็งที่ไม่เคยละลายแม้ในเปลวไฟ',
    uniqueEffectSummary: '+10% PROT · เมื่อเข้าสู่ Death\'s Door แช่แข็งผู้โจมตี 1 ครั้ง/ไฟต์',
    baseStats: { prot: 10, iceRes: 25, iceDmgPct: 15 },
    reforgeGoldCost: 340,
    reforgeShardCost: 10,
  },
  artifact_f20_lich_phylactery: {
    id: 'artifact_f20_lich_phylactery',
    bossId: 'abyssal_lich',
    floor: 20,
    name: 'ผอบวิญญาณราชันย์อันเดด',
    nameEn: 'Phylactery of the Seal',
    lore: 'ภาชนะผนึกวิญญาณของราชาอันเดดแห่งชั้นที่ 20',
    uniqueEffectSummary: '+18% คอมโบธาตุ · ป้องกัน Deathblow อัตโนมัติ 1 ครั้ง/ไฟต์ (ฟื้น 20% HP)',
    baseStats: { atkPct: 12, reactionDmgPct: 18, lightningRes: 18 },
    reforgeGoldCost: 420,
    reforgeShardCost: 12,
  },
  artifact_f25_crimson_baton: {
    id: 'artifact_f25_crimson_baton',
    bossId: 'phantom_conductor',
    floor: 25,
    name: 'คทาอำนวยเพลงสีชาด',
    nameEn: 'Crimson Conductor Baton',
    lore: 'คทาควบคุมจังหวะแห่งโรงละครหน้ากากเลือด',
    uniqueEffectSummary: '+3 SPD · ทุกครั้งที่ขยับหรือถูกสลับตำแหน่ง Rank ได้เกจ Ult +15%',
    baseStats: { speed: 3, critRate: 8, acc: 10 },
    reforgeGoldCost: 520,
    reforgeShardCost: 14,
  },
  artifact_f30_asmodeus_masque: {
    id: 'artifact_f30_asmodeus_masque',
    bossId: 'sin_asmodeus',
    floor: 30,
    sinLabel: 'บาปแห่งราคะ (Lust)',
    name: 'หน้ากากละครของแอสโมเดียส',
    nameEn: "Asmodeus's Masque",
    lore: 'หน้ากากสามเศียรของจอมปีศาจแห่งราคะ เปี่ยมด้วยเสน่ห์และกลลวง',
    uniqueEffectSummary: 'Sin Relic: +12% CRIT RATE · +25% CRIT DMG · โจมตีเป้าหมายติดสถานะใดๆ แรงขึ้น +15%',
    baseStats: { atkPct: 14, critRate: 12, critDmg: 25, speed: 2 },
    reforgeGoldCost: 700,
    reforgeShardCost: 18,
  },
  artifact_f35_butcher_cleaver_charm: {
    id: 'artifact_f35_butcher_cleaver_charm',
    bossId: 'rot_butcher',
    floor: 35,
    name: 'เครื่องรางปังตอเน่าเปื่อย',
    nameEn: 'Rot Butcher Cleaver Charm',
    lore: 'ชิ้นส่วนเหล็กอาบพิษของเพชฌฆาตผู้เฝ้าทางเข้าบึงตะกละ',
    uniqueEffectSummary: '+16% ATK · การโจมตีปกติ/สกิลกายภาพแปะ [เลือดไหล] 2 เทิร์น',
    baseStats: { atkFlat: 24, atkPct: 16, hpPct: 10 },
    reforgeGoldCost: 760,
    reforgeShardCost: 20,
  },
  artifact_f40_beelzebub_chalice: {
    id: 'artifact_f40_beelzebub_chalice',
    bossId: 'sin_beelzebub',
    floor: 40,
    sinLabel: 'บาปแห่งตะกละ (Gluttony)',
    name: 'จอกตะกละแห่งเบลเซบับ',
    nameEn: 'Chalice of Beelzebub',
    lore: 'จอกทมิฬที่ไม่เคยอิ่มหนำ ดูดกลืนทั้งพลังชีวิตและคำสาป',
    uniqueEffectSummary: 'Sin Relic: +18% Max HP · ดูดเลือด (Lifesteal) 10% จากทุกดาเมจ + ต้านทาน Heal Cut 50%',
    baseStats: { hpFlat: 90, hpPct: 18, healBonusPct: 18, waterRes: 20, fireRes: 15 },
    reforgeGoldCost: 900,
    reforgeShardCost: 24,
  },
  artifact_f45_archon_aegis: {
    id: 'artifact_f45_archon_aegis',
    bossId: 'vault_archon',
    floor: 45,
    name: 'โล่ตราคลังอาร์คอน',
    nameEn: 'Vault Archon Aegis',
    lore: 'โล่ทองคำบริสุทธิ์ของผู้พิทักษ์หน้าประตูท้องพระคลังแมมมอน',
    uniqueEffectSummary: '+12% PROT · เริ่มทุกการต่อสู้ด้วยเกราะ Shield 20% Max HP และ +15% ต้านทุกธาตุ',
    baseStats: { prot: 12, fireRes: 15, waterRes: 15, iceRes: 15, lightningRes: 15 },
    reforgeGoldCost: 960,
    reforgeShardCost: 26,
  },
  artifact_f50_mammon_scale: {
    id: 'artifact_f50_mammon_scale',
    bossId: 'sin_mammon',
    floor: 50,
    sinLabel: 'บาปแห่งโลภะ (Greed)',
    name: 'ตราชั่งทองคำของแมมมอน',
    nameEn: "Mammon's Golden Scale",
    lore: 'ตราชั่งทองคำแท้ของเจ้าชายแห่งเงินตรา ชั่งน้ำหนักระหว่างความมั่งคั่งกับพลังทำลายล้าง',
    uniqueEffectSummary: 'Sin Relic: +20% ATK · +25% Reaction DMG · +25% ทองดรอปทั้งปาร์ตี้ & ทะลุเกราะ PROT 15%',
    baseStats: { atkFlat: 32, atkPct: 20, reactionDmgPct: 25, critRate: 10, speed: 3 },
    reforgeGoldCost: 1200,
    reforgeShardCost: 30,
  },
};

export const BOSS_ARTIFACT_LIST = Object.values(BOSS_ARTIFACTS).sort(
  (a, b) => a.floor - b.floor
);

export function getArtifactByBossId(bossId: string): BossArtifactDef | undefined {
  return BOSS_ARTIFACT_LIST.find((a) => a.bossId === bossId);
}

export function createArtifactEquipmentItem(
  artifactId: string,
  instanceId?: string
): EquipmentItem | null {
  const def = BOSS_ARTIFACTS[artifactId];
  if (!def) return null;
  return {
    id: instanceId ?? `relic_${def.id}_${Math.random().toString(36).slice(2, 7)}`,
    name: def.name,
    slot: 'artifact',
    rarity: 'artifact',
    itemLevel: def.floor,
    upgradeLevel: 0,
    baseStats: { ...def.baseStats },
    affixes: [],
    sellValue: 0, // Boss Artifacts cannot be accidentally sold!
    artifactId: def.id,
    uniqueEffectSummary: def.uniqueEffectSummary,
    bossFloor: def.floor,
  };
}
