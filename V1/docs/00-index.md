# Game Design Document (GDD) — สารบัญและแผนพัฒนา

> **สถานะเอกสาร:** Draft V1.2 (Updated with 6 Stackless Party-Synergy Classes, 28-Node Base Trees, 12 PoE-Style Ascendancies & Summon Layer)  
> **แนวเกม:** Solo-Player Turn-Based Party Dungeon Crawler (4v4 Rank-Based)  
> **ธีม:** Two-World Contrast — เมืองวงกลมเรเดียนต์สว่างคึกคักเบื้องบน vs ดันเจี้ยนใต้พิภพ 100 ชั้นมืดมนความตายอยู่เคียงข้าง (HD-2D Pixel Art สไตล์ *Final Fantasy Resonance* — ไม่มีระบบ Stress)

---

## 1. ภาพรวมแกนหลักของเกม (Design Pillars)

1. **Tactical 4v4 Positioning (ตำแหน่งยืนคือกลยุทธ์):** ระบบแถว **Rank 1–4** สไตล์ *Darkest Dungeon* ที่สกิลขึ้นอยู่กับตำแหน่งยืนและเป้าหมาย พร้อมการผลัก ดึง และสลับตำแหน่ง โดยไม่มีระบบความเครียด (Stress)
2. **Accessible Yet Deep Elemental Combat (เข้าใจง่ายแต่คอมโบลึก):** ไม่ใช้ Mana — คุมจังหวะด้วย **Cooldown สกิล + Ultimate Gauge** ผสาน **ระบบธาตุแบบเปิดกว้าง (Extensible Multi-Element — รองรับมากกว่า 4 ธาตุ)** และคอมโบธาตุที่เชื่อมโยงกับการขยับตำแหน่งแถว
3. **Gear-Driven Power & Scarce PoE-Style Skill Trees (เก่งด้วยของ + แต้มสกิลจำกัด + คลาสย่อยสไตล์ PoE):** พลังต่อสู้หลักมาจาก **อุปกรณ์ 6 ช่องสไตล์ Path of Exile** ส่วนตัวละครไร้ระดับความแรร์กาชา (แยกด้วยปูมหลัง + Quirks) อัปเลเวลตันที่ **LV.30** รับ **15 Base SP** (บนผัง 28 โหนด 3 สายลึก — สกิลสำคัญอยู่สุดสาย) + เลือก **1 จาก 2 คลาสย่อยถาวรที่ LV.10** รับ **8 Ascendancy SP** สไตล์ PoE (เลือก Major Notable เปลี่ยนเกมได้ 4 จาก 7 โหนด) และพกลงสนามได้ **4 Active + 1 Ultimate**
4. **High-Stakes Push-Your-Luck Descent (เดิมพันชีวิตทุกก้าวในดันเจี้ยน 100 ชั้น):** ตะลุยแบบเส้นตรง **1 ชั้น = 1 ห้อง** โดยมีจุดเซฟทุก 5 ชั้น หากเพื่อนตาย 1–3 คนยังเลือกถอยกลับเมืองเพื่อรักษาของและนำศพไปชุบด้วยไอเทมหายากมากได้ — แต่หาก **ตายยกตี้ (Party Wipe) ของทั้งหมดหายถาวรและชุบชีวิตไม่ได้**

---

## 2. โครงสร้างชุดเอกสาร (Document Map)

| ลำดับ | ไฟล์เอกสาร | เนื้อหาหลัก |
| :---: | :--- | :--- |
| 00 | [00-index.md](./00-index.md) | สารบัญ, แกนหลัก, แผนแบ่งเฟส (MVP → Full → Future), Acceptance Criteria |
| 01 | [01-overview.md](./01-overview.md) | ธีม High Fantasy, Core Gameplay Loop, User Flow, กฎ Retreat vs Party Wipe และ Edge Cases |
| 02 | [02-combat.md](./02-combat.md) | ระบบต่อสู้ 4v4 Rank 1–4, **Summon Layer**, Speed, Cooldown, Ultimate, 4 ธาตุคอมโบ, สถานะประสานทีมไร้ Stack & Death's Door |
| 03 | [03-classes-skills.md](./03-classes-skills.md) | **ภาพรวมตัวละครไร้ความแรร์ (Background + Quirks), คณิตศาสตร์ Max LV.30 (15 Base SP + 8 PoE Ascendancy SP), 6 อาชีพหลัก + 12 คลาสย่อย และ Party Synergy Matrix** |
| 03a–f | [classes/01-tank.md](./classes/01-tank.md) · [02-swordsman.md](./classes/02-swordsman.md) · [03-mage.md](./classes/03-mage.md) · [04-cleric.md](./classes/04-cleric.md) · [05-archer.md](./classes/05-archer.md) · [06-rogue.md](./classes/06-rogue.md) | เอกสารเจาะลึกผังสกิล **28 โหนด Base Tree** + **14 โหนด × 2 คลาสย่อยสไตล์ PoE** พร้อมผัง Mermaid และตัวอย่าง Build ครบทั้ง 6 อาชีพ |
| 04 | [04-items-poe.md](./04-items-poe.md) | อุปกรณ์ 6 ช่องสไตล์ PoE, ความหายาก, ระบบสุ่ม Prefix/Suffix, ต้านทานธาตุ, Unique และตีบวก |
| 05 | [05-dungeon-town.md](./05-dungeon-town.md) | ดันเจี้ยน 100 ชั้น, จอมปีศาจบาปทั้ง 7 (ชั้น 30–90), อสูรชั้น 100, Boss Artifacts ดรอปครั้งเดียว และเมืองวงกลมเรเดียนต์ |
| 06 | [06-lore-and-art-direction.md](./06-lore-and-art-direction.md) | เนื้อเรื่องนครวงกลมเรเดียนต์, ตำนานจอมปีศาจแห่งบาปทั้ง 7 พร้อมชื่อ/ฉายา/กลไก, ระบบธาตุขยายได้ และ HD-2D Pixel Art Direction |
| 07 | [07-elemental-combos.md](./07-elemental-combos.md) | **ข้อตกลงและสเปกคอมโบธาตุ 6 คู่แบบสมมาตร (`Vaporize 1.75×`, `Melt 2.0×`, `Freeze`, `Overload Shield Break`, `Electro-Charged`, `Superconduct`), สูตรคำนวณ, Fair Enemy Tuning และกฎความหายากธาตุน้ำแข็ง** |

---

## 3. แผนแบ่งเฟสพัฒนา (Development Roadmap)

### Phase 1: V1 MVP (Vertical Slice — พิสูจน์ Core Loop)
- **ดันเจี้ยน:** 10 ชั้นแรก (ไบโอมที่ 1: ป่าแสงอรุณ, เช็กพอยต์ที่ชั้น 5 และบอสชั้น 10)
- **อาชีพ:** ครบ 6 อาชีพหลัก (อาชีพละ 5–6 สกิล + 1 Ultimate) พร้อมระบบอัปเลเวลรับแต้มสกิลผสมอิสระ
- **ระบบต่อสู้:** ครบ 4v4 Rank 1–4, Cooldown, Ultimate Gauge, 4 ธาตุ + 6 คอมโบธาตุ, Death's Door
- **อุปกรณ์:** ครบ 6 ช่อง, 4 ระดับความหายาก (Normal / Magic / Rare / Unique), สุ่ม Prefix/Suffix พื้นฐาน + ตีบวกในเมือง
- **ระบบเมือง & ความตาย:** จัดปาร์ตี้/จ้างฮีโร่, ร้านค้า, ตีบวก, โบสถ์ชุบชีวิต, กฎถอยกลับ vs ตายยกตี้ (Permadeath)
- **อีเวนต์ในห้อง:** ชุดอีเวนต์พื้นฐาน 6–8 รูปแบบ

### Phase 2: Full Release (100 Floors & 12 PoE-Style Ascendancies)
- ขยายครบ **5 ไบโอม 100 ชั้น** (เช็กพอยต์ทุก 5 ชั้น, บอสบาปทั้ง 7 ตั้งแต่ชั้น 30–90, อสูรชั้น 100 และ 20 Boss Artifacts)
- ปลดล็อกครบ **Base Skill Tree 28 โหนด (15 Base SP)** และ **12 คลาสย่อยสไตล์ PoE (8 Ascendancy SP)** ครบทั้ง 6 อาชีพ พร้อมระบบ **Summon Layer** และสถานะเฉพาะทาง
- เพิ่มคลัง Unique Items, Pool ออปชัน Prefix/Suffix ขั้นสูงตาม Item Level (iLvl)
- เพิ่มเนื้อเรื่องหลัก/เควสต์ NPC ในเมืองที่ค่อยๆ ปลดล็อกตามชั้นที่พิชิตได้
- ขยายอีเวนต์ในห้องเฉพาะของแต่ละไบโอม (30+ อีเวนต์)

### Phase 3: Future Expansion (แผนอัปเดตในอนาคต)
- **ระบบคลาสย่อยสายที่ 3 (3rd Ascendancy per Class)** หรือ **คลาสใหม่เพิ่มเติม** บนโครงสร้าง Data-Driven เดิม
- **ระบบ Crafting Currency ขั้นสูงแบบ PoE:** หินรีโรลออปชัน, หินอัปเกรดระดับความหายาก, ช่องฝังรูน/อัญมณี
- **โหมด Endless / New Game+ (หลังชั้น 100)** สำหรับสายฟาร์มของระดับ Endgame

---

## 4. เกณฑ์ตรวจรับงานสำหรับส่งต่อเข้า SDLC (Acceptance Criteria Baseline)

เมื่อนำเอกสารชุดนี้เข้าสู่ขั้นพัฒนา (Phase 1 ของ `sdlc-coding-workflow`) ระบบ V1 MVP ต้องผ่านเกณฑ์ต่อไปนี้:
1. **Party & Roster:** จัดปาร์ตี้ 4 ตัวละคร (ซ้ำอาชีพได้) จัดลำดับ Rank 1–4 และบันทึกตัวสำรองในเมืองได้ถูกต้อง
2. **Rank-Based Combat:** สกิลตรวจสอบ Rank ผู้ใช้และ Rank เป้าหมายได้แม่นยำ สกิลผลัก/ดึง/สลับตำแหน่งอัปเดตแถว 1–4 ทันที
3. **Cooldown & Ultimate:** ไม่มีค่า Mana; สกิลลดคูลดาวน์ถูกต้องทุกเทิร์น และ Ultimate ใช้ได้เมื่อเกจเต็ม 100%
4. **Elemental Combo:** แปะธาตุ 4 ธาตุและเกิดคอมโบธาตุ 6 คู่ตามตาราง พร้อมล้างออร่าธาตุหลังทำคอมโบสำเร็จ
5. **Death's Door & Stakes:**
   - เลือด 0 เข้าสถานะ Death's Door ก่อนตายจริง
   - ตาย 1–3 คนแล้วถอยกลับ: ได้ของทั้งหมด + EXP กลับเมือง, ชั้นรีเซ็ตกลับเช็กพอยต์ล่าสุด, ชุบที่เมืองได้ด้วยไอเทมหายากโดยเลเวลเท่าเดิม
   - ตายยกตี้ 4 คน: ตัวละครทั้ง 4 สูญหายถาวร (ชุบไม่ได้) และของทั้งหมดของชุดนั้นหายไป พร้อมระบบจ้างตัวใหม่ในเมืองไม่ให้เกม Soft-lock
6. **PoE-style Equipment & Free Skill Mixing:** สวมใส่ครบ 6 ช่องคำนวณสเตตัส/ต้านทานธาตุจาก Prefix/Suffix ถูกต้อง และอัปสกิลข้ามธาตุภายในอาชีพ (เช่น *กำแพงไฟ* + *บอลน้ำ*) ได้จริง
7. **Dungeon & Save:** ลงดันทีละชั้น (1 ชั้น = 1 ห้อง), อีเวนต์ในห้องเลือกทางเลือกแล้วเกิดผลลัพธ์จริง, และปลดล็อก Checkpoint เพื่อกลับเมืองได้อย่างปลอดภัยทุก 5 ชั้น
