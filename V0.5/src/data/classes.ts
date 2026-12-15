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
      atk: 18,
      def: 20,
      speed: 5,
    },
    accentColor: '#3b82f6',
  },
  mage: {
    id: 'mage',
    name: 'นักเวท',
    nameEn: 'Mage',
    role: 'ดาเมจหลัก & คอมโบไฟ-น้ำ',
    preferredRanks: [2, 3, 4],
    baseStats: {
      maxHp: 85,
      atk: 28,
      def: 8,
      speed: 7,
    },
    accentColor: '#f97316',
  },
  healer: {
    id: 'healer',
    name: 'หมอ',
    nameEn: 'Healer',
    role: 'ฟื้นฟูช่วยหลุด Death\'s Door & แปะธาตุน้ำ',
    preferredRanks: [3, 4],
    baseStats: {
      maxHp: 95,
      atk: 20,
      def: 12,
      speed: 6,
    },
    accentColor: '#10b981',
  },
};

export const HERO_NAME_POOL: Record<ClassId, string[]> = {
  tank: ['อาร์เธอร์', 'โรแลนด์', 'การ์เร็ต', 'วัลคอร์', 'บรันน์', 'เซดริก'],
  mage: ['ไลรา', 'เอลารา', 'ซอลาริส', 'เมอร์ลิน', 'คาเอล', 'เซเรน่า'],
  healer: ['ไอริส', 'คลาร่า', 'ลูเมน', 'เอเวลีน', 'โซเฟีย', 'ออร่า'],
};
