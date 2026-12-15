import type { RoomEventDef } from '../types/game';

export const ROOM_EVENTS: RoomEventDef[] = [
  {
    id: 'healing_spring',
    title: 'น้ำพุแห่งแสง (Healing Spring)',
    description: 'กลางห้องป่าแสงอรุณมีแอ่งน้ำใสเปล่งประกายอุ่นๆ ไหลรินจากแท่นหินโบราณ',
    choices: [
      {
        id: 'drink',
        label: 'ดื่มน้ำฟื้นฟู',
        description: 'ฟื้นฟู HP เพื่อนที่ยังมีชีวิตทุกคน 40%',
      },
      {
        id: 'bottle',
        label: 'กรอกใส่ขวดพกพา',
        description: 'รับโพชันฟื้นฟูฉุกเฉิน +1 ขวด (สูงสุด 3 ขวด)',
      },
      {
        id: 'bless',
        label: '[อาชีพหมอ] อวยพรน้ำพุศักดิ์สิทธิ์',
        description: 'ฟื้น HP ทั้งทีม 70% และเติม Ultimate Gauge +25% ทุกคน',
        requiresClass: 'healer',
      },
    ],
  },
  {
    id: 'mysterious_chest',
    title: 'หีบสมบัติต้องสงสัย (Mysterious Chest)',
    description: 'หีบไม้หุ้มทองวางอยู่กลางโถง มีประกายเวทไฟอ่อนๆ ลอยวนรอบตัวล็อก',
    choices: [
      {
        id: 'open',
        label: 'เสี่ยงเปิดหีบ',
        description: 'โอกาส 65% ได้อุปกรณ์ Magic/Rare + ทอง / โอกาส 35% โดนกับดักไฟ (-15% HP ทั้งทีม)',
      },
      {
        id: 'ignore',
        label: 'ปล่อยผ่านอย่างปลอดภัย',
        description: 'เดินลงชั้นถัดไปโดยไม่รับความเสี่ยง',
      },
    ],
  },
  {
    id: 'elemental_shrine',
    title: 'แท่นบูชาธาตุ (Elemental Shrine)',
    description: 'แท่นศิลาสลักตราไฟและน้ำส่องแสงสลับกัน รอคอยการตัดสินใจจากปาร์ตี้',
    choices: [
      {
        id: 'offer_blood',
        label: 'ถวายพลังชีวิต 15%',
        description: 'ทุกคนเสีย HP 15% (ไม่ทำให้ตาย) เพื่อรับบัฟ +20% ดาเมจไฟและน้ำ นาน 3 ชั้น',
      },
      {
        id: 'shatter',
        label: 'ทำลายแท่นเพื่อล่าสมบัติ',
        description: 'รับอุปกรณ์ Rare 1 ชิ้น + หินตีบวก 3 ชิ้น แต่ต้องสู้มอนสเตอร์พิทักษ์ 2 ตัว!',
      },
      {
        id: 'pass',
        label: 'เดินผ่าน',
        description: 'ไม่แตะต้องแท่นบูชาและมุ่งหน้าต่อ',
      },
    ],
  },
];
