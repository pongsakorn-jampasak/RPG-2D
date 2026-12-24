# GEMINI.md — Project: Radiant Spire (RPG-2D)

> สรุปบริบทโปรเจกต์ ขั้นตอนการทำงานตาม SDLC โครงสร้างโค้ด วิธีรันแอปบน Windows PowerShell และผลการทดสอบทั้งหมด

---

## 1. ภาพรวมโปรเจกต์และเอกสารออกแบบ (Documentation Map)

- **แนวเกม:** Solo-player High Fantasy 4v4 Turn-Based Party Dungeon Crawler (ระบบแถว Rank 1–4 สไตล์ *Darkest Dungeon* แบบไม่มี Stress, ไม่มี Mana ใช้ Cooldown + Ultimate, คอมโบธาตุสไตล์ *Genshin*, อุปกรณ์สุ่มสเตตัส + คลาสย่อยสไตล์ *Path of Exile*, เดิมพันสูงแบบ Death's Door / Retreat vs Party Wipe Permadeath)
- **แอปพลิเคชันหลัก V1.0 (`V1/` — โปรโตไทป์เก่า `V0.5/` ถูกลบออกและแทนที่ด้วย V1.0 บน `origin/main` แล้ว):**
  - เอกสาร Full Spec: `V1/docs/00-index.md`–`07-elemental-combos.md`, `V1/docs/classes/01-tank.md`–`06-rogue.md`
  - โค้ดแอปพลิเคชัน PC Desktop: `V1/` (Electron + React 18 + TypeScript + Vite, dev port `5174`, preview port `4174`)
  - ขอบเขต V1.0: ครบ **6 อาชีพ + 12 คลาสย่อยสไตล์ PoE**, ดันเจียนชั้น **1–50** (5 ไบโอม, 10 Checkpoint, บอส 7 บาป #1 แอสโมเดียส ชั้น 30 / #2 บีลเซบับ ชั้น 40 / #3 แมมมอน ชั้น 50) — ชั้น 51–100 และบอส 7 บาป #4–7 เตรียมไว้สำหรับอัปเดตถัดไป
  - โฟลเดอร์ต้นฉบับดิบ (`V1/pic/`, `V1/assets/`, `tools/`) ถูกใส่ใน `.gitignore` เพื่อไม่ให้ bloating บน Git (ไฟล์ภาพพร้อมรันทั้งหมดอยู่ใน `V1/public/assets/`)

---

## 2. สรุปการทำงานตาม SDLC — Radiant Spire V1.0 (`V1/`)

### Phase 1: Requirement Analysis & Planning
- ยืนยันการตัดสินใจออกแบบหลักสำหรับ V1.0:
  1. ลบ `V0.5/` ที่ไม่จำเป็นออกทั้งหมด และ Push `V1/` เป็นเวอร์ชันปัจจุบันขึ้น `origin/main`
  2. ระบบอุปกรณ์ **4 ช่อง** (`อาวุธ` / `เกราะ` / `เครื่องประดับ` + ช่องที่ 4 สำหรับ **Boss Artifact / Relic** โดยเฉพาะ 10 ชิ้นจากบอสชั้น 5–50 พร้อม **Relic Vault** หลอมคืนได้หากทำหายตอน Party Wipe)
  3. **ตัด Hero Rarity** — ทุกตัวละครในอาชีพเดียวกันมี Base Stats เท่ากัน แยกเอกลักษณ์ด้วย **8 ปูมหลังถาวร (Backgrounds)** + **นิสัย (Quirks)** (นิสัยเสียบำบัดได้ที่วิหาร `80G`)
  4. **Max LV.20** · ปลดล็อกคลาสย่อยถาวรที่ **`LV.5`** รับแต้ม **`+2` ที่ `LV.5 / 9 / 13 / 17 = 8 แต้ม`** บนผัง 12 โหนดสไตล์ PoE
  5. ยกระดับ UI ธีม **Obsidian Torchlight Pixel-RPG** + สร้างภาพ Pixel Art ครบชุด (ฉากสนามรบ 5 ไบโอม, สไปรต์มอนสเตอร์ & บอส 7 บาป 3 ตัว, ตรา VS) และแก้แอนิเมชันสกิล/โดนตีให้เล่น **1 รอบแล้วกลับ `idle` อัตโนมัติ**

### Phase 2: Implementation (`V1/`)
- **6 อาชีพ + 12 คลาสย่อยสไตล์ PoE (`V1/src/data/classes.ts`, `skills.ts`, `ascendancies.ts`):**
  - `แทงก์ (Tank)`: `Aegis Warden` / `Vengeance Dreadnought`
  - `นักดาบ (Swordsman)`: `Elemental Spellblade` (Rank Dance, Elemental Chaser, Twin Chaser, Harmonic Edge) / `Crimson Bloodblade` (Bleed + Rupture 2× เมื่อขยับแถว, Blood Pact, Death's Door Berserker, Lifesteal)
  - `นักเวท (Mage)`: `Elementalist` / `Summoner` (Summon Layer 1–2 ช่อง)
  - `นักบวช (Healer/Cleric)`: `Radiant Saint` / `Radiant Inquisitor`
  - `นักธนู (Archer)`: `Deadeye Marksman` (Hunter's Mark + ส่งต่อเมื่อฆ่า, Over-Crit สูงสุด 200%, Far Shot, Ricochet, Kill Reset CD) / `Warden Trapper` (Rank Traps สูงสุด 2 ช่อง, กับดักธาตุน้ำแข็งปิดคอมโบกลางเทิร์น, ยิงซ้ำลูกโซ่ Follow-up)
  - `โจร (Rogue)`: `Phantom Assassin` (Multi-Hit, Stealth หลบเป้า + Ambush 100% Crit, Shadow Echo 50%, Dodge Counter) / `Venom Saboteur` (Poison Stack ไม่จำกัดและไม่กวนออร่าธาตุ, ตัดฮีลบอส -8%/สแต็ก สูงสุด -60%, Corrosive Venom, Venom Rupture, Hex of Frailty)
- **ดันเจียนชั้น 1–50, 5 ไบโอม, 10 Checkpoint & บอส 7 บาป #1–#3 (`V1/src/data/monsters.ts`, `artifacts.ts`, `events.ts`, `V1/src/engine/dungeon.ts`, `combat.ts`):**
  - 5 ไบโอม (ชั้น 1–10 ซากวิหารโบราณ, 11–20 สุสานเหมันต์, 21–30 คฤหาสน์ลวงตา, 31–40 รังหนองตะกละ, 41–50 คลังมหาสมบัติ) + 10 Checkpoint (`1, 5, 10, 15, 20, 25, 30, 35, 40, 45`)
  - **บอส 7 บาป 3 ตัวแรก:** ชั้น 30 **แอสโมเดียส (ราคะ)**, ชั้น 40 **บีลเซบับ (ตะกละ)**, ชั้น 50 **แมมมอน (ความโลภ)** พร้อมปุ่ม **`💰 จ่ายภาษี (100G)`** และหน้าชัยชนะ V1.0 (`victory_v1`)
  - **อีเวนต์พิเศษในดันเจียน 8 แบบ** พร้อมทางเลือกประจำอาชีพครบทั้ง 6 อาชีพ
- **Pixel-Art RPG Visual Overhaul & One-Shot Animations:**
  - **ฉากสนามรบ Pixel Art 5 ไบโอม (`V1/public/assets/pixel/battle-biome-1.png`–`5.png`)** + **ตรา VS ดาบไขว้ (`ui-vs-crest.png`)**
  - **สไปรต์มอนสเตอร์ & บอส 7 บาป Pixel Art พื้นหลังโปร่งใสครบ 31 ตัว (`V1/public/assets/pixel/monsters/*.png`)** แทน SVG วงกลมเดิมทั้งหมด
  - **HD-2D Hero Spritesheets + 46 PixelFX VFX (`V1/public/assets/characters/`):** แก้ `SpriteAnimator.tsx` และ `CombatArena.tsx` ด้วย `activeAnimFx` (`460ms`) และ `activeCalloutFx` (`860ms`) ให้แอนิเมชัน `attack`/`skill`/`ultimate`/`defend`/`hit` เล่น **1 รอบ (4 เฟรม)** แล้วกลับเป็น `'idle'` อัตโนมัติ พร้อมตัวเลขดาเมจเด้งขึ้นแล้วจางหายไม่ค้างทับป้ายสถานะหรือปุ่ม `i`
  - **Obsidian Torchlight Pixel-RPG HUD (`V1/src/styles/main.css`):** สนามรบแบบ Open Diorama ไร้การ์ดรก, แถบ HP/ULT แบบแบ่งช่องพิกเซล, กรอบพิกเซล 2px และป้ายสเตตัสสะอาดตา
- **Radiant Codex V1.0 (8 หมวดหมู่) & Auto-Migration:** รองรับนำเข้าและอัปเกรดเซฟเก่า V0.8 (`version: 1`) → V1.0 (`version: 2`, key `radiant_spire_v1_save`) อัตโนมัติ

### Phase 3: Testing & Verification (ผลการทดสอบจริงบน Windows PowerShell — V1.0)

| รายการทดสอบ | คำสั่งที่ใช้รัน (ใน `V1/`) | ผลลัพธ์ |
| :--- | :--- | :--- |
| **TypeScript Strict Check + Production Build** | `npm run build` (`tsc --noEmit && vite build`) | **PASSED** (0 errors, 75 modules, `dist/` พร้อมใช้) |
| **Electron Script Syntax Check** | `node --check electron/main.cjs; node --check electron/preload.cjs` | **PASSED** (exit code 0) |
| **Unit, Integration & Balance Tests (Vitest)** | `npm test` (`vitest run`) | **PASSED — 12/12 files, 52/52 tests** |
| **UI & E2E Tests (Playwright Headless)** | `npm run test:e2e` (`playwright test`) | **PASSED — 5/5 tests, 0 console/page errors** |

**ชุดทดสอบที่ผ่านทั้งหมด (`V1/tests/`):**
1. `V1/tests/unit/new-classes-mechanics.test.ts` (3 tests) — นักดาบ, นักธนู, โจร
2. `V1/tests/unit/sin-bosses-and-artifacts.test.ts` (4 tests) — บอส 7 บาป #1–#3, Boss Artifacts + Relic Vault, บำบัดนิสัยเสีย
3. `V1/tests/unit/dungeon-50-and-scaling.test.ts` (3 tests) — ดันเจียน 1–50, 5 ไบโอม, 10 Checkpoint, `victory_v1`, 5 Tier Gear
4. `V1/tests/unit/balance-simulation.test.ts` (1 test) — จำลองสมดุลจริงตั้งแต่ชั้น 1 → แอสโมเดียส (F30) → บีลเซบับ (F40) → แมมมอน (F50)
5. `V1/tests/unit/ascendancy-and-loadout.test.ts` (6 tests) — 6 คอมโบธาตุ, คลาสย่อย LV.5 + 8 แต้ม, Loadout 4+1, Summon Layer
6. `V1/tests/unit/combat-mechanics.test.ts` (7 tests) — คอมโบ, Rank, Taunt, Pass Turn, Floor Scaling, Enemy AI
7. `V1/tests/unit/stats-and-items.test.ts` (6 tests) — 4 ช่องอุปกรณ์, Main/Substat, เพดานตีบวก, Max LV.20
8. `V1/tests/unit/hero-traits-and-rarity.test.ts` (5 tests) — Base Stats เท่ากันไร้ความแรร์, 8 ปูมหลัง, Quirks, บอร์ดกิลด์ 6 อาชีพ
9. `V1/tests/unit/forge-shop.test.ts` (7 tests) — ซื้ออุปกรณ์, หินตีบวก, ยาฮีล, ยาต้านธาตุ
10. `V1/tests/unit/death-and-stakes.test.ts` (3 tests) — Death's Door, วิหารชุบชีวิต, Party Wipe Permadeath + Anti Soft-lock
11. `V1/tests/unit/storage.test.ts` (5 tests) — Save/Load `version: 2`, Export/Import JSON, Auto-migrate เซฟ V0.8 → V1.0
12. `V1/tests/integration/dungeon-progression.test.ts` (2 tests) — Progression ครบ Flow, Event ประจำอาชีพ, Instant Equip
13. `V1/tests/e2e/game-flow.spec.ts` (5 Playwright Headless tests) — Town Hub & 4 ช่องอุปกรณ์ & บอร์ด 6 อาชีพ & Relic Vault & Combat ชั้น 1, Migrate เซฟ V0.8 & ชุบชีวิต & จ้างฟรีฉุกเฉิน, Instant Equip Drag & Drop, Codex 8 หมวด & บำบัดนิสัย & หลอม Artifact & คลาสย่อย Archer LV.17 & แมมมอนชั้น 50, และ **One-Shot Animation & Pixel-RPG Stage Regression Test** (ยืนยันแอนิเมชันเล่น 1 รอบแล้วกลับ `idle`, ตัวเลขดาเมจหายเองไม่ค้าง, ภาพฉาก/มอนสเตอร์/ตรา VS โหลดครบ 100%)

---

## 3. วิธีรันและใช้งานบน Windows PowerShell

```powershell
Set-Location 'd:\CODE\RPG-2D\V1'

# เปิดเล่นเป็นแอป PC Desktop (Electron + Vite Dev)
npm run electron:dev

# เปิดเล่นจาก Production Build ใน Electron
npm run electron:start

# แพ็กเป็นไฟล์ .exe (Portable Windows App ไว้ที่ V1\release\)
npm run electron:build

# รันทดสอบทั้งหมด (Vitest + Playwright Headless E2E)
npm test
npm run test:e2e
```
*(หากต้องการดูภาพการทดสอบ Playwright แบบเปิดหน้าต่าง UI ใช้ `npm run test:e2e:ui`)*

---

## 4. อัปเดต V2.0 — Visual Overhaul, Combat UX/Audio, Refactor & Floors 51–100

- **P0 / P1 Fixes:** ปิดบั๊กสลับเกราะ `+HP` ฮีลเต็มฟรีใน `dungeon.ts` (`equipRunBagItem`), แจ้งเตือน UI เมื่อ `localStorage` เต็ม (`QuotaExceededError`), ปรับ `PROT` ช่วง `>50%..82%` เป็น smooth diminishing return (`50 / (50 + prot)`), และเปลี่ยน ID artifact มาใช้ `engine/rng.ts`
- **HD-2D Visual Overhaul & Combat Juice:** สร้างฉากสนามรบ HD-2D ใหม่ครบ 9 ไบโอม (`battle-biome-1.png`–`9.png`), ตรา `ui-vs-crest.png`, สไปรต์บอส 7 บาป และมอนสเตอร์ HD-2D, เพิ่ม `BiomeAtmosphereCanvas` (ละอองบรรยากาศประจำไบโอม), Trailing Ghost HP Bar, Hit-Flash, Elemental Floor Glow, และ Cut-In Banner
- **Combat UX & Web Audio:** เพิ่ม Enemy Intent / Telegraph (`engine/combat/intent.ts`), คีย์ลัดครบชุด (`1–4`, `U/5`, `←/→/Tab`, `Enter/Space`, `P`, `H`, `Esc`) + Cursor Memory, และระบบ Web Audio SFX + Ambient BGM (`engine/sfx.ts`) พร้อมปุ่มแยกเปิด-ปิดใน `TopBar`
- **Performance & Refactor:** ใส่ SVG Favicon ใน `V1/index.html`, Code Splitting ใน `V1/vite.config.ts` (0 chunk warnings), แยก `combat/math.ts` + `combat/intent.ts` และแยก `main.css` เป็น 6 partials (`V1/src/styles/partials/`)
- **Floors 51–100 & บอส 7 บาป #4–#7:** ขยายเป็น 100 ชั้น · 9 ไบโอม · 20 Checkpoints (`1..95`) · 9 Item Tiers · 14 Boss Artifacts พร้อมบอส #4 ซาตาน (F60), #5 เลวีอาธาน (F75), #6 เบลเฟกอร์ (F85), #7 ลูซิเฟอร์ (F100 · `victory_v2`)
- **ผลทดสอบล่าสุด (V2.0):** Vitest **14/14 files (60/60 tests)**, `npm run build` **0 errors**, Electron syntax **PASSED**, Playwright E2E **6/6 tests (0 console errors)**

---

## 5. Antigravity Game Dev Skills (Installed Combo)

For any game-development task, load the `router` skill first (`.agents/skills/router/SKILL.md`) and follow the skill it points to.
- Core skills: `.agents/skills/` (83 folders: `router` + 82 game-dev skills, e.g., `rpg`, `web-game-playtest`, `game-ui-ux`, `game-feel`, `performance-optimization`, `save-systems`)
- Genre & design references: `references/genres/chipsets/` (especially `turn-based-jrpg.md` and `tactical-rpg.md`), `references/genres/art-direction.md`, `references/templates/`
