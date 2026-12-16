# GEMINI.md — Project: Radiant Spire (RPG-2D)

> สรุปบริบทโปรเจกต์ ขั้นตอนการทำงานตาม SDLC โครงสร้างโค้ด วิธีรันแอปบน Windows PowerShell และผลการทดสอบทั้งหมด

---

## 1. ภาพรวมโปรเจกต์และเอกสารออกแบบ (Documentation Map)

- **แนวเกม:** Solo-player High Fantasy 4v4 Turn-Based Party Dungeon Crawler (ระบบแถว Rank 1–4 สไตล์ *Darkest Dungeon* แบบไม่มี Stress, ไม่มี Mana ใช้ Cooldown + Ultimate, คอมโบธาตุสไตล์ *Genshin*, อุปกรณ์สุ่มสเตตัสสไตล์ *Path of Exile*, เดิมพันสูงแบบ Death's Door / Retreat vs Party Wipe Permadeath)
- **เอกสาร Full Spec (V1 — 100 ชั้น, 6 อาชีพไร้ความแรร์ + 12 คลาสย่อยสไตล์ PoE, 4 ธาตุคอมโบสมมาตร 6 คู่, 6 ช่องอุปกรณ์):**
  - `V1/docs/00-index.md`, `V1/docs/01-overview.md`, `V1/docs/02-combat.md`, `V1/docs/03-classes-skills.md`, `V1/docs/classes/01-tank.md`–`06-rogue.md`, `V1/docs/04-items-poe.md`, `V1/docs/05-dungeon-town.md`, `V1/docs/06-lore-and-art-direction.md`, `V1/docs/07-elemental-combos.md`
- **เอกสารและโค้ด Solo-Dev Prototype (V0.8 on `V0.5/` — 10 ชั้น, 3 อาชีพชุดสกิลใหม่ + 6 คลาสย่อย PoE, 4 ธาตุ 6 คอมโบ, คู่มือ Codex 7 หมวด + ดูคอมโบธาตุระหว่างต่อสู้):**
  - สเปก: `V0.5/GDD-V0.5.md`
  - โค้ดแอปพลิเคชัน PC Desktop: `V0.5/` (Electron + React 18 + TypeScript + Vite)

---

## 2. สรุปการทำงานตาม SDLC (V0.5 PC Desktop App)

### Phase 1: Requirement Analysis & Planning
- เก็บ Requirement ทั้งฝั่ง Game Design (`docs/` และ `V0.5/GDD-V0.5.md`) และฝั่ง Technical Architecture (PC Desktop Application เท่านั้น, Clean Stylized UI + SVG โค้ดล้วน, ภาษาไทย, LocalStorage + Export/Import JSON, ไม่มีเสียงใน V0.5)
- ตรวจสอบสภาพแวดล้อมเครื่องพัฒนา (มี Node.js & npm พร้อมใช้งาน) จึงเลือก **Electron + Vite + React + TypeScript** พร้อมแยก Pure Game Engine (`src/engine/`) ออกจาก UI
- จัดทำและได้รับอนุมัติแผนงาน (`implementation_plan.md`) ก่อนเริ่มเขียนโค้ด

### Phase 2: Implementation (`V0.5/` — อัปเกรดสู่ V0.8 Ascendancy, 6-Combo Combat & Radiant Codex)
- **Desktop Shell (`V0.5/electron/`):** `main.cjs` (หน้าต่าง PC `1280×800`, ปิด menu bar, โหลด Vite dev หรือ `dist/index.html`) และ `preload.cjs`
- **V0.8 Redesigned 3-Role Skills, 6 PoE-Style Ascendancies & 4-Element 6-Combo Engine:**
  - `V0.5/src/data/skills.ts` — รื้อสกิลทั้ง 3 อาชีพใหม่เน้น Party Synergy ไร้ Stack (`แทงก์`: Riposte + Shield Hook + Frost Bulwark; `นักเวท`: 4 ธาตุ Fire/Water/Ice Lance/Chain Lightning + Elemental Catalyst แพร่ออร่าทั้งแผง; `หมอ`: Purifying Stream + Triage Heal +40% + Blessing of Haste ดึงลำดับเทิร์นเพื่อน + Judgment Bolt + Baptismal Wave) พร้อมระบบจัดสกิลลงสนาม **`4 Active + 1 Ultimate`**
  - `V0.5/src/data/ascendancies.ts` — **6 คลาสย่อยสไตล์ PoE** (เลือกถาวรที่ `LV.3`, รับแต้มทีละ +2 ที่ `LV.3/5/7/9 = 8 แต้ม` บนผัง 12 โหนด): `Aegis Warden` / `Vengeance Dreadnought` (แทงก์), `Elementalist` / `Summoner` (นักเวท พร้อม **Summon Layer 1–2 ช่อง**), `Radiant Saint` / `Radiant Inquisitor` (หมอ)
  - `V0.5/src/engine/combat.ts` — ครบ **6 คอมโบธาตุแบบสมมาตร** (`Vaporize 1.75×`, `Melt 2.00×`, `Freeze` มอนข้ามเทิร์น / บอส `-4 SPD`, `Overload 65% + ทลาย Shield 2.5×`, `Electro-Charged 45% ชิ่ง+ตัวเปียก + ช็อต 2 เทิร์น`, `Superconduct 40% + ลด PROT -30%`), **Summon Layer** (โกเลมรับดาเมจแนวหน้า 30% + ภูตแปะน้ำ + สั่งระเบิดพลีชีพ), Riposte, Turn Pull, Overheal Shield, Brand + Atonement, และ Auto-Migration เซฟเดิมใน `storage.ts`
  - `V0.5/src/data/guideCodex.ts` & `V0.5/src/components/common/GuideCodexModal.tsx` — **คัมภีร์คู่มือเกม (Radiant Codex)** แยก **7 หมวดหมู่** (สถานที่ในเมือง, ระบบอัปเวล & สกิล, อุปกรณ์ & การตีบวก, ธาตุ & สถานะ, คอมโบธาตุ 6 คู่, อาชีพ & คลาสย่อย, กติกาต่อสู้ & Death's Door) พร้อม **ช่องค้นหาคำสำคัญทันที** และเปิดจาก `TopBar` (`📖 คู่มือเกม`) หรือปุ่ม **`⚡ คอมโบธาตุ`** บนแถบ Turn Ribbon ในสนามรบ (พร้อมไฮไลต์คอมโบที่ปิดได้จริงจากออร่าบนตัวศัตรู!)
  - `V0.5/src/components/character/CharacterAscendancyTab.tsx` & `HeroDetailModal.tsx` — แท็บที่ 4 **`คลาสย่อย`** ในหน้าจัดการตัวละคร + แถบจัดสกิล `4 Active + 1 Ultimate` ใน `CharacterSkillTreeTab.tsx` + ไอคอนครบ 6 ประเภทธาตุใน `Icons.tsx`
- **V0.6–V0.7 Pixel Art Town Hub & 4 Full-Screen Scenes (`V0.5/public/assets/pixel/`):**
  - `town-hub.png`, `guild-interior.png`, `forge-interior.png`, `temple-interior.png`, `dungeon-gate.png`
  - `PersistentRosterRail.tsx`, `TownHubView.tsx`, `GuildPanel.tsx`, `ForgeShopPanel.tsx` (Buy-Only Shop), `TemplePanel.tsx` (Drag & Drop ชุบชีวิต), `DungeonGatePanel.tsx` (Drag & Drop Rank 1–4)

### Phase 3: Testing & Verification (ผลการทดสอบจริงบน Windows PowerShell — V0.8)

| รายการทดสอบ | คำสั่งที่ใช้รัน | ผลลัพธ์ |
| :--- | :--- | :--- |
| **TypeScript Strict Check + Production Build** | `npm run build` (`tsc --noEmit && vite build`) | **PASSED** (0 errors, 72 modules, `dist/` พร้อมใช้) |
| **Electron Script Syntax Check** | `node --check electron/main.cjs; node --check electron/preload.cjs` | **PASSED** (exit code 0) |
| **Unit, Integration & Balance Tests (Vitest)** | `npm test` (`vitest run`) | **PASSED — 9/9 files, 44/44 tests** |
| **UI & E2E Tests (Playwright Headless)** | `npm run test:e2e` (`playwright test`) | **PASSED — 4/4 tests, 0 console/page errors** |

**ชุดทดสอบที่ผ่านทั้งหมด:**
1. `V0.5/tests/unit/ascendancy-and-loadout.test.ts` (6 tests) — 6 คอมโบธาตุแบบสมมาตร (Player vs Enemy Tuning), Boss Freeze (`-4 SPD`), Overload ทลาย Shield `2.5×`, Superconduct `-30% PROT`, สกิลใหม่ (Riposte, Shield Hook, Elemental Catalyst, Blessing Turn Pull), ปลดล็อกคลาสย่อย LV.3 ถาวร + 8 แต้ม PoE, Loadout `4 Active + 1 Ultimate`, Summon Layer + Detonate, Overheal Shield, Brand of Judgment และ Auto-migration เซฟ V0.7 → V0.8
2. `V0.5/tests/unit/stats-and-items.test.ts` (6 tests) — ล็อก Main 1 อาวุธ/เกราะ, สุ่ม Main 2 ตรง Pool ทุกช่อง, เพดานตีบวก `Common +1 / Rare +3 / Epic +5`, Substat ออกซ้ำได้, สูตร Genshin HP/ATK/RES/CRIT DMG และ SPD→DODGE%
3. `V0.5/tests/unit/balance-simulation.test.ts` (1 test) — จำลองและตรวจสอบสมดุลต้นเกม/กลางเกม/ท้ายเกม
4. `V0.5/tests/unit/forge-shop.test.ts` (7 tests) — สุ่มสินค้าอุปกรณ์, ซื้ออุปกรณ์/หินตีบวก/ยาต้านธาตุ, พกลงดันและใช้ในสนามรบ
5. `V0.5/tests/unit/hero-traits-and-rarity.test.ts` (7 tests) — สเกลสเตตัส, นิสัย EXP/Stat/Gold, บอร์ดรับสมัคร 4 คน & รีเฟรช
6. `V0.5/tests/unit/combat-mechanics.test.ts` (7 tests) — คอมโบ Vaporize 1.75× แบบสมมาตร, Launch Rank + Move/Push, กำแพงไฟ + บอลน้ำ, Floor Scaling และ AI ศัตรู
7. `V0.5/tests/unit/death-and-stakes.test.ts` (3 tests) — Death's Door + Deathblow Res decay, ตาย 1–3 คนถอยกลับชุบที่วิหาร, Party Wipe Permadeath + Anti Soft-lock
8. `V0.5/tests/unit/storage.test.ts` (5 tests) — Save/Load, JSON Export/Import, ปฏิเสธ JSON เสียหาย และ Auto-migrate เซฟเดิมอย่างปลอดภัย
9. `V0.5/tests/integration/dungeon-progression.test.ts` (2 tests) — Flow ผสมสกิล → อีเวนต์ → Checkpoint ชั้น 5 → บอสชั้น 10 และสวมใส่ของดรอปทันทีหลังจบห้อง
10. `V0.5/tests/e2e/game-flow.spec.ts` (4 Playwright Headless tests) — ทดสอบ V0.8 Guide Codex 7 หมวด + ค้นหาคำสำคัญ, เลือกคลาสย่อย PoE (`Summoner`) + ปลดโหนด + จัด Loadout 4+1, เปิดปุ่ม `⚡ คอมโบธาตุ` ระหว่างต่อสู้พร้อมแถบออร่าสด, หน้าตัวละคร 4 แท็บ, ร้านค้า Buy-Only, กิลด์, วิหารชุบชีวิต, และ Drag & Drop อุปกรณ์หลังจบห้อง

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
