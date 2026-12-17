import type { RoomEventDef } from '../types/game';

export const ROOM_EVENTS: RoomEventDef[] = [
  {
    id: 'healing_spring',
    title: 'น้ำพุแห่งแสง (Healing Spring)',
    description: 'กลางห้องมีแอ่งน้ำใสเปล่งประกายอุ่นๆ ไหลรินจากแท่นหินโบราณ',
    choices: [
      {
        id: 'drink',
        label: 'ดื่มน้ำฟื้นฟู',
        description: 'ฟื้นฟู HP เพื่อนที่ยังมีชีวิตทุกคน 45%',
      },
      {
        id: 'bottle',
        label: 'กรอกใส่ขวดพกพา',
        description: 'รับโพชันฟื้นฟูฉุกเฉิน +1 ขวด (สูงสุด 3 ขวด)',
      },
      {
        id: 'bless',
        label: '[นักบวช] อวยพรน้ำพุศักดิ์สิทธิ์',
        description: 'ฟื้น HP ทั้งทีม 75% และเติม Ultimate Gauge +30% ทุกคน',
        requiresClass: 'healer',
      },
    ],
  },
  {
    id: 'mysterious_chest',
    title: 'หีบสมบัติต้องสงสัย (Mysterious Chest)',
    description: 'หีบไม้หุ้มทองวางอยู่กลางโถง มีกลไกกับดักและประกายเวทไฟอ่อนๆ ลอยวนรอบตัวล็อก',
    choices: [
      {
        id: 'open',
        label: 'เสี่ยงเปิดหีบ',
        description: 'โอกาส 65% ได้อุปกรณ์ Rare/Epic + ทอง / โอกาส 35% โดนกับดักไฟ (-15% HP ทั้งทีม)',
      },
      {
        id: 'disarm',
        label: '[โจร] ปลดกับดักและไขล็อก 100%',
        description: 'ปลดกับดักไร้รอยขีดข่วน การันตีอุปกรณ์ Rare/Epic + ทองก้อนโต!',
        requiresClass: 'rogue',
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
    description: 'แท่นศิลาสลักตรา 4 ธาตุส่องแสงสลับกัน รอคอยการตัดสินใจจากปาร์ตี้',
    choices: [
      {
        id: 'offer_blood',
        label: 'ถวายพลังชีวิต 15%',
        description: 'ทุกคนเสีย HP 15% (ไม่ทำให้ตาย) เพื่อรับบัฟ +25% ดาเมจธาตุ นาน 4 ชั้น',
      },
      {
        id: 'channel',
        label: '[นักเวท] สกัดพลังธาตุอย่างปลอดภัย',
        description: 'รับบัฟ +25% ดาเมจธาตุ นาน 4 ชั้น โดยไม่เสีย HP และเติม Ult +20% ทั้งทีม',
        requiresClass: 'mage',
      },
      {
        id: 'shatter',
        label: 'ทำลายแท่นเพื่อล่าสมบัติ',
        description: 'รับอุปกรณ์ Epic 1 ชิ้น + หินตีบวก 4 ชิ้น แต่ต้องสู้มอนสเตอร์พิทักษ์!',
      },
      {
        id: 'pass',
        label: 'เดินผ่าน',
        description: 'ไม่แตะต้องแท่นบูชาและมุ่งหน้าต่อ',
      },
    ],
  },
  {
    id: 'stranded_adventurer',
    title: 'นักผจญภัยผู้บาดเจ็บ (Stranded Adventurer)',
    description: 'นักผจญภัยรุ่นพี่นั่งพิงเสาหินด้วยรอยแผลฉกรรจ์ ข้างกายมีถุงเสบียงและเศษผลึกฟีนิกซ์',
    choices: [
      {
        id: 'share_potion',
        label: 'แบ่งปันยาฮีล 1 ขวด',
        description: 'เสียยาฮีล 1 ขวด (ถ้ามี) แลกทองก้อนโต + หินตีบวก +4 + เติม Ult +20%',
      },
      {
        id: 'escort_guard',
        label: '[แทงก์] ตั้งโล่คุ้มกันส่งกลับทางลัด',
        description: 'รับอุปกรณ์ Rare/Epic 1 ชิ้น + ทอง + ฟื้น HP ทั้งทีม 20%',
        requiresClass: 'tank',
      },
      {
        id: 'pass',
        label: 'กล่าวลาและเดินหน้าต่อ',
        description: 'รับเบาะแสเส้นทางและเดินลงชั้นถัดไป',
      },
    ],
  },
  {
    id: 'trial_obelisk',
    title: 'แท่นทดสอบพลังแห่งผนึก (Trial Obelisk)',
    description: 'เสาศิลาโบราณเปล่งแสงสีทองแดง ท้าทายนักรบผู้กล้าให้พิสูจน์ฝีมือ',
    minFloor: 8,
    choices: [
      {
        id: 'duel_trial',
        label: '[นักดาบ] รับคำท้าประลองคมดาบ',
        description: 'ฟันทำลายอักขระทดสอบทันที! รับอุปกรณ์ Epic + หินตีบวก +5 + Ult +35% ทั้งทีม',
        requiresClass: 'swordsman',
      },
      {
        id: 'challenge',
        label: 'ท้าทายผู้พิทักษ์แท่นศิลา',
        description: 'เข้าต่อสู้มอนสเตอร์ชั้นสูง — หากชนะรับของ Epic + หยดน้ำตาฟีนิกซ์ +1!',
      },
      {
        id: 'ignore',
        label: 'ไม่รับคำท้า',
        description: 'สงวนพลังไว้สู้บอสชั้นถัดไป',
      },
    ],
  },
  {
    id: 'hunters_cache',
    title: 'รังเสบียงพรานหอคอย (Ranger Cache)',
    description: 'บนคานหินสูงมีห่อเสบียงและธนูโบราณซุกซ่อนอยู่พ้นมือเอื้อม',
    minFloor: 6,
    choices: [
      {
        id: 'shoot_rope',
        label: '[นักธนู] ยิงศรตัดเชือกแม่นยำ',
        description: 'รับอุปกรณ์ Rare/Epic + ยาต้านธาตุ +1 + ทอง โดยไร้รอยขีดข่วน!',
        requiresClass: 'archer',
      },
      {
        id: 'climb',
        label: 'ปีนเสาหินขึ้นไปหยิบ',
        description: 'รับทองและหินตีบวก +3 แต่เสีย HP 10% จากหินถล่ม',
      },
      {
        id: 'pass',
        label: 'เดินผ่าน',
        description: 'ไม่เสียเวลาปีนป่าย',
      },
    ],
  },
  {
    id: 'wandering_peddler',
    title: 'พ่อค้าพเนจรใต้พิภพ (Wandering Peddler)',
    description: 'พ่อค้าสวมผ้าคลุมหนาตั้งแผงไฟสลัวกลางความมืด พร้อมแลกเปลี่ยนเสบียงและของหายาก',
    minFloor: 12,
    choices: [
      {
        id: 'buy_bundle',
        label: 'ซื้อชุดเสบียงฉุกเฉิน (ใช้ 60 ทองในกระเป๋า Run)',
        description: 'เติมยาฮีล +2 ขวด และยาต้านธาตุ +1 ขวด (หากทองไม่พอจะไม่ได้ซื้อ)',
      },
      {
        id: 'gamble_box',
        label: 'สุ่มกล่องอุปกรณ์ลึกลับ (ใช้ 80 ทองในกระเป๋า Run)',
        description: 'รับอุปกรณ์ Epic ตามชั้นปัจจุบันทันที 1 ชิ้น!',
      },
      {
        id: 'pass',
        label: 'ไม่ซื้ออะไร',
        description: 'เก็บทองไว้ต่อรองกับแมมมอนหรือกลับไปตีบวกที่เมือง',
      },
    ],
  },
  {
    id: 'sin_whisper_altar',
    title: 'แท่นกระซิบแห่งบาป (Altar of Sinful Whispers)',
    description: 'แท่นหินสีดำเปื้อนทองคำและไอหมอกแดง แผ่พลังต้องห้ามจากเหล่าจอมปีศาจแห่งบาป',
    minFloor: 22,
    choices: [
      {
        id: 'embrace_greed',
        label: 'รับพลังต้องห้าม (+ทอง +หินตีบวก)',
        description: 'รับทอง +160 และหินตีบวก +6 แต่ทุกคนเสีย HP 18%',
      },
      {
        id: 'purify_altar',
        label: '[นักบวช] ชำระล้างแท่นบาป',
        description: 'ทำลายคำสาป! ฟื้น HP 50% + รับหยดน้ำตาฟีนิกซ์ +1 (โอกาส 100%)',
        requiresClass: 'healer',
      },
      {
        id: 'pass',
        label: 'ปฏิเสธเสียงกระซิบ',
        description: 'รักษาสติและเดินหน้าต่ออย่างปลอดภัย',
      },
    ],
  },
];
