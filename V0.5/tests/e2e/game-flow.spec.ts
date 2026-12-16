import { expect, test, type Page } from '@playwright/test';

async function expectPixelImageLoaded(page: Page, testId: string): Promise<void> {
  const img = page.getByTestId(testId);
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el) => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0))
    .toBe(true);
}

test.describe('Radiant Spire V0.7 Character Sanctuary & Buy-Only Shop — E2E Flow (Headless)', () => {
  test('Character Sanctuary 3 Pages (Stats + Clickable Explanations, Equipment + Direct Upgrade, Skill Tree + Model Stage), Buy-Only Shop (Gear/Shards/Heal/Resist Potions), Guild, Temple, Dungeon Combat', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Radiant Spire' })).toBeVisible();

    // 1. Starts on Pixel Town Hub with Persistent Minimal Right Roster Rail
    await expect(page.getByTestId('town-hub')).toBeVisible();
    await expect(page.getByTestId('persistent-roster-rail')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-hub');
    await expect(page.getByTestId('res-gold')).toHaveText('300');
    await expect(page.getByTestId('res-shards')).toHaveText('6');
    await expect(page.getByTestId('res-potions')).toHaveText('2');
    await expect(page.getByTestId('res-resist-potions')).toHaveText('1');

    // Click starter Tank on persistent rail -> opens 3-page Genshin-style Character Sanctuary!
    const starterRailCard = page.locator('[data-testid^="hub-hero-card-"]').first();
    await expect(page.locator('[data-testid^="rail-sp-alert-"]').first()).toBeVisible();
    await starterRailCard.click();
    await expect(page.getByTestId('hero-detail-modal')).toBeVisible();

    // PAGE 1: STATS (Name, LV/EXP, Quirks, Clickable Stat Explanations, Reserved Model Stage)
    await expect(page.getByTestId('char-page-stats')).toBeVisible();
    await expect(page.getByTestId('character-model-stage')).toBeVisible();
    await expect(page.getByTestId('dossier-level-block')).toContainText('LV.1');
    await expect(page.getByTestId('dossier-quirks-section')).toContainText('จิตใจมั่นคง');

    // Rename hero inline on Page 1
    await page.getByTestId('btn-start-rename').click();
    await page.getByTestId('input-rename-hero').fill('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-save-rename').click();
    await expect(page.getByTestId('sheet-hero-name')).toHaveText('เซอร์อาร์เธอร์');

    // Click a stat row -> verifies explanation card explains effect & formula!
    await page.getByTestId('stat-row-dodge').click();
    await expect(page.getByTestId('stat-explanation-card')).toBeVisible();
    await expect(page.getByTestId('stat-explanation-card')).toContainText('SPD / (SPD + 90)');
    await page.getByTestId('stat-row-critDmg').click();
    await expect(page.getByTestId('stat-explanation-card')).toContainText('ความแรงคริติคอล');
    await page.getByTestId('btn-close-stat-explanation').click();
    await expect(page.getByTestId('stat-explanation-card')).toHaveCount(0);

    // PAGE 2: EQUIPMENT (Reserved Model Stage + 3 Slots + Direct Upgrade right inside Character Screen!)
    await page.getByTestId('tab-char-equipment').click();
    await expect(page.getByTestId('char-page-equipment')).toBeVisible();
    await expect(page.getByTestId('character-model-stage')).toBeVisible();
    // Starter Tank has weapon equipped + 2 empty slots (armor, accessory)
    await expect(page.locator('.empty-slot-placeholder')).toHaveCount(2);
    await expect(page.getByTestId('char-equip-inspector')).toBeVisible();
    await expect(page.getByTestId('inspector-substats')).toContainText('0 /');

    // Upgrade equipped weapon directly on Page 2 (+0 -> +1 unlocks 1st Substat!)
    const goldBeforeUpgrade = Number(await page.getByTestId('res-gold').textContent());
    await page.locator('[data-testid^="btn-char-upgrade-"]').click();
    await expect(page.getByTestId('inspector-substats')).toContainText('1 /');
    await expect(page.getByTestId('sanctum-notice')).toContainText('ปลดล็อก Substat');
    expect(Number(await page.getByTestId('res-gold').textContent())).toBeLessThan(goldBeforeUpgrade);

    // PAGE 3: SKILL TREE (Reserved Model Stage + Diamond Skill Constellation + Unlock Provoke)
    await page.getByTestId('tab-char-skills').click();
    await expect(page.getByTestId('char-page-skills')).toBeVisible();
    await expect(page.getByTestId('character-model-stage')).toBeVisible();
    await expect(page.getByTestId('skill-tree-view')).toBeVisible();
    await expect(page.getByTestId('selected-hero-sp')).toHaveText('1');

    await page.getByTestId('skill-node-provoke').click();
    await page.getByTestId('btn-upgrade-skill-provoke').click();
    await expect(page.getByTestId('selected-hero-sp')).toHaveText('0');

    // Close Character Sanctuary
    await page.getByTestId('btn-close-hero-sheet').click();
    await expect(page.getByTestId('hero-detail-modal')).toHaveCount(0);
    await expect(page.locator('[data-testid^="rail-sp-alert-"]')).toHaveCount(0);

    // 2. Guild (Recruit-only Stage Coach) -> hire 1 hero -> verify Hero Switcher appears in Sanctuary
    await page.getByTestId('hub-landmark-guild').click();
    await expect(page.getByTestId('location-scene-guild')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-guild');
    await expect(page.getByTestId('recruit-board')).toBeVisible();
    await expect(page.locator('[data-testid^="recruit-card-"]')).toHaveCount(4);
    await page.locator('[data-testid^="btn-hire-"]').first().click();
    await expect(page.locator('[data-testid^="hub-hero-card-"]')).toHaveCount(2);
    await page.getByTestId('btn-refresh-board').click();
    await expect(page.getByTestId('town-notice')).toContainText('รีเฟรชรายชื่อผู้สมัคร');

    // Open Character Sanctuary and switch between the 2 living heroes via top Hero Switcher!
    await page.locator('[data-testid^="hub-hero-card-"]').first().click();
    await expect(page.locator('[data-testid^="char-switcher-"]')).toHaveCount(2);
    await page.locator('[data-testid^="char-switcher-"]').nth(1).click();
    await expect(page.getByTestId('sheet-hero-name')).not.toHaveText('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-close-hero-sheet').click();

    // Return to Town Hub
    await page.getByTestId('btn-back-to-hub').click();
    await expect(page.getByTestId('town-hub')).toBeVisible();

    // 3. Buy-Only Town Shop: Equipment + Upgrade Shards + Healing Potion + Elemental Resist Potion (NO upgrade tab!)
    await page.getByTestId('hub-landmark-forge').click();
    await expect(page.getByTestId('location-scene-forge')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-forge');

    // Confirm upgrade/inventory tab is gone from shop!
    await expect(page.getByTestId('forge-tab-inventory')).toHaveCount(0);

    // Buy Equipment in Equipment tab
    await expect(page.getByTestId('forge-equipment-shop')).toBeVisible();
    const firstAffordableOffer = page.locator('[data-testid^="shop-tile-"]:not(.is-dimmed)').first();
    await expect(firstAffordableOffer.locator('.tile-main-stat')).toHaveCount(2);
    await firstAffordableOffer.click();
    await expect(page.getByTestId('forge-shop-inspector')).toBeVisible();
    await page.locator('[data-testid^="btn-buy-forge-item-"]').click();
    await expect(page.getByTestId('town-notice')).toContainText('เข้าคลังเมืองแล้ว');

    // Switch to Supplies tab -> Buy Upgrade Shard, Healing Potion, and Elemental Resist Potion!
    await page.getByTestId('forge-tab-supplies').click();
    await expect(page.getByTestId('shop-supplies-grid')).toBeVisible();

    const shardsBefore = Number(await page.getByTestId('res-shards').textContent());
    await page.getByTestId('btn-buy-shard').click();
    await expect(page.getByTestId('res-shards')).toHaveText(String(shardsBefore + 1));

    await page.getByTestId('btn-buy-potion').click();
    await expect(page.getByTestId('res-potions')).toHaveText('3');

    await page.getByTestId('btn-buy-resist-potion').click();
    await expect(page.getByTestId('res-resist-potions')).toHaveText('2');

    // Escape returns to Town Hub
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('town-hub')).toBeVisible();

    // 4. Temple: Golden Angel Statue + Empty Drop Slot + Invalid JSON test
    await page.getByTestId('hub-landmark-temple').click();
    await expect(page.getByTestId('location-scene-temple')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-temple');
    await expect(page.getByTestId('temple-statue-showcase')).toBeVisible();
    await expect(page.getByTestId('temple-drop-slot')).toBeVisible();
    await expect(page.getByTestId('temple-empty')).toBeVisible();

    await page.getByTestId('input-import-save').setInputFiles({
      name: 'broken-save.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not valid json'),
    });
    await expect(page.getByTestId('town-notice')).toContainText('นำเข้าเซฟล้มเหลว');

    await page.getByTestId('btn-back-to-hub').click();
    await expect(page.getByTestId('town-hub')).toBeVisible();

    // 5. Dungeon Gate -> Enter Floor 1 Combat -> Use Resist Potion -> Retreat -> Auto-return to Hub
    await page.getByTestId('hub-landmark-dungeon').click();
    await expect(page.getByTestId('location-scene-dungeon_gate')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-dungeon_gate');
    await expect(page.getByTestId('gate-party-rank-1')).toBeVisible();
    await expect(page.getByTestId('gate-party-rank-2')).toBeVisible();

    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();
    await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });
    await expect(page.getByTestId('battle-command-skills')).not.toContainText('ล็อก');

    // Use Elemental Resist Potion in combat (free tactical action!)
    await expect(page.getByTestId('btn-combat-resist-potion')).toBeEnabled();
    await page.getByTestId('btn-combat-resist-potion').click();
    await expect(page.getByTestId('combat-log')).toContainText('ใช้ยาต้านธาตุ');

    const firstEnabledSkill = page
      .locator('[data-testid^="skill-btn-"]:not([disabled])')
      .first();
    await firstEnabledSkill.click();
    const validTarget = page.locator('[data-testid^="enemy-unit-rank-"].is-valid-target').first();
    if (await validTarget.isVisible()) {
      await validTarget.click();
    }

    if (await page.getByTestId('btn-retreat-post-room').isVisible()) {
      await page.getByTestId('btn-retreat-post-room').click();
    } else {
      await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });
      await page.getByTestId('btn-combat-flee').click();
    }

    await expect(page.getByTestId('town-hub')).toBeVisible();
    await expect(page.getByTestId('town-notice')).toContainText('ถอยกลับเมือง');

    const savedGold = await page.getByTestId('res-gold').textContent();
    await page.reload();
    await expect(page.getByTestId('town-hub')).toBeVisible();
    await expect(page.getByTestId('res-gold')).toHaveText(savedGold!);

    expect(consoleErrors).toEqual([]);
  });

  test('Legacy Save Import -> Fallen Hero Grayscale on Rail -> Drag into Temple Slot to Resurrect LV.4 -> Emergency Free Recruit -> Reset to Hub', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    const customSave = {
      version: 1,
      gold: 120,
      shards: 10,
      phoenixTears: 2,
      potionsOwned: 2,
      unlockedCheckpoint: 5,
      highestFloorCleared: 5,
      demoCleared: false,
      roster: [
        {
          id: 'hero_fallen_tank',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          secondaryClassId: null,
          rarity: 'common',
          traits: ['steadfast'],
          level: 4,
          exp: 35,
          skillPoints: 2,
          skillLevels: {
            shield_bash: 1,
            provoke: 1,
            tidal_slam: 1,
            guard_ally: 0,
            iron_bastion: 1,
          },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'dead_in_temple',
          deathCount: 0,
        },
        {
          id: 'hero_mage_alive',
          name: 'ไลรา',
          primaryClassId: 'mage',
          secondaryClassId: null,
          rarity: 'rare',
          traits: ['quick_learner'],
          level: 3,
          exp: 10,
          skillPoints: 1,
          skillLevels: {
            arcane_strike: 1,
            water_ball: 1,
            fire_bolt: 1,
            fire_wall: 1,
            hydro_surge: 0,
            pyroclasm: 1,
          },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['hero_mage_alive'],
      recruitBoard: [],
      stash: [],
      activeRun: null,
      townNotice: null,
    };

    await page.getByTestId('input-import-save').setInputFiles({
      name: 'temple-test-save.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(customSave)),
    });
    await expect(page.getByTestId('town-notice')).toContainText('นำเข้าไฟล์เซฟสำเร็จ');
    // Migrated legacy save defaults resistPotionsOwned to 0 cleanly
    await expect(page.getByTestId('res-resist-potions')).toHaveText('0');

    const fallenCard = page.getByTestId('hub-hero-card-hero_fallen_tank');
    await expect(fallenCard).toBeVisible();
    await expect(fallenCard).toHaveAttribute('data-hero-dead', 'true');

    await page.getByTestId('btn-hub-embark').click();
    await expect(page.getByTestId('choice-floor-5')).toBeEnabled();

    await page.getByTestId('tab-temple').click();
    await fallenCard.dragTo(page.getByTestId('temple-drop-slot'));
    await page.getByTestId('btn-resurrect-hero_fallen_tank').click();
    await expect(page.getByTestId('town-notice')).toContainText('LV.4');
    await expect(page.getByTestId('res-tears')).toHaveText('1');
    await expect(page.getByTestId('res-gold')).toHaveText('20');
    await expect(fallenCard).toHaveAttribute('data-hero-dead', 'false');

    await page.getByTestId('tab-guild').click();
    await expect(page.getByTestId('emergency-recruit-bar')).toBeVisible();
    await page.getByTestId('btn-recruit-healer').click();
    await expect(page.getByTestId('res-gold')).toHaveText('20');

    await page.getByTestId('btn-reset-game').click();
    await expect(page.getByTestId('town-hub')).toBeVisible();
    await expect(page.getByTestId('res-gold')).toHaveText('300');

    expect(consoleErrors).toEqual([]);
  });

  test('Post-Combat Bag Drag-and-Drop + Old vs New Comparison: compare & drag dropped Rare armor onto hero', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    const droppedArmor = {
      id: 'item_drop_rare_armor',
      name: 'เกราะเกล็ดรุ่งอรุณ แห่งแสงอรุณ',
      slot: 'armor',
      rarity: 'epic',
      itemLevel: 6,
      upgradeLevel: 0,
      baseStats: { hpFlat: 55, prot: 14 },
      affixes: [
        { stat: 'hpFlat', value: 45, tier: 1 },
        { stat: 'fireRes', value: 22, tier: 1 },
      ],
      sellValue: 130,
    };

    const postRoomSave = {
      version: 1,
      gold: 200,
      shards: 6,
      phoenixTears: 1,
      potionsOwned: 2,
      resistPotionsOwned: 1,
      unlockedCheckpoint: 1,
      highestFloorCleared: 1,
      demoCleared: false,
      roster: [
        {
          id: 'h_tank_1',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          secondaryClassId: null,
          rarity: 'rare',
          traits: ['steadfast'],
          level: 2,
          exp: 15,
          skillPoints: 1,
          skillLevels: { shield_bash: 1, provoke: 1, tidal_slam: 0, guard_ally: 0, iron_bastion: 0 },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['h_tank_1'],
      recruitBoard: [],
      stash: [],
      activeRun: {
        startCheckpoint: 1,
        currentFloor: 1,
        phase: 'post_room',
        partyHeroIds: ['h_tank_1'],
        heroSnapshots: {
          h_tank_1: { hp: 120, ultimateGauge: 20, isDead: false, isDeathsDoor: false, expGained: 50 },
        },
        potionsLeft: 2,
        resistPotionsLeft: 1,
        elementBuffFloorsLeft: 0,
        bag: {
          gold: 60,
          shards: 2,
          phoenixTears: 0,
          items: [droppedArmor],
          expEarned: 50,
        },
        combat: null,
        currentEvent: null,
        lastEventResult: null,
        lastRoomSummary: 'ชนะชั้นที่ 1! ดรอปอุปกรณ์: เกราะเกล็ดรุ่งอรุณ แห่งแสงอรุณ',
        recentDrops: [droppedArmor],
      },
      townNotice: null,
    };

    await page.getByTestId('input-import-save').setInputFiles({
      name: 'post-room-loot.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(postRoomSave)),
    });

    await expect(page.getByTestId('modal-post-room')).toBeVisible();
    await expect(page.getByTestId('instant-equip-panel')).toBeVisible();
    await expect(page.getByTestId('item-compare-panel')).toBeVisible();
    await expect(page.getByTestId('compare-delta-strip')).toContainText('+100 HP');
    await expect(page.getByTestId('compare-delta-strip')).toContainText('+14% PROT');

    await page
      .getByTestId('bag-item-item_drop_rare_armor')
      .dragTo(page.getByTestId('bag-drop-hero-h_tank_1'));

    await expect(page.getByTestId('modal-post-room')).toContainText(
      'สวมใส่ [เกราะเกล็ดรุ่งอรุณ แห่งแสงอรุณ] ทันที'
    );
    await expect(page.getByTestId('instant-equip-panel')).not.toBeVisible();

    await page.getByTestId('btn-run-tab-skills').click();
    await expect(page.getByTestId('run-skills-panel')).toBeVisible();
    await page.getByTestId('btn-run-tab-formation').click();
    await expect(page.getByTestId('run-formation-panel')).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('V0.8 Guide Codex (7 Categories + Search), PoE Ascendancy Selection & Summon Layer, and In-Combat Elemental Combo Quick-Guide', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    // 1. Open Guide Codex from TopBar, browse all 7 categories, test search filter!
    await page.getByTestId('btn-open-codex').click();
    await expect(page.getByTestId('guide-codex-modal')).toBeVisible();

    for (const catId of ['town', 'leveling', 'gear', 'elements', 'combos', 'classes', 'combat']) {
      await page.getByTestId(`codex-cat-${catId}`).click();
      await expect(page.getByTestId('codex-content')).toBeVisible();
    }
    await page.getByTestId('codex-cat-combos').click();
    await expect(page.getByTestId('codex-combo-vaporize')).toContainText('1.75×');
    await expect(page.getByTestId('codex-combo-melt')).toContainText('2.00×');
    await expect(page.getByTestId('codex-combo-overload')).toContainText('2.5×');

    // Instant Search filter
    await page.getByTestId('codex-search-input').fill('ละลาย');
    await expect(page.getByTestId('codex-search-results')).toContainText('ละลาย (Melt)');
    await page.getByTestId('codex-search-input').fill('วิหาร');
    await expect(page.getByTestId('codex-search-results')).toContainText('วิหารแห่งแสง');
    await page.getByTestId('btn-close-codex').click();
    await expect(page.getByTestId('guide-codex-modal')).toHaveCount(0);

    // 2. Import LV.5 Mage & Tank save -> choose Summoner Ascendancy -> unlock Ember Golem -> verify 4+1 Loadout!
    const ascSave = {
      version: 1,
      gold: 300,
      shards: 6,
      phoenixTears: 1,
      potionsOwned: 2,
      resistPotionsOwned: 1,
      unlockedCheckpoint: 1,
      highestFloorCleared: 3,
      demoCleared: false,
      roster: [
        {
          id: 'h_tank_lv5',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          secondaryClassId: null,
          rarity: 'common',
          traits: ['steadfast'],
          level: 5,
          exp: 0,
          skillPoints: 2,
          skillLevels: { shield_bash: 1, provoke: 1, bastion_riposte: 1 },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
        {
          id: 'h_mage_lv5',
          name: 'ไลรา',
          primaryClassId: 'mage',
          secondaryClassId: null,
          rarity: 'common',
          traits: ['quick_learner'],
          level: 5,
          exp: 0,
          skillPoints: 2,
          skillLevels: { arcane_strike: 1, fire_bolt: 1, water_ball: 1, ice_lance: 1 },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['h_tank_lv5', 'h_mage_lv5'],
      recruitBoard: [],
      stash: [],
      activeRun: null,
      townNotice: null,
    };

    await page.getByTestId('input-import-save').setInputFiles({
      name: 'ascendancy-v08.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(ascSave)),
    });

    // Click Mage on persistent rail -> open Ascendancy tab -> pick Summoner permanently -> unlock su_s1 & su_ember_golem
    await page.getByTestId('hub-hero-card-h_mage_lv5').click();
    await expect(page.getByTestId('hero-detail-modal')).toBeVisible();
    await page.getByTestId('tab-char-ascendancy').click();
    await expect(page.getByTestId('char-page-ascendancy')).toBeVisible();
    await expect(page.getByTestId('hero-asc-points')).toHaveText('4');

    await page.getByTestId('btn-pick-asc-summoner').click();
    await page.getByTestId('btn-confirm-asc-summoner').click();
    await expect(page.getByTestId('active-ascendancy-badge')).toContainText('จอมเวทอัญเชิญ');

    await page.getByTestId('asc-node-su_s1').click();
    await page.getByTestId('btn-unlock-asc-node-su_s1').click();
    await page.getByTestId('asc-node-su_ember_golem').click();
    await page.getByTestId('btn-unlock-asc-node-su_ember_golem').click();
    await expect(page.getByTestId('hero-asc-points')).toHaveText('2');

    // Switch to Skills tab -> verify 4+1 Loadout bar lets us swap in Summon Ember Golem!
    await page.getByTestId('tab-char-skills').click();
    await expect(page.getByTestId('skill-loadout-bar')).toBeVisible();
    await page.getByTestId('loadout-toggle-arcane_strike').click(); // unequip 1 of 4
    await page.getByTestId('loadout-toggle-summon_ember_golem').click(); // equip Summon Ember Golem!
    await page.getByTestId('btn-close-hero-sheet').click();

    // 3. Enter Dungeon Combat -> Open In-Combat Elemental Combo Quick-Guide -> Close -> Keep Fighting!
    await page.getByTestId('hub-landmark-dungeon').click();
    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();

    await page.getByTestId('btn-combat-combo-guide').click();
    await expect(page.getByTestId('guide-codex-modal')).toBeVisible();
    await expect(page.getByTestId('codex-live-aura-banner')).toBeVisible();
    await expect(page.getByTestId('codex-combo-grid')).toBeVisible();
    await page.getByTestId('btn-close-codex').click();
    await expect(page.getByTestId('guide-codex-modal')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });
});
