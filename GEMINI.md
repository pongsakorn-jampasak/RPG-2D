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

### Phase 2: Implementation (`V0.5/` — รวมอัปเดต V0.5.1)
- **Desktop Shell (`V0.5/electron/`):** `main.cjs` (หน้าต่าง PC `1280×800`, ปิด menu bar, โหลด Vite dev หรือ `dist/index.html`) และ `preload.cjs`
- **Data-Driven Configs (`V0.5/src/types/`, `V0.5/src/data/`):**
  - `game.ts` — Data Models รองรับการขยายเป็น V1 (`secondaryClassId: null`, Array-based classes/slots/elements) พร้อม `HeroRarity`, `HeroTraitId`, `RecruitCandidate`
  - `classes.ts`, `skills.ts`, `traits.ts` — 3 อาชีพหลัก (แทงก์, นักเวท, หมอ) × 5 สกิล พร้อมระบบผสมสกิลข้ามธาตุอิสระ (*กำแพงไฟ + บอลน้ำ*), **3 ระดับความแรร์ตัวละคร (`Common / Rare / Epic`)** และ **10 นิสัยเฉพาะตัว** (เช่น *เรียนรู้ช้า `-25% EXP`*, *หัวไว `+25% EXP`*, *บ้าเลือด*, *ร่างยักษ์*, *นักล่าสมบัติ*)
  - `items.ts` — อุปกรณ์ 3 ช่อง (อาวุธ/เกราะ/เครื่องประดับ), 3 ระดับ (Normal/Magic/Rare), 6 Affix Pools (Tier 1/2), ตีบวก `+1..+5`
  - `monsters.ts`, `events.ts` — มอนสเตอร์ 5 ชนิด + มินิบอสชั้น 5 + บอสชั้น 10 (ขนาด 2 ช่อง) ปรับสมดุลให้ท้าทายขึ้น (+13% HP / +10% ATK-DEF ต่อชั้น, ชั้น 1 เริ่ม 3 ตัว, AI เล็งปิดคอมโบระเหยและโฟกัสแถวหลัง) และอีเวนต์ในห้อง 3 แบบ
- **Pure Game Engine (`V0.5/src/engine/`, `V0.5/src/state/`):**
  - `rng.ts`, `stats.ts` (คำนวณ Rarity + Traits + EXP/Gold modifier), `items.ts`, `combat.ts` (4v4 Rank 1–4, Push/Move, Cooldown, Ultimate, คอมโบ **ระเหย Vaporize 1.5× / 1.75×**, Death's Door & Deathblow Res decay, Smarter Enemy AI + ท่าโจมตีฉุกเฉินกัน AI ค้าง), `dungeon.ts` (10 ชั้น, Checkpoint ชั้น 5, **สวมใส่ของดรอปทันทีในหน้าหลังจบห้อง `equipRunBagItem`**, Retreat เก็บของ+EXP ครบ vs Party Wipe ลบตัวและของถาวร), `town.ts` (**บอร์ดรับสมัครฮีโร่ 4 คนพร้อมรีเฟรช**, จ้างมือใหม่ฟรีกัน Soft-lock, ตีบวก/ย่อย/ขาย, วิหารชุบชีวิตคง LV./EXP เดิม), `storage.ts` (Auto-save + JSON Schema Validation + Auto-migration เซฟ V0.5.0)
- **PC UI & SVG Visuals (`V0.5/src/components/`, `V0.5/src/styles/main.css`):**
  - `TopBar.tsx`, `ItemTooltip.tsx`, `Icons.tsx`, `UnitSprite.tsx` (แยกจุดสลับเป็น PNG Sprite ในอนาคต)
  - เมือง 3 เมนู: `TownScreen.tsx`, `GuildPanel.tsx` (บอร์ดรับสมัครแสดงความแรร์และนิสัย), `ForgeShopPanel.tsx`, `TemplePanel.tsx`
  - ดันเจี้ยน & สนามรบ 4v4: `DungeonScreen.tsx`, `CombatArena.tsx`, `EventModal.tsx`, `RunModals.tsx` (โซนสวมใส่อุปกรณ์ดรอปทันทีในหน้าหลังจบห้อง & Checkpoint)

### Phase 3: Testing & Verification (ผลการทดสอบจริงบน Windows PowerShell — V0.5.1)

| รายการทดสอบ | คำสั่งที่ใช้รัน | ผลลัพธ์ |
| :--- | :--- | :--- |
| **TypeScript Strict Check + Production Build** | `npm run build` (`tsc --noEmit && vite build`) | **PASSED** (0 errors, 53 modules, `dist/` พร้อมใช้) |
| **Electron Script Syntax Check** | `node --check electron/main.cjs; node --check electron/preload.cjs` | **PASSED** (exit code 0) |
| **Unit & Integration Tests (Vitest)** | `npm test` (`vitest run`) | **PASSED — 6/6 files, 22/22 tests** |
| **UI & E2E Tests (Playwright Headless)** | `npm run test:e2e` (`playwright test`) | **PASSED — 3/3 tests, 0 console/page errors** |

**ชุดทดสอบที่ผ่านทั้งหมด:**
1. `V0.5/tests/unit/stats-and-items.test.ts` (5 tests) — สุ่ม Affix ตาม Rarity ไม่ซ้ำค่า, ตีบวก `+1..+5`, เพดานต้านทานธาตุ `-50%..+75%`, ย่อยไอเทม, อัปเลเวลให้แต้มสกิลไม่ปั๊ม Base Stat
2. `V0.5/tests/unit/hero-traits-and-rarity.test.ts` (4 tests) — สเกลสเตตัสตาม Hero Rarity (`Common < Rare < Epic`), นิสัย *เรียนรู้ช้า (`-25% EXP`)* / *หัวไว (`+25% EXP`)*, นิสัย Stat & Gold (`บ้าเลือด`, `ร่างยักษ์`, `นักล่าสมบัติ`), บอร์ดรับสมัคร 4 คน & รีเฟรช
3. `V0.5/tests/unit/combat-mechanics.test.ts` (4 tests) — ตัวคูณ Vaporize `1.5×/1.75×`, Launch Rank + Move/Push, *กำแพงไฟ* + *บอลน้ำ* ปิดคอมโบระเหย, Floor Scaling ความยากใหม่ และ AI ศัตรูเล็งปิดคอมโบระเหย
4. `V0.5/tests/unit/death-and-stakes.test.ts` (3 tests) — Death's Door + Deathblow Res decay + ฮีลช่วยชีวิต, ตาย 1–3 คนถอยกลับเก็บของ+EXP ครบและชุบที่วิหารคง LV./EXP เดิม, Party Wipe ลบ 4 ตัวและของถาวร + จ้างมือใหม่ฟรีกัน Soft-lock
5. `V0.5/tests/unit/storage.test.ts` (4 tests) — Save/Load, JSON Export/Import, ปฏิเสธ JSON เสียหาย และ Auto-migrate เซฟ V0.5.0 อย่างปลอดภัย
6. `V0.5/tests/integration/dungeon-progression.test.ts` (2 tests) — Flow ผสมสกิล → อีเวนต์ → Checkpoint ชั้น 5 → บอสชั้น 10 และทดสอบ **สวมใส่อุปกรณ์ดรอปทันทีหลังจบห้อง** (`equipRunBagItem`)
7. `V0.5/tests/e2e/game-flow.spec.ts` (3 Playwright Headless tests) — ทดสอบ UI เมือง 3 แท็บ, แสดงความแรร์/นิสัยและรีเฟรชบอร์ดรับสมัคร, ปลดล็อก *กำแพงไฟ*, ซื้อโพชัน/ตีบวก, Import JSON เสีย/ดี, สู้ 4v4 ชั้น 1, ถอยกลับเมือง + Auto-save, ชุบชีวิต LV.4 ในวิหาร, จ้างฟรีกัน Soft-lock และ **สวมใส่อุปกรณ์ Rare ที่ดรอปทันทีในหน้าหลังจบห้อง**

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
