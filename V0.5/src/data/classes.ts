import type { ClassDef, ClassId } from '../types/game';

export const CLASS_ORDER: ClassId[] = ['tank', 'mage', 'healer'];

export const BASE_HERO_SPEED = 10;
export const BASE_HERO_CRIT_RATE = 5;
export const BASE_HERO_CRIT_DMG = 150;

export const CLASSES: Record<ClassId, ClassDef> = {
  tank: {
    id: 'tank',
    name: 'แทงก์',
    nameEn: 'Tank',
    role: 'แนวหน้าคุ้มครอง (Guard), สวนกลับ (Riposte), ดึง/ผลักแถว & แปะน้ำ/น้ำแข็ง',
    preferredRanks: [1, 2],
    baseStats: {
      maxHp: 135,
      atk: 18,
      prot: 18,
      speed: BASE_HERO_SPEED,
      acc: 2,
      critRate: BASE_HERO_CRIT_RATE,
      critDmg: BASE_HERO_CRIT_DMG,
    },
    accentColor: '#60a5fa',
  },
  mage: {
    id: 'mage',
    name: 'นักเวท',
    nameEn: 'Mage',
    role: 'ดาเมจหมู่ 4 ธาตุ (ไฟ/น้ำ/น้ำแข็ง/สายฟ้า) & แพร่ออร่าธาตุจุดชนวนคอมโบ',
    preferredRanks: [2, 3, 4],
    baseStats: {
      maxHp: 88,
      atk: 26,
      prot: 4,
      speed: BASE_HERO_SPEED,
      acc: 5,
      critRate: BASE_HERO_CRIT_RATE,
      critDmg: BASE_HERO_CRIT_DMG,
    },
    accentColor: '#fb923c',
  },
  healer: {
    id: 'healer',
    name: 'หมอ',
    nameEn: 'Cleric',
    role: 'ฮีลกู้วิกฤต (Triage), ดึงลำดับเทิร์นเพื่อน (Turn Pull) & ซัพพอร์ตน้ำ/สายฟ้า',
    preferredRanks: [3, 4],
    baseStats: {
      maxHp: 102,
      atk: 21,
      prot: 8,
      speed: BASE_HERO_SPEED,
      acc: 4,
      critRate: BASE_HERO_CRIT_RATE,
      critDmg: BASE_HERO_CRIT_DMG,
    },
    accentColor: '#34d399',
  },
};

export const HERO_NAME_POOL: Record<ClassId, string[]> = {
  tank: ['อาร์เธอร์', 'โรแลนด์', 'การ์เร็ต', 'วัลคอร์', 'บรันน์', 'เซดริก'],
  mage: ['ไลรา', 'เอลารา', 'ซอลาริส', 'เมอร์ลิน', 'คาเอล', 'เซเรน่า'],
  healer: ['ไอริส', 'คลาร่า', 'ลูเมน', 'เอเวลีน', 'โซเฟีย', 'ออร่า'],
};
