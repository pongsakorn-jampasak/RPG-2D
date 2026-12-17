import type { ElementAura } from '../types/game';

export type GuideCategoryId =
  | 'town'
  | 'progression'
  | 'equipment'
  | 'elements'
  | 'combos'
  | 'classes'
  | 'combat'
  | 'sins';

export interface GuideEntry {
  title: string;
  badge?: string;
  body: string;
  bullets?: string[];
  keywords: string[];
}

export interface GuideCategory {
  id: GuideCategoryId;
  label: string;
  icon: string;
  shortDesc: string;
  entries: GuideEntry[];
}

export interface ElementalComboGuideItem {
  id: string;
  elements: [ElementAura, ElementAura];
  nameTh: string;
  nameEn: string;
  tag: string;
  headline: string;
  playerEffect: string;
  bossOrExtraNote: string;
  keywords: string[];
}

export const ELEMENTAL_COMBO_GUIDE: ElementalComboGuideItem[] = [
  {
    id: 'vaporize',
    elements: ['fire', 'water'],
    nameTh: 'ระเหย',
    nameEn: 'Vaporize',
    tag: 'Burst 1.75×',
    headline: 'คูณดาเมจฮิตปิดคอมโบ 1.75×',
    playerEffect: 'ฮิตปิดคอมโบแรงขึ้น 1.75× (+Reaction DMG%) และคืนเกจ Ult +15%',
    bossOrExtraNote: 'แปะง่าย ใช้ง่าย เหมาะเป็นคอมโบเบิร์สต์หลักของทุกปาร์ตี้',
    keywords: ['vaporize', 'ระเหย', 'ไฟ', 'น้ำ', '1.75'],
  },
  {
    id: 'melt',
    elements: ['fire', 'ice'],
    nameTh: 'ละลาย',
    nameEn: 'Melt',
    tag: 'Max Burst 2.00×',
    headline: 'คูณดาเมจฮิตปิดคอมโบ 2.00× (แรงที่สุด!)',
    playerEffect: 'ฮิตปิดคอมโบแรงขึ้น 2.00× (+Reaction DMG%) — ปิดบอสได้รุนแรงที่สุดในเกม',
    bossOrExtraNote: 'ใช้คู่ Frost Arrow, Ice Lance, Rime Backstab หรือ Frost Bulwark',
    keywords: ['melt', 'ละลาย', 'ไฟ', 'น้ำแข็ง', '2.0'],
  },
  {
    id: 'freeze',
    elements: ['water', 'ice'],
    nameTh: 'แช่แข็ง',
    nameEn: 'Freeze',
    tag: 'Hard CC',
    headline: 'มอนข้าม 1 เทิร์น / บอส -4 SPD',
    playerEffect: 'มอนสเตอร์ทั่วไปถูกแช่แข็งข้าม 1 เทิร์นและขยับแถวไม่ได้ (กันซ้ำ 1 รอบหลังหลุด)',
    bossOrExtraNote: 'บอสแช่ไม่ได้แต่โดนลด SPD -4 นาน 2 เทิร์น · กับดักน้ำแข็งปิดกลางเทิร์นได้!',
    keywords: ['freeze', 'แช่แข็ง', 'น้ำ', 'น้ำแข็ง', 'spd'],
  },
  {
    id: 'overload',
    elements: ['fire', 'lightning'],
    nameTh: 'โอเวอร์โหลด',
    nameEn: 'Overload',
    tag: 'Shield Break 2.5×',
    headline: 'ระเบิด 65% ATK + ทลาย Shield 2.5×!',
    playerEffect: 'ระเบิดไฟ 65% ATK (ไม่แปะออร่าซ้ำ) + สแปลชช่องข้าง 50% + ทลายเกราะ Shield แรง 2.5×!',
    bossOrExtraNote: 'แก้ทางเกราะทองคำของแมมมอน (ชั้น 50) และหุ่นยนต์ทองคำโดยตรง!',
    keywords: ['overload', 'โอเวอร์โหลด', 'ไฟ', 'สายฟ้า', 'shield', 'แมมมอน'],
  },
  {
    id: 'electro_charged',
    elements: ['water', 'lightning'],
    nameTh: 'ชาร์จไฟฟ้า',
    nameEn: 'Electro-Charged',
    tag: 'Chain AoE DoT',
    headline: 'ชิ่ง 45% ATK + ช็อต 40% ATK (2 เทิร์น)',
    playerEffect: 'ชิ่งสายฟ้า 45% ATK ไปช่องข้างเคียงและทุกตัวที่เปียก + ช็อตต่อเนื่อง 2 เทิร์น',
    bossOrExtraNote: 'ล้างฝูงศัตรู 4 ตัวได้ไวมากเมื่อคู่กับ Elemental Catalyst แพร่น้ำ',
    keywords: ['electro', 'ชาร์จไฟฟ้า', 'น้ำ', 'สายฟ้า', 'ช็อต'],
  },
  {
    id: 'superconduct',
    elements: ['ice', 'lightning'],
    nameTh: 'นำไฟฟ้ายิ่งยวด',
    nameEn: 'Superconduct',
    tag: 'Shred -30% PROT',
    headline: 'ระเบิดเย็น 40% ATK + ลด PROT -30%',
    playerEffect: 'ระเบิดเย็น 40% ATK ใส่เป้า + ช่องข้างเคียง และลดเกราะ PROT -30% นาน 2 เทิร์น',
    bossOrExtraNote: 'คู่หูสุดโหดของทีมกายภาพ (นักดาบ + นักธนู + โจร) เพื่อเจาะเกราะบอสชั้นลึก!',
    keywords: ['superconduct', 'นำไฟฟ้ายิ่งยวด', 'น้ำแข็ง', 'สายฟ้า', 'prot'],
  },
];

export const GUIDE_CATEGORIES: GuideCategory[] = [
  {
    id: 'town',
    label: 'สถานที่ในเมือง',
    icon: '🏰',
    shortDesc: 'ภาพรวม 4 สถานที่หลักในนครเรเดียนต์, ปูมหลังไร้กาชา, Relic Vault และบำบัดนิสัย',
    entries: [
      {
        title: 'กิลด์นักผจญภัย (Guild Hall)',
        badge: 'ครบ 6 อาชีพ · ไร้ความแรร์',
        body: 'ฮีโร่ทุกตัวในอาชีพเดียวกันมี Base Stats เท่ากัน 100% แยกเอกลักษณ์ด้วย 8 ปูมหลัง (Background) + นิสัย (Quirks)',
        bullets: [
          'บอร์ดรับสมัครหมุนเวียนครบทั้ง 6 อาชีพ: แทงก์, นักดาบ, นักเวท, นักบวช, นักธนู, โจร',
          'หากตายยกตี้จนไม่เหลือคนพร้อมสู้ กิลด์เปิดจ้างฟรีป้องกันเกมตันเสมอ',
        ],
        keywords: ['กิลด์', 'จ้าง', 'รับสมัคร', 'ปูมหลัง', '6 อาชีพ', 'background'],
      },
      {
        title: 'โรงตีเหล็ก & คลังอาร์ติแฟกต์ (Forge & Relic Vault)',
        badge: '5 Tier · Relic Vault',
        body: 'ซื้ออุปกรณ์สเกลตามชั้นสูงสุด (iLvl 1–50), หินตีบวก, ยาต้านธาตุ และกู้คืน Boss Artifacts ที่ขึ้นทะเบียนไว้',
        bullets: [
          'Boss Artifact ที่พากลับเมืองแล้วจะขึ้นทะเบียนใน Relic Vault สามารถหลอมคืนได้หากทำหายจาก Party Wipe',
          'การตีบวกอุปกรณ์และการสวมใส่ทำได้โดยตรงในหน้าตัวละคร',
        ],
        keywords: ['โรงตีเหล็ก', 'ร้านค้า', 'relic', 'artifact', 'ตีบวก'],
      },
      {
        title: 'วิหารแห่งแสง (Sanctuary Temple)',
        badge: 'ชุบชีวิต + บำบัดนิสัยเสีย',
        body: 'ชุบชีวิตเพื่อนที่พาร่างกลับมาจากดันเจี้ยน และบำบัดนิสัยเสีย (Negative Quirks) ด้วย 80 ทอง',
        bullets: [
          'ลากฮีโร่สีเทาที่เสียชีวิตลงบนแท่นพิธีเพื่อชุบชีวิตด้วยหยดน้ำตาฟีนิกซ์ + ทอง (คง LV. และสกิล 100%)',
          'สามารถบำบัดนิสัยเสีย เช่น เรียนรู้ช้า, มือสั่น, กลัวความมืด ให้ฮีโร่ที่ยังมีชีวิตได้ทันที',
        ],
        keywords: ['วิหาร', 'ชุบชีวิต', 'ฟีนิกซ์', 'บำบัดนิสัย', 'quirk'],
      },
      {
        title: 'ประตูทางลงหอคอย 50 ชั้น (Dungeon Gate)',
        badge: 'Checkpoint ทุก 5 ชั้น',
        body: 'จัดปาร์ตี้ 4 คนใน Rank 1–4 และเลือกวาร์ป Checkpoint (ชั้น 1 ถึง 45) ครอบคลุม 5 เขตไบโอม',
        bullets: [
          'ปลดล็อก Checkpoint ทุกๆ 5 ชั้น (5, 10, 15, 20, 25, 30, 35, 40, 45)',
          'บอสบาปทั้ง 3 ตัวแรกเฝ้าอยู่ที่ชั้น 30 (แอสโมเดียส), ชั้น 40 (เบลเซบับ), และชั้น 50 (แมมมอน)',
        ],
        keywords: ['ประตู', 'ดันเจี้ยน', 'checkpoint', '50 ชั้น'],
      },
    ],
  },
  {
    id: 'progression',
    label: 'อัปเวล & คลาสย่อย',
    icon: '✦',
    shortDesc: 'Max LV.20 · โบนัสเลเวลคี่ · ปลดล็อกคลาสย่อยถาวรที่ LV.5 (8 แต้มสไตล์ PoE)',
    entries: [
      {
        title: 'เลเวลสูงสุด LV.20 & คลาสย่อยปลดล็อกที่ LV.5',
        badge: 'LV.5 / 9 / 13 / 17 = 8 แต้ม',
        body: 'ทุกเลเวลคี่ (LV.3..19) ได้โบนัส Base HP/ATK ประจำอาชีพ และเมื่อถึง LV.5 เลือก 1 จาก 2 คลาสย่อยถาวร',
        bullets: [
          'รับแต้มคลาสย่อยทีละ +2 ที่ LV.5, LV.9, LV.13, และ LV.17 รวม 8 แต้ม',
          'จัดชุดสกิลลงสนามได้ 4 Active + 1 Ultimate จากสกิลหลักและสกิลเฉพาะของคลาสย่อย',
        ],
        keywords: ['เลเวล', 'lv20', 'lv5', 'คลาสย่อย', 'ascendancy', 'loadout'],
      },
    ],
  },
  {
    id: 'equipment',
    label: 'อุปกรณ์ & Artifact',
    icon: '⚔️',
    shortDesc: '3 ช่องหลัก (อาวุธ/เกราะ/ประดับ) + ช่องที่ 4 Boss Artifact (10 ชิ้นดรอปครั้งเดียว)',
    entries: [
      {
        title: 'โครงสร้าง 3 ช่องหลัก + 1 ช่อง Boss Artifact (5 Tiers)',
        badge: '4 Slots · iLvl 1–50',
        body: 'อุปกรณ์แบ่ง 5 Tier ตามความลึก (ชั้น 1–10 / 11–20 / 21–30 / 31–40 / 41–50) รองรับโบนัสและต้านทานครบ 4 ธาตุ',
        bullets: [
          'เพดานตีบวก: Common +1 · Rare +3 · Epic +5 (เปิด Substat 1 แถวต่อขั้น ซ้ำค่าเดิมได้)',
          'ช่องที่ 4 สำหรับ Boss Artifact โดยเฉพาะ — ไม่สามารถขายหรือย่อยทิ้งได้',
        ],
        keywords: ['อุปกรณ์', 'อาวุธ', 'เกราะ', 'ประดับ', 'tier', 'ตีบวก'],
      },
      {
        title: '10 Boss Artifacts (ดรอปครั้งเดียวไม่ซ้ำ)',
        badge: 'One-Time Drop',
        body: 'บอสทุกๆ 5 ชั้น (ชั้น 5 → 50) ดรอป Artifact ประจำตัว 1 ครั้งต่อเซฟ (หากกลับมาฆ่าซ้ำจะได้ทองและหินตีบวกแทน)',
        bullets: [
          'ชั้น 30: หน้ากากละครของแอสโมเดียส (+12% CRIT, +25% CRIT DMG, ตีเป้าติดสถานะแรง +15%)',
          'ชั้น 40: จอกตะกละแห่งเบลเซบับ (ดูดเลือด Lifesteal 10% + ต้าน Heal Cut 50%)',
          'ชั้น 50: ตราชั่งทองคำของแมมมอน (+20% ATK, +25% Reaction DMG, ทะลุเกราะ 15%, +25% ทองดรอป)',
        ],
        keywords: ['artifact', 'relic', 'บอส', 'แอสโมเดียส', 'เบลเซบับ', 'แมมมอน'],
      },
    ],
  },
  {
    id: 'elements',
    label: 'ธาตุ & สถานะ',
    icon: '✨',
    shortDesc: '4 ธาตุหลักทำคอมโบ + สถานะประสานทีมไร้ Stack ที่ไม่ล้างออร่าธาตุของเพื่อน',
    entries: [
      {
        title: 'สถานะประสานทีม V1.0 (ไม่ล้างออร่า 4 ธาตุหลัก)',
        badge: 'Party Synergy',
        body: 'กายภาพ, แสง, พิษ, เลือดไหล, คำสาป และสถานะกระดานทั้งหมดไม่ล้างออร่า 🔥💧❄️⚡ ของเพื่อนร่วมทีม',
        bullets: [
          '🎯 [Mark] (นักธนู): ทั้งทีมได้ +15% CRIT RATE, เป้าลด PROT -10% & DODGE -20%',
          '🪤 [Rank Trap] (นักธนู): วางบนช่อง Rank 1–4 ศัตรู — ระเบิดเมื่อศัตรูโดนผลัก/ดึงมาเหยียบ + นักธนูยิงซ้ำฟรี!',
          '⚔️ [Chaser] (นักดาบ): ฟันซ้ำฟรีเมื่อเพื่อนตีด้วยธาตุ/คริใส่ Rank 1–2',
          '👤 [Stealth] (โจร): กันศัตรูเล็งเป้าเดี่ยว + ตีออกจากพรางตัวการันตีคริ 100%',
          '🩸 [Bleed]: ระเบิดดาเมจ 2× ทันทีเมื่อศัตรูถูกผลัก/ดึงขยับแถว!',
          '☠️ [Poison]: ซ้อนไม่จำกัด Stack! ลดผลฮีลศัตรู -8%/Stack (สูงสุด -60% แก้ทางเบลเซบับ!)',
          '🕯️ [Curse]: ลด ATK -20%, CRIT -15% และเร่งดาเมจ DoT ทั้งทีม +35%',
        ],
        keywords: ['mark', 'trap', 'chaser', 'stealth', 'bleed', 'poison', 'curse', 'สถานะ'],
      },
    ],
  },
  {
    id: 'combos',
    label: 'คอมโบธาตุ 6 คู่',
    icon: '⚡',
    shortDesc: 'ตารางปฏิกิริยา 4 ธาตุแบบสมมาตร 1 คู่ = 1 ชื่อ = 1 ผลลัพธ์ (ไฮไลต์ตามออร่าสดในสนาม!)',
    entries: [],
  },
  {
    id: 'classes',
    label: '6 อาชีพ & 12 คลาสย่อย',
    icon: '🛡️',
    shortDesc: 'บทบาทและคลาสย่อยสไตล์ PoE ครบทั้ง 6 อาชีพหลัก',
    entries: [
      {
        title: '1. แทงก์ (Tank) · Aegis Warden / Vengeance Dreadnought',
        badge: 'Rank 1–2',
        body: 'Guard คุ้มครอง, Riposte สวนกลับ, ดึง/ผลักแถว และแปะน้ำ/น้ำแข็ง',
        bullets: [
          'Aegis Warden: Guard 2 คน, สะท้อนน้ำแข็ง, กันตาย Death\'s Door แทนเพื่อน',
          'Vengeance Dreadnought: แปลง DODGE เป็น PROT (เพดาน 82%), Riposte ไฟคู่หน้า + เลือดไหล',
        ],
        keywords: ['แทงก์', 'tank', 'aegis', 'dreadnought'],
      },
      {
        title: '2. นักดาบ (Swordsman) · Tempest Blade Dancer / Crimson Bloodblade',
        badge: 'Rank 1–2',
        body: 'รำดาบสลับแถว (Rank Dance) + ฟันตามเพื่อน (Chaser) + ไฟ/สายฟ้า/เลือดไหล',
        bullets: [
          'Tempest Blade Dancer: Chaser 2 ครั้ง/รอบ + เปลี่ยนธาตุปิดคอมโบอัตโนมัติ + เอื้อมฟัน Rank 3 + Dodge สวนกลับ',
          'Crimson Bloodblade: เลือดไหลระเบิด 2× เมื่อโดนผลัก, แลกเลือดตีแรง, บ้าคลั่ง +45% ATK บน Death\'s Door + ดูดเลือด',
        ],
        keywords: ['นักดาบ', 'swordsman', 'blade dancer', 'bloodblade', 'chaser', 'bleed'],
      },
      {
        title: '3. นักเวท (Mage) · Elementalist / Summoner',
        badge: 'Rank 2–4',
        body: 'ครบ 4 ธาตุ + Elemental Catalyst แพร่ออร่าทั้ง 4 ช่อง',
        bullets: [
          'Elementalist: คอมโบติดคริได้, ปิดคอมโบครั้งแรกไม่ล้างออร่า, เจาะ Res -20%, อัลติปริซึม',
          'Summoner: Summon Layer 1–2 ช่อง (โกเลมรับดาเมจ 30% + ภูตวารีแปะน้ำ) + ระเบิดพลีชีพหมู่',
        ],
        keywords: ['นักเวท', 'mage', 'elementalist', 'summoner'],
      },
      {
        title: '4. นักบวช (Cleric) · Radiant Saint / Radiant Inquisitor',
        badge: 'Rank 3–4',
        body: 'Triage Heal +40%, ดึงลำดับเทิร์นเพื่อน (Turn Pull) และล้างดีบัฟ',
        bullets: [
          'Radiant Saint: ฮีลล้นเป็นเกราะ 50%, กันตายอัตโนมัติ, ส่งต่อฮีล/บัฟข้างแถว',
          'Radiant Inquisitor: แปลง 100% Heal% เป็นดาเมจแสง/สายฟ้า + ตราพิพากษาตีแล้วฮีลทีม',
        ],
        keywords: ['นักบวช', 'หมอ', 'cleric', 'saint', 'inquisitor'],
      },
      {
        title: '5. นักธนู (Archer) · Deadeye Sniper / Warden Trapper',
        badge: 'Rank 3–4',
        body: 'Hunter\'s Mark, Over-Crit เกิน 100%, วางกับดัก Rank Trap & ศรธาตุ',
        bullets: [
          'Deadeye Sniper: Over-Crit เจาะเกราะ, ยิงทะลุเป้า Mark, ฆ่ารีเซ็ต CD, แปลง ACC เป็น CRIT, Far Shot',
          'Warden Trapper: วางกับดัก 2 ช่อง, กับดักธาตุน้ำแข็งปิดคอมโบกลางเทิร์น, ยิงซ้ำลูกโซ่เมื่อเพื่อนปิดคอมโบ',
        ],
        keywords: ['นักธนู', 'archer', 'deadeye', 'trapper', 'over-crit', 'กับดัก'],
      },
      {
        title: '6. โจร (Rogue) · Shadow Phantom / Venom Saboteur',
        badge: 'Rank 1–3',
        body: 'เร็วที่สุด, เปิดเกมแปะ [เสียหลัก], พรางตัว Stealth & พิษ/คำสาป',
        bullets: [
          'Shadow Phantom: ร่างเงาฟันซ้ำ 50%, หลบเข้าพรางตัว+สวนกลับ, ทะลุ Taunt, แปลงความเร็วเป็นดาเมจ',
          'Venom Saboteur: ทุกฮิตแปะพิษไม่จำกัด Stack (ตัดฮีล & ลด PROT), พิษติดคริ, ระเบิดพิษรวดเดียว+แพร่กระจาย',
        ],
        keywords: ['โจร', 'rogue', 'shadow phantom', 'venom saboteur', 'stealth', 'poison'],
      },
    ],
  },
  {
    id: 'combat',
    label: 'กติกาต่อสู้',
    icon: '💀',
    shortDesc: 'Rank 1–4, Cooldown/Ultimate, Death\'s Door และความเสี่ยง Party Wipe',
    entries: [
      {
        title: 'Death\'s Door · ถอยกลับ vs ตายยกตี้ (Party Wipe)',
        badge: 'High Stakes',
        body: 'เลือด 0 ติด Death\'s Door ก่อนตายจริง (ทอย Deathblow Res 65% ลด -10%/ครั้ง)',
        bullets: [
          'ตาย 1–3 คนแล้วถอยกลับ: เก็บของทั้งหมด + EXP + Artifact กลับเมืองได้ และชุบเพื่อนที่วิหาร',
          'ตายยกตี้ 4 คน (Party Wipe): ตัวละครและของชุดนั้นหายถาวร (คลังเมือง, Checkpoint และ Relic Vault ยังอยู่)',
        ],
        keywords: ['deaths door', 'party wipe', 'ถอยกลับ', 'ตาย'],
      },
    ],
  },
  {
    id: 'sins',
    label: 'บอส 3 บาปแรก',
    icon: '👑',
    shortDesc: 'กลไกและวิธีรับมือจอมปีศาจบาปที่ 1–3 (ชั้น 30 · 40 · 50) ในแพตช์ V1.0',
    entries: [
      {
        title: 'ชั้น 30: แอสโมเดียส (Asmodeus · บาปแห่งราคะ)',
        badge: 'Sin #1 · Lust',
        body: 'จอมปีศาจ 3 เศียรที่สลับเฟสทุกรอบ ดึงแนวหลังมาหน้า และแปะ [โซ่ลุ่มหลง] เชื่อมดาเมจเพื่อนที่ยืนติดกัน',
        bullets: [
          'แพ้ทางธาตุน้ำ (-15%) และน้ำแข็ง (-15%) · พกสกิลขยับแถวหรือ Cleanse แก้โซ่ลุ่มหลง',
          'ดรอป Boss Artifact: หน้ากากละครของแอสโมเดียส',
        ],
        keywords: ['asmodeus', 'แอสโมเดียส', 'ราคะ', 'ชั้น 30', 'บอส'],
      },
      {
        title: 'ชั้น 40: เบลเซบับ (Beelzebub · บาปแห่งตะกละ)',
        badge: 'Sin #2 · Gluttony',
        body: 'เขมือบ Buff และ Shield ของทีมเปลี่ยนเป็น HP + สะสมขั้นตีแรง พร้อมแปะพิษและลดผลฮีล -40% ทั้งทีม',
        bullets: [
          'แพ้ทางธาตุไฟ (-20%) · ใช้โจร Venom Saboteur ซ้อนพิษตัดฮีลบอสกลับได้สูงสุด -60%!',
          'ดรอป Boss Artifact: จอกตะกละแห่งเบลเซบับ',
        ],
        keywords: ['beelzebub', 'เบลเซบับ', 'ตะกละ', 'ชั้น 40', 'บอส'],
      },
      {
        title: 'ชั้น 50: แมมมอน (Mammon · บาปแห่งโลภะ) — V1.0 Final Boss',
        badge: 'Sin #3 · Greed',
        body: 'กางเกราะ Shield ทองคำหนา, ผนึกอุปกรณ์ 1 ช่องชั่วคราว, และท่าใหญ่ Golden Toll แรงตามทองในกระเป๋า Run!',
        bullets: [
          'ใช้ปุ่ม [💰 จ่ายภาษี 100G] ระหว่างสู้เพื่อลดความรุนแรงของ Golden Toll ลง 40% ในรอบนั้น',
          'ใช้คอมโบ Overload (🔥+⚡) ทลายเกราะ Shield ทองคำแรง 2.5×!',
          'ดรอป Boss Artifact: ตราชั่งทองคำของแมมมอน (จบเนื้อหาชั้น 50 ของ V1.0)',
        ],
        keywords: ['mammon', 'แมมมอน', 'โลภะ', 'ชั้น 50', 'บอส', 'overload'],
      },
    ],
  },
];
