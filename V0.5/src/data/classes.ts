import type { ClassDef, ClassId } from '../types/game';

export const CLASS_ORDER: ClassId[] = ['tank', 'mage', 'healer'];

export const CLASSES: Record<ClassId, ClassDef> = {
  tank: {
    id: 'tank',
    name: 'แทงก์',
    nameEn: 'Tank',
    role: 'แนวหน้าคุมแถว & ปกป้องทีม',
    preferredRanks: [1, 2],
    baseStats: {
      maxHp: 130,
      dmgMin: 15,
      dmgMax: 21,
      prot: 15,
      dodge: 6,
      speed: 5,
      accMod: 4,
      crit: 6,
      moveRes: 45,
    },
    accentColor: '#60a5fa',
  },
  mage: {
    id: 'mage',
    name: 'นักเวท',
    nameEn: 'Mage',
    role: 'ดาเมจหลัก & คอมโบไฟ-น้ำ',
    preferredRanks: [2, 3, 4],
    baseStats: {
      maxHp: 88,
      dmgMin: 24,
      dmgMax: 34,
      prot: 4,
      dodge: 12,
      speed: 7,
      accMod: 6,
      crit: 10,
      moveRes: 20,
    },
    accentColor: '#fb923c',
  },
  healer: {
    id: 'healer',
    name: 'หมอ',
    nameEn: 'Healer',
    role: 'ฟื้นฟูช่วยหลุด Death\'s Door & แปะธาตุน้ำ',
    preferredRanks: [3, 4],
    baseStats: {
      maxHp: 98,
      dmgMin: 17,
      dmgMax: 23,
      prot: 8,
      dodge: 10,
      speed: 6,
      accMod: 5,
      crit: 7,
      moveRes: 25,
    },
    accentColor: '#34d399',
  },
};

export const HERO_NAME_POOL: Record<ClassId, string[]> = {
  tank: ['อาร์เธอร์', 'โรแลนด์', 'การ์เร็ต', 'วัลคอร์', 'บรันน์', 'เซดริก'],
  mage: ['ไลรา', 'เอลารา', 'ซอลาริส', 'เมอร์ลิน', 'คาเอล', 'เซเรน่า'],
  healer: ['ไอริส', 'คลาร่า', 'ลูเมน', 'เอเวลีน', 'โซเฟีย', 'ออร่า'],
};
