import { expect, test } from '@playwright/test';

test.describe('Radiant Spire V0.5 PC App — E2E Flow (Headless)', () => {
  test('Starter 1 Tank + 300G, Recruit Board, Diamond Skill Tree, Unlocked-only Battle Skills, Forge & Auto-save', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Radiant Spire' })).toBeVisible();

    // 1. Verify Starter State: ONLY 1 Tank at Rank 1 + 300 Gold + empty Rank 2-4
    await expect(page.getByTestId('res-gold')).toHaveText('300');
    await expect(page.getByTestId('party-rank-1')).toBeVisible();
    await expect(page.getByTestId('party-rank-2')).toHaveCount(0);

    // 1b. Open Darkest Dungeon Hero Character Sheet modal -> check 7 stats & rename hero!
    await page.getByTestId('btn-open-hero-sheet').click();
    await expect(page.getByTestId('hero-detail-modal')).toBeVisible();
    await expect(page.getByTestId('sheet-base-stats')).toContainText('DODGE');
    await expect(page.getByTestId('sheet-base-stats')).toContainText('PROT');
    await expect(page.getByTestId('sheet-base-stats')).toContainText('ACC MOD');
    await expect(page.getByTestId('sheet-base-stats')).toContainText('CRIT');
    await page.getByTestId('btn-start-rename').click();
    await page.getByTestId('input-rename-hero').fill('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-save-rename').click();
    await expect(page.getByTestId('sheet-hero-name')).toHaveText('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-close-hero-sheet').click();
    await expect(page.getByTestId('hero-detail-modal')).toHaveCount(0);

    // Check Hero Gear sub-tab: starter Tank has Weapon only (2 empty slots: armor & accessory)
    await page.getByTestId('subtab-gear').click();
    await expect(page.locator('.empty-slot-placeholder')).toHaveCount(2);

    // 2. Test Diamond Constellation Skill Tree: unlock Provoke from center Shield Bash
    await page.getByTestId('subtab-skills').click();
    await expect(page.getByTestId('skill-tree-view')).toBeVisible();
    await expect(page.getByTestId('selected-hero-sp')).toContainText('1');
    await page.getByTestId('skill-node-provoke').click();
    await page.getByTestId('btn-upgrade-skill-provoke').click();
    await expect(page.getByTestId('town-notice')).toContainText('ยั่วยุท้าชน');

    // 3. Recruit Board: verify 4 candidates, hire 1 affordable teammate, and refresh board
    await expect(page.getByTestId('recruit-board')).toBeVisible();
    await expect(page.locator('[data-testid^="recruit-card-"]')).toHaveCount(4);
    await page.locator('[data-testid^="btn-hire-"]').first().click();
    await expect(page.getByTestId('party-rank-2')).toBeVisible();
    await page.getByTestId('btn-refresh-board').click();
    await expect(page.getByTestId('town-notice')).toContainText('รีเฟรชรายชื่อผู้สมัคร');

    // 4. Switch to Forge & Shop -> buy potion + upgrade weapon (+1)
    await page.getByTestId('tab-forge').click();
    const goldBeforeForge = Number(await page.getByTestId('res-gold').textContent());
    await page.getByTestId('btn-buy-potion').click();
    await expect(page.getByTestId('res-potions')).toHaveText('3');
    await page.locator('[data-testid^="btn-forge-upgrade-"]').first().click();
    await expect(page.getByTestId('town-notice')).toContainText('ตีบวก');
    expect(Number(await page.getByTestId('res-gold').textContent())).toBeLessThan(goldBeforeForge);

    // 5. Temple tab empty state + invalid JSON import error handling
    await page.getByTestId('tab-temple').click();
    await expect(page.getByTestId('temple-empty')).toBeVisible();
    await page.getByTestId('input-import-save').setInputFiles({
      name: 'broken-save.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not valid json'),
    });
    await expect(page.getByTestId('town-notice')).toContainText('นำเข้าเซฟล้มเหลว');

    // 6. Enter Floor 1 Combat 4v4 -> verify Battle Command shows ONLY unlocked skills!
    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();
    await expect(page.getByTestId('current-floor-label')).toContainText('ชั้นที่ 1 / 10');

    await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });
    // Locked skills must NOT appear in battle command tray, and tactical forecast + Pass Turn are visible
    await expect(page.getByTestId('battle-command-skills')).not.toContainText('ล็อก');
    await expect(page.getByTestId('skill-btn-guard_ally')).toHaveCount(0);
    await expect(page.getByTestId('tactical-forecast')).toBeVisible();
    await expect(page.getByTestId('btn-combat-pass')).toBeEnabled();
    // Toggle combat speed 1x -> 2x
    await expect(page.getByTestId('btn-combat-speed')).toContainText('1×');
    await page.getByTestId('btn-combat-speed').click();
    await expect(page.getByTestId('btn-combat-speed')).toContainText('2×');

    // Execute 1 hero skill then retreat safely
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

    await expect(page.getByTestId('tab-guild')).toBeVisible();
    await expect(page.getByTestId('town-notice')).toContainText('ถอยกลับเมือง');

    // 7. Reload -> verify Auto-save preserved gold
    const savedGold = await page.getByTestId('res-gold').textContent();
    await page.reload();
    await expect(page.getByTestId('res-gold')).toHaveText(savedGold!);

    expect(consoleErrors).toEqual([]);
  });

  test('Valid Save Import -> Temple Resurrection preserves LV. -> Broke Anti Soft-lock Free Recruit -> Reset Game', async ({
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
    await expect(page.getByTestId('btn-start-floor-5')).toBeEnabled();

    // Resurrect LV.4 Tank in Temple (gold: 120 -> 20, which triggers broke emergency free recruit!)
    await page.getByTestId('tab-temple').click();
    await page.getByTestId('btn-resurrect-hero_fallen_tank').click();
    await expect(page.getByTestId('town-notice')).toContainText('LV.4');
    await expect(page.getByTestId('res-tears')).toHaveText('1');
    await expect(page.getByTestId('res-gold')).toHaveText('20');

    // Verify Anti Soft-lock emergency free recruit appears when living < 4 AND gold < 45
    await page.getByTestId('tab-guild').click();
    await expect(page.getByTestId('emergency-recruit-bar')).toBeVisible();
    await page.getByTestId('btn-recruit-healer').click();
    await expect(page.getByTestId('res-gold')).toHaveText('20'); // Free recruit!

    // Reset back to clean new game (starter gold = 300)
    await page.getByTestId('btn-reset-game').click();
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
      rarity: 'rare',
      itemLevel: 6,
      upgradeLevel: 0,
      baseStats: { maxHp: 55, prot: 14, dodge: 6 },
      affixes: [
        { stat: 'maxHp', value: 45, tier: 1 },
        { stat: 'fireRes', value: 22, tier: 1 },
        { stat: 'crit', value: 6, tier: 1 },
      ],
      sellValue: 130,
    };

    const postRoomSave = {
      version: 1,
      gold: 200,
      shards: 6,
      phoenixTears: 1,
      potionsOwned: 2,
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

    // Verify Old vs New Item Comparison & Stat Delta Pills appear!
    await expect(page.getByTestId('item-compare-panel')).toBeVisible();
    await expect(page.getByTestId('compare-delta-strip')).toContainText('+100 MAX HP');
    await expect(page.getByTestId('compare-delta-strip')).toContainText('+14% PROT');

    // Drag-and-drop the dropped Rare Armor onto Arthur's drop card!
    await page
      .getByTestId('bag-item-item_drop_rare_armor')
      .dragTo(page.getByTestId('bag-drop-hero-h_tank_1'));

    await expect(page.getByTestId('modal-post-room')).toContainText(
      'สวมใส่ [เกราะเกล็ดรุ่งอรุณ แห่งแสงอรุณ] ทันที'
    );
    await expect(page.getByTestId('instant-equip-panel')).not.toBeVisible();

    // Verify Mid-Dungeon Skill Tree & Formation tabs work right inside post-room modal!
    await page.getByTestId('btn-run-tab-skills').click();
    await expect(page.getByTestId('run-skills-panel')).toBeVisible();
    await page.getByTestId('btn-run-tab-formation').click();
    await expect(page.getByTestId('run-formation-panel')).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
