# GEMINI.md — Project: Radiant Spire (RPG-2D)

> สรุปบริบทโปรเจกต์ ขั้นตอนการทำงานตาม SDLC โครงสร้างโค้ด วิธีรันแอปบน Windows PowerShell และผลการทดสอบทั้งหมด

---

## 1. ภาพรวมโปรเจกต์และเอกสารออกแบบ (Documentation Map)

- **แนวเกม:** Solo-player High Fantasy 4v4 Turn-Based Party Dungeon Crawler (ระบบแถว Rank 1–4 สไตล์ *Darkest Dungeon* แบบไม่มี Stress, ไม่มี Mana ใช้ Cooldown + Ultimate, คอมโบธาตุสไตล์ *Genshin*, อุปกรณ์สุ่มสเตตัสสไตล์ *Path of Exile*, เดิมพันสูงแบบ Death's Door / Retreat vs Party Wipe Permadeath)
- **เอกสาร Full Spec (V1 — 100 ชั้น, 6 อาชีพ, 4 ธาตุ, 6 ช่องอุปกรณ์):**
  - `docs/00-index.md`, `docs/01-overview.md`, `docs/02-combat.md`, `docs/03-classes-skills.md`, `docs/04-items-poe.md`, `docs/05-dungeon-town.md`
- **เอกสารและโค้ด Solo-Dev Prototype (V0.5 — 10 ชั้น, 3 อาชีพ, 2 ธาตุ, 3 ช่องอุปกรณ์):**
  - สเปก: `V0.5/GDD-V0.5.md`
  - โค้ดแอปพลิเคชัน PC Desktop: `V0.5/` (Electron + React 18 + TypeScript + Vite)

---

## 2. สรุปการทำงานตาม SDLC (V0.5 PC Desktop App)

### Phase 1: Requirement Analysis & Planning
- เก็บ Requirement ทั้งฝั่ง Game Design (`docs/` และ `V0.5/GDD-V0.5.md`) และฝั่ง Technical Architecture (PC Desktop Application เท่านั้น, Clean Stylized UI + SVG โค้ดล้วน, ภาษาไทย, LocalStorage + Export/Import JSON, ไม่มีเสียงใน V0.5)
- ตรวจสอบสภาพแวดล้อมเครื่องพัฒนา (มี Node.js & npm พร้อมใช้งาน) จึงเลือก **Electron + Vite + React + TypeScript** พร้อมแยก Pure Game Engine (`src/engine/`) ออกจาก UI
- จัดทำและได้รับอนุมัติแผนงาน (`implementation_plan.md`) ก่อนเริ่มเขียนโค้ด

### Phase 2: Implementation (`V0.5/` — อัปเกรดต่อเนื่องสู่ V0.6 Pixel City Hub & 4 Locations)
- **Desktop Shell (`V0.5/electron/`):** `main.cjs` (หน้าต่าง PC `1280×800`, ปิด menu bar, โหลด Vite dev หรือ `dist/index.html`) และ `preload.cjs`
- **V0.6 Pixel Art Town Hub & 4 Full-Screen Scenes (`V0.5/public/assets/pixel/`):**
  - `town-hub.png` (ทิวทัศน์ลานกลางเมืองเรเดียนต์สไตล์ 16-bit/32-bit HD Pixel Art พร้อมน้ำพุกลางเมือง, หอคอยเรเดียนต์, และอาคารสำคัญ 4 แห่ง)
  - `guild-interior.png` (ภายในสมาคมนักผจญภัยพร้อมบอร์ดรับสมัครและเคาน์เตอร์)
  - `forge-interior.png` (ภายในโรงตีเหล็กพร้อมเตาหลอม ทั่ง และชั้นอาวุธ)
  - `temple-interior.png` (ภายในวิหารแห่งแสงพร้อม **รูปปั้นเทวทูตสีทอง** กลางแท่นบูชาและกระจกสี)
  - `dungeon-gate.png` (ปากถ้ำทางเข้าดันเจี้ยนพร้อมซุ้มหินโบราณและผลึกคริสตัลเรืองแสง)
- **Data-Driven Configs (`V0.5/src/types/`, `V0.5/src/data/`):**
  - `game.ts` — Data Models รองรับการขยายเป็น V1 (`secondaryClassId: null`, Array-based classes/slots/elements) พร้อม **13 Combat Stats** (`HP, HP%, ATK Flat, ATK%, PROT%, DODGE% จาก SPD, ACC%, CRIT RATE 5%..100%, CRIT DMG 150%+ ไม่จำกัดเพดาน, SPD เริ่ม 10, โบนัสไฟ%, โบนัสน้ำ%, โบนัสฮีล%`) และ **2 Resistances** (`ต้านไฟ, ต้านน้ำ` — ตัด Deathblow/Move Res ออก)
  - `classes.ts`, `skills.ts`, `traits.ts` — 3 อาชีพหลัก (แทงก์, นักเวท, หมอ) ค่าตั้งต้น `SPD 10 / CRIT RATE 5% / CRIT DMG 150%` แต่แยก Base HP/ATK ชัดเจน, เริ่มต้นที่ Node กายภาพแกนกลาง, สเกลสกิล `LV.1 → LV.3`, **3 ระดับความแรร์ตัวละคร (`Common / Rare / Epic`)** และ **10 นิสัยเฉพาะตัว**
  - `items.ts` — อุปกรณ์ 3 ช่อง **ไม่จำกัดอาชีพ**, 3 ระดับพร้อมเพดานตีบวกแยกกัน (**`Common +1` / `Rare +3` / `Epic +5`**), **Main Stat 2 ค่าตามสูตร Genshin** (อาวุธล็อก Main 1 = `ATK Flat`, เกราะล็อก Main 1 = `HP Flat`, ประดับสุ่ม Main 1/2 จาก Pool), ตีบวกเพิ่ม Main Stat + **ปลดล็อก Substat ทีละ 1 ช่อง (ออกซ้ำได้สูงสุด 1/3/5 ช่อง)**
  - `monsters.ts`, `events.ts` — มอนสเตอร์ 5 ชนิด + มินิบอสชั้น 5 (`380 HP`) + บอสชั้น 10 (`980 HP`, ขนาด 2 ช่อง) ปรับสมดุลเข้ากับสูตร Genshin × Darkest Dungeon และอีเวนต์ในห้อง 3 แบบ
- **Pure Game Engine (`V0.5/src/engine/`, `V0.5/src/state/`):**
  - `rng.ts`, `stats.ts` (สูตร **Genshin**: `MaxHP = BaseHP×(1+HP%)+FlatHP`, `TotalATK = (BaseATK+WeaponMain1)×(1+ATK%)+SubATK`, `DODGE% = SPD/(SPD+90)×100` เพดาน 55%, `Genshin Piecewise RES`), `items.ts`, `combat.ts` (4v4 Rank 1–4, **Darkest Dungeon Hit vs DODGE & PROT% + Genshin ElemBonus%, HealingBonus%, Uncapped CRIT DMG%**, Death's Door คงที่ 65%, Global Taunt, Pass Turn), `dungeon.ts`, `town.ts`, `storage.ts` (Auto-save + Auto-migration `normal/magic/rare → common/rare/epic`, `dmg/maxHp/accMod/crit → atkFlat/hpFlat/acc/critRate`)
- **PC UI & Pixel Art Visuals (`V0.5/src/components/`, `V0.5/src/styles/main.css`):**
  - ธีม **V0.6 Pixel RPG Frames (Beveled Pixel Borders) + Illuminated Obsidian Grimoire**
  - คอมโพเนนต์กลาง: **`HeroDetailModal.tsx` (หน้าต่างตัวละครสไตล์ Darkest Dungeon)**, **`ItemCompareCard.tsx`**, **`RankDots.tsx`**, `TopBar.tsx`
  - **ระบบเมือง V0.6.5 (Minimal Pixel City, Persistent Right Roster Rail & Drag-and-Drop):**
    - `PersistentRosterRail.tsx` (แถบรายชื่อฮีโร่ด้านขวาเปิดค้างทุกหน้า แสดงแบบ Minimal เฉพาะ รูป, ชื่อ, LV, อาชีพ, ระดับ — ฮีโร่ที่ตายแสดงเป็นสีเทา Grayscale และลากวางข้ามสถานที่ได้ทันที)
    - `TownScreen.tsx` & `TownHubView.tsx` (คุมการสลับระหว่าง `hub` และ 4 สถานที่คู่กับแถบขวาเปิดค้าง, กลับจากดันเจี้ยนหรือกดเริ่มเกมใหม่จะกลับมาที่ **ลานกลางเมือง** เสมอ, กด `Esc` กลับลานเมืองได้)
    - `LocationSceneShell.tsx` (กรอบฉากพื้นหลัง Pixel Art เต็มจอสำหรับทั้ง 4 สถานที่แบบ Minimal ไม่บังฉาก พร้อมปุ่ม `◀ ลานเมือง` และปุ่มสลับสถานที่ด่วน)
    - `GuildPanel.tsx` + `SkillTreeView.tsx` (สไตล์ Darkest Dungeon Guild: **ช่อง Drop Slot 1 ช่อง** ลากฮีโร่มาฝึกสกิลรูปเพชร/ใส่ของด้วยกริดไอคอน + แท็บ **รับสมัครสไตล์ Stage Coach** เรียงแถวสะอาดตา)
    - `ForgeShopPanel.tsx` + `ItemIcon.tsx` + `ItemTile.tsx` + `ItemInspectorCard.tsx` (สไตล์ **Genshin Impact**: หมวดหมู่อาวุธ/เกราะ/ประดับ + กริดไอคอนสี่เหลี่ยมโชว์แค่ Icon, LV, +ตีบวก, Main Stat หลัก แล้วคลิกดูรายละเอียด 2 Main Stats & 5 ช่อง Substat / ตีบวก / ซื้อของด้านขวา)
    - `TemplePanel.tsx` (วิหารแห่งแสง — เปิดหน้าต่างฉากโชว์ **รูปปั้นเทวทูตสีทอง** เต็มตัวเหนือ **ช่องแท่น Drag-and-Drop** สำหรับลากฮีโร่สีเทาที่ตายมาชุบชีวิต)
    - `DungeonGatePanel.tsx` (ทางเข้าดันเจี้ยน — **4 ช่อง Drag-and-Drop Rank 1–4** ลากฮีโร่จากแถบขวาจัดทีมก่อนออกสำรวจ, เลือกชั้น 1 หรือ Checkpoint ชั้น 5)
  - ดันเจี้ยน & สนามรบ 4v4: `DungeonScreen.tsx`, **`CombatArena.tsx`**, `EventModal.tsx`, **`RunModals.tsx`**

### Phase 3: Testing & Verification (ผลการทดสอบจริงบน Windows PowerShell — V0.6)

| รายการทดสอบ | คำสั่งที่ใช้รัน | ผลลัพธ์ |
| :--- | :--- | :--- |
| **TypeScript Strict Check + Production Build** | `npm run build` (`tsc --noEmit && vite build`) | **PASSED** (0 errors, 64 modules, `dist/` พร้อมใช้) |
| **Electron Script Syntax Check** | `node --check electron/main.cjs; node --check electron/preload.cjs` | **PASSED** (exit code 0) |
| **Unit, Integration & Balance Tests (Vitest)** | `npm test` (`vitest run`) | **PASSED — 8/8 files, 36/36 tests** |
| **UI & E2E Tests (Playwright Headless)** | `npm run test:e2e` (`playwright test`) | **PASSED — 3/3 tests, 0 console/page errors** |

**ชุดทดสอบที่ผ่านทั้งหมด:**
1. `V0.5/tests/unit/stats-and-items.test.ts` (6 tests) — ล็อก Main 1 อาวุธ/เกราะ, สุ่ม Main 2 ตรง Pool ทุกช่อง, เพดานตีบวก `Common +1 / Rare +3 / Epic +5`, Substat ออกซ้ำได้, สูตร Genshin HP/ATK/RES/CRIT DMG และ SPD→DODGE%
2. `V0.5/tests/unit/balance-simulation.test.ts` (1 test) — จำลองและตรวจสอบสมดุลต้นเกม (`Common +0` vs ชั้น 1), กลางเกม (`Rare +3` vs มินิบอสชั้น 5), ท้ายเกม (`Epic +5` vs บอสชั้น 10) และปริมาณฮีล/เพดาน DODGE%
2. `V0.5/tests/unit/forge-shop.test.ts` (5 tests) — สุ่มสินค้าอุปกรณ์โรงตีเหล็ก 4 ชิ้น (อาวุธ/เกราะ/ประดับ), ซื้ออุปกรณ์เข้าคลังเมือง, ปฏิเสธเมื่อทองไม่พอ, รีเฟรชสินค้า 25G, และ Auto-migrate เซฟ V0.5 เดิม
3. `V0.5/tests/unit/hero-traits-and-rarity.test.ts` (7 tests) — สเกลสเตตัสตาม Hero Rarity (`Common < Rare < Epic`), นิสัย *เรียนรู้ช้า (`-25% EXP`)* / *หัวไว (`+25% EXP`)*, นิสัย Stat & Gold, บอร์ดรับสมัคร 4 คน & รีเฟรช
4. `V0.5/tests/unit/combat-mechanics.test.ts` (7 tests) — ตัวคูณ Vaporize `1.5×/1.75×`, Launch Rank + Move/Push, *กำแพงไฟ* + *บอลน้ำ* ปิดคอมโบระเหย, Floor Scaling และ AI ศัตรูเล็งปิดคอมโบระเหย
5. `V0.5/tests/unit/death-and-stakes.test.ts` (3 tests) — Death's Door + Deathblow Res decay + ฮีลช่วยชีวิต, ตาย 1–3 คนถอยกลับเก็บของ+EXP ครบและชุบที่วิหารคง LV./EXP เดิม, Party Wipe ลบ 4 ตัวและของถาวร + จ้างมือใหม่ฟรีกัน Soft-lock
6. `V0.5/tests/unit/storage.test.ts` (5 tests) — Save/Load, JSON Export/Import, ปฏิเสธ JSON เสียหาย และ Auto-migrate เซฟ V0.5.0 อย่างปลอดภัย
7. `V0.5/tests/integration/dungeon-progression.test.ts` (2 tests) — Flow ผสมสกิล → อีเวนต์ → Checkpoint ชั้น 5 → บอสชั้น 10 และทดสอบสวมใส่อุปกรณ์ดรอปทันทีหลังจบห้อง (`equipRunBagItem`)
8. `V0.5/tests/e2e/game-flow.spec.ts` (3 Playwright Headless tests) — ทดสอบหน้า **ทิวทัศน์ลานกลางเมือง Pixel Art (`town-hub`)**, โหลดภาพ Pixel Art ครบทั้ง 5 ฉาก (`naturalWidth > 0`), คลิกเข้า 4 สถานที่ (กิลด์นักผจญภัย, โรงตีเหล็ก + ซื้ออุปกรณ์/โพชัน/ตีบวก, วิหาร + โชว์รูปปั้นเทวทูต, ทางเข้าดันเจี้ยน + จัดทีมก่อนสำรวจ), สู้ 4v4 แล้วถอยกลับเมืองกลับมาหน้าลานกลางเมืองอัตโนมัติ + Auto-save, Import เซฟ V0.5 เดิมชุบชีวิต LV.4 ในวิหาร, จ้างฟรีฉุกเฉิน, และ Drag & Drop อุปกรณ์หลังจบห้อง

---

## 3. วิธีรันและใช้งานบน Windows PowerShell

เปิด PowerShell ไปที่โฟลเดอร์ `V0.5`:
```powershell
Set-Location 'd:\CODE\RPG-2D\V0.5'
```

- **เปิดเล่นเป็นแอป PC Desktop (Electron + Vite Dev):**
  ```powershell
  npm run electron:dev
  ```
- **เปิดเล่นจาก Production Build ใน Electron:**
  ```powershell
  npm run electron:start
  ```
- **แพ็กเป็นไฟล์ `.exe` (Portable Windows App ไว้ที่ `V0.5\release\`):**
  ```powershell
  npm run electron:build
  ```
- **รันทดสอบทั้งหมด (Unit/Integration + Playwright Headless E2E):**
  ```powershell
  npm test
  npm run test:e2e
  ```
  *(หากต้องการดูภาพการทดสอบ Playwright แบบเปิดหน้าต่าง UI ใช้ `npm run test:e2e:ui`)*
