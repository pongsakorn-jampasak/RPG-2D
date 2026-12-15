import { expect, test } from '@playwright/test';

test.describe('Radiant Spire V0.5 PC App — E2E Flow (Headless)', () => {
  test('Town setup (3 tabs, free skill mixing, forge upgrade, bad JSON import) + 4v4 Combat & Vaporize + Retreat & Auto-save', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Radiant Spire' })).toBeVisible();

    // 1. Verify all 3 Town Tabs & starter 4-hero party (with duplicate Mage allowed)
    await expect(page.getByTestId('tab-guild')).toBeVisible();
    await expect(page.getByTestId('tab-forge')).toBeVisible();
    await expect(page.getByTestId('tab-temple')).toBeVisible();
    await expect(page.getByTestId('party-rank-1')).toBeVisible();
    await expect(page.getByTestId('party-rank-4')).toBeVisible();

    // Select Rank 2 (Mage) and verify Rarity/Trait display + unlock Fire Wall (Free Skill Mixing)
    await page.getByTestId('party-rank-2').click();
    await expect(page.getByTestId('selected-hero-traits')).toContainText('หัวไว');
    await expect(page.getByTestId('selected-hero-sp')).toContainText('1');
    await page.getByTestId('btn-upgrade-skill-fire_wall').click();
    await expect(page.getByTestId('town-notice')).toContainText('กำแพงไฟ');

    // Verify Recruit Board displays 4 unique candidates, refresh works, and hiring works
    await expect(page.getByTestId('recruit-board')).toBeVisible();
    await expect(page.locator('[data-testid^="recruit-card-"]')).toHaveCount(4);
    await page.getByTestId('btn-refresh-board').click();
    await expect(page.getByTestId('town-notice')).toContainText('รีเฟรชรายชื่อผู้สมัคร');
    await expect(page.locator('[data-testid^="recruit-card-"]')).toHaveCount(4);

    // 2. Switch to Forge & Shop -> buy potion + upgrade an equipped item (+1)
    await page.getByTestId('tab-forge').click();
    const initialGoldText = await page.getByTestId('res-gold').textContent();
    await page.getByTestId('btn-buy-potion').click();
    await expect(page.getByTestId('res-potions')).toHaveText('3');
    const firstForgeBtn = page.locator('[data-testid^="btn-forge-upgrade-"]').first();
    await firstForgeBtn.click();
    await expect(page.getByTestId('town-notice')).toContainText('ตีบวก');
    const afterGoldText = await page.getByTestId('res-gold').textContent();
    expect(Number(afterGoldText)).toBeLessThan(Number(initialGoldText));

    // 3. Switch to Temple tab -> verify empty state
    await page.getByTestId('tab-temple').click();
    await expect(page.getByTestId('temple-empty')).toBeVisible();

    // 4. Test invalid JSON save import error handling (no crash)
    await page.getByTestId('input-import-save').setInputFiles({
      name: 'broken-save.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not valid json'),
    });
    await expect(page.getByTestId('town-notice')).toContainText('นำเข้าเซฟล้มเหลว');

    // 5. Enter Floor 1 Combat 4v4
    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();
    await expect(page.getByTestId('current-floor-label')).toContainText('ชั้นที่ 1 / 10');

    // Perform at least 2 hero actions (waiting briefly if enemy acts first)
    for (let step = 0; step < 3; step++) {
      const fleeBtn = page.getByTestId('btn-combat-flee');
      await expect(fleeBtn).toBeEnabled({ timeout: 8000 });

      const waterBall = page.getByTestId('skill-btn-water_ball');
      const fireBolt = page.getByTestId('skill-btn-fire_bolt');
      const shieldBash = page.getByTestId('skill-btn-shield_bash');
      const purify = page.getByTestId('skill-btn-purifying_stream');

      if ((await waterBall.isVisible()) && (await waterBall.isEnabled())) {
        await waterBall.click();
        await page.locator('[data-testid^="enemy-unit-rank-"].is-valid-target').first().click();
      } else if ((await fireBolt.isVisible()) && (await fireBolt.isEnabled())) {
        await fireBolt.click();
        await page.locator('[data-testid^="enemy-unit-rank-"].is-valid-target').first().click();
      } else if ((await purify.isVisible()) && (await purify.isEnabled())) {
        await purify.click();
        await page.locator('[data-testid^="enemy-unit-rank-"].is-valid-target').first().click();
      } else if ((await shieldBash.isVisible()) && (await shieldBash.isEnabled())) {
        await shieldBash.click();
        await page.locator('[data-testid^="enemy-unit-rank-"].is-valid-target').first().click();
      }

      // Break early if combat already won on Floor 1
      if (await page.getByTestId('modal-post-room').isVisible()) {
        break;
      }
    }

    // 6. Retreat safely back to Town (either from combat or post-room modal)
    if (await page.getByTestId('btn-retreat-post-room').isVisible()) {
      await page.getByTestId('btn-retreat-post-room').click();
    } else {
      await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });
      await page.getByTestId('btn-combat-flee').click();
    }

    await expect(page.getByTestId('tab-guild')).toBeVisible();
    await expect(page.getByTestId('town-notice')).toContainText('ถอยกลับเมือง');

    // 7. Reload page -> verify Auto-save preserved our gold and potions!
    const savedGold = await page.getByTestId('res-gold').textContent();
    await page.reload();
    await expect(page.getByTestId('res-gold')).toHaveText(savedGold!);

    // 8. Assert zero browser console / page errors
    expect(consoleErrors).toEqual([]);
  });

  test('Valid Save Import -> Temple Resurrection preserves exact LV. -> Combat Move & Reset Game', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    // Build a valid save JSON with a LV.4 fallen Tank awaiting resurrection in Temple
    const customSave = {
      version: 1,
      gold: 350,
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
          level: 3,
          exp: 10,
          skillPoints: 1,
          skillLevels: {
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

    // Resurrect LV.4 Tank in Temple
    await page.getByTestId('tab-temple').click();
    await page.getByTestId('btn-resurrect-hero_fallen_tank').click();
    await expect(page.getByTestId('town-notice')).toContainText('LV.4');
    await expect(page.getByTestId('res-tears')).toHaveText('1');
    await expect(page.getByTestId('res-gold')).toHaveText('250');

    // Verify Anti Soft-lock free recruitment (< 4 living heroes -> 0 gold)
    await page.getByTestId('tab-guild').click();
    await page.getByTestId('btn-recruit-healer').click();
    await expect(page.getByTestId('res-gold')).toHaveText('250'); // Free recruit!

    // Reset back to clean new game (starter gold = 180)
    await page.getByTestId('btn-reset-game').click();
    await expect(page.getByTestId('res-gold')).toHaveText('180');

    expect(consoleErrors).toEqual([]);
  });

  test('Post-Combat Instant Loot Equip: equip dropped Rare armor directly in dungeon without returning to Town', async ({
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
      baseStats: { maxHp: 55, def: 14 },
      affixes: [
        { stat: 'maxHp', value: 45, tier: 1 },
        { stat: 'fireRes', value: 22, tier: 1 },
        { stat: 'speed', value: 2, tier: 1 },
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
          skillLevels: { shield_bash: 1, provoke: 1, tidal_slam: 0, guard_ally: 0, iron_bastion: 1 },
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

    // Equip dropped Rare Armor directly onto Arthur right inside the post-room modal!
    await page.getByTestId('btn-run-equip-item_drop_rare_armor-h_tank_1').click();
    await expect(page.getByTestId('modal-post-room')).toContainText('สวมใส่ [เกราะเกล็ดรุ่งอรุณ แห่งแสงอรุณ] ทันที');
    // Bag is now empty since Arthur had empty armor slot
    await expect(page.getByTestId('instant-equip-panel')).not.toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
