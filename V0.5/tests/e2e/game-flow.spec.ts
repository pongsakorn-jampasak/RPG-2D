import { expect, test, type Page } from '@playwright/test';

async function expectPixelImageLoaded(page: Page, testId: string): Promise<void> {
  const img = page.getByTestId(testId);
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el) => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0))
    .toBe(true);
}

test.describe('Radiant Spire V0.6.5 Minimal UI & Drag-and-Drop — E2E Flow (Headless)', () => {
  test('Persistent Right Roster Rail, Guild Drag-and-Drop + Stage Coach, Genshin Forge Grid (+1 Substat Unlock), Temple, Dungeon Gate Drag-and-Drop -> Combat -> Return to Hub', async ({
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

    // Click starter Tank on persistent rail -> verify SP alert pip -> open Hero Character Sheet, rename & unlock skill directly!
    const starterRailCard = page.locator('[data-testid^="hub-hero-card-"]').first();
    await expect(page.locator('[data-testid^="rail-sp-alert-"]').first()).toBeVisible();
    await starterRailCard.click();
    await expect(page.getByTestId('hero-detail-modal')).toBeVisible();
    await page.getByTestId('btn-start-rename').click();
    await page.getByTestId('input-rename-hero').fill('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-save-rename').click();
    await expect(page.getByTestId('sheet-hero-name')).toHaveText('เซอร์อาร์เธอร์');

    // Starter Tank has weapon only (2 empty slots) + unlock Provoke right inside HeroDetailModal!
    await expect(page.locator('.empty-slot-placeholder')).toHaveCount(2);
    await expect(page.getByTestId('selected-hero-sp')).toHaveText('1');
    await page.getByTestId('skill-node-provoke').click();
    await page.getByTestId('btn-upgrade-skill-provoke').click();
    await expect(page.getByTestId('selected-hero-sp')).toHaveText('0');
    await page.getByTestId('btn-close-hero-sheet').click();
    await expect(page.getByTestId('hero-detail-modal')).toHaveCount(0);
    // SP alert icon disappears once SP is spent!
    await expect(page.locator('[data-testid^="rail-sp-alert-"]')).toHaveCount(0);

    // 2. Guild (Recruit-only Stage Coach!): no training drop slot, directly shows 4 recruits!
    await page.getByTestId('hub-landmark-guild').click();
    await expect(page.getByTestId('location-scene-guild')).toBeVisible();
    await expect(page.getByTestId('persistent-roster-rail')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-guild');
    await expect(page.getByTestId('guild-drop-slot')).toHaveCount(0);

    await expect(page.getByTestId('recruit-board')).toBeVisible();
    await expect(page.locator('[data-testid^="recruit-card-"]')).toHaveCount(4);
    await page.locator('[data-testid^="btn-hire-"]').first().click();
    await expect(page.locator('[data-testid^="hub-hero-card-"]')).toHaveCount(2);
    await page.getByTestId('btn-refresh-board').click();
    await expect(page.getByTestId('town-notice')).toContainText('รีเฟรชรายชื่อผู้สมัคร');

    // Return to Town Hub
    await page.getByTestId('btn-back-to-hub').click();
    await expect(page.getByTestId('town-hub')).toBeVisible();

    // 3. Genshin-Style Forge: Icon Grid + Category Filters + Click to Inspect + Upgrade (+1 unlocks 1st Substat!)
    await page.getByTestId('hub-landmark-forge').click();
    await expect(page.getByTestId('location-scene-forge')).toBeVisible();
    await expect(page.getByTestId('persistent-roster-rail')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-forge');

    const goldBeforeForge = Number(await page.getByTestId('res-gold').textContent());

    // Buy potion via compact top button
    await page.getByTestId('btn-buy-potion').click();
    await expect(page.getByTestId('res-potions')).toHaveText('3');

    // Open Shop tab -> click first affordable tile -> buy into stash
    await page.getByTestId('forge-tab-shop').click();
    await expect(page.getByTestId('forge-equipment-shop')).toBeVisible();
    await page.locator('[data-testid^="shop-tile-"]:not(.is-dimmed)').first().click();
    await expect(page.getByTestId('forge-shop-inspector')).toBeVisible();
    await expect(page.getByTestId('inspector-substats')).toContainText('0 /');
    await page.locator('[data-testid^="btn-buy-forge-item-"]').click();
    await expect(page.getByTestId('town-notice')).toContainText('เข้าคลังเมืองแล้ว');

    // Switch back to Inventory & Upgrade tab -> filter Weapons -> verify tile shows BOTH Main Stats before click -> upgrade +0 -> +1!
    await page.getByTestId('forge-tab-inventory').click();
    await page.getByTestId('forge-filter-weapon').click();
    const firstWeaponTile = page.locator('[data-testid^="forge-tile-"]').first();
    await expect(firstWeaponTile.locator('.tile-main-stat')).toHaveCount(2);
    await firstWeaponTile.click();
    await expect(page.getByTestId('forge-item-inspector')).toBeVisible();
    await expect(page.getByTestId('inspector-substats')).toContainText('0 /');
    await page.locator('[data-testid^="btn-forge-upgrade-"]').click();
    await expect(page.getByTestId('inspector-substats')).toContainText('1 /');
    await expect(page.getByTestId('town-notice')).toContainText('ปลดล็อก Substat');
    expect(Number(await page.getByTestId('res-gold').textContent())).toBeLessThan(goldBeforeForge);

    // Escape returns to Town Hub
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('town-hub')).toBeVisible();

    // 4. Temple: Golden Angel Statue + Empty Drop Slot + Invalid JSON test
    await page.getByTestId('hub-landmark-temple').click();
    await expect(page.getByTestId('location-scene-temple')).toBeVisible();
    await expect(page.getByTestId('persistent-roster-rail')).toBeVisible();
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

    // 5. Dungeon Gate: Drag hero to Rank slot + Enter Floor 1 Combat -> Retreat -> Auto-return to Hub
    await page.getByTestId('hub-landmark-dungeon').click();
    await expect(page.getByTestId('location-scene-dungeon_gate')).toBeVisible();
    await expect(page.getByTestId('persistent-roster-rail')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-dungeon_gate');
    await expect(page.getByTestId('gate-party-rank-1')).toBeVisible();
    await expect(page.getByTestId('gate-party-rank-2')).toBeVisible();

    const rank1Before = await page.getByTestId('gate-party-rank-1').textContent();
    await page.getByTestId('btn-gate-move-front-2').click();
    const rank1After = await page.getByTestId('gate-party-rank-1').textContent();
    expect(rank1After).not.toEqual(rank1Before);
    await page.getByTestId('btn-gate-move-front-2').click();

    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();
    await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });
    await expect(page.getByTestId('battle-command-skills')).not.toContainText('ล็อก');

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

    // Verify fallen Tank appears grayed-out on the persistent right rail!
    const fallenCard = page.getByTestId('hub-hero-card-hero_fallen_tank');
    await expect(fallenCard).toBeVisible();
    await expect(fallenCard).toHaveAttribute('data-hero-dead', 'true');

    // Embark opens Dungeon Gate with Checkpoint 5 enabled
    await page.getByTestId('btn-hub-embark').click();
    await expect(page.getByTestId('choice-floor-5')).toBeEnabled();

    // Switch to Temple -> Drag grayed-out fallen Tank from persistent rail into Temple Drop Slot!
    await page.getByTestId('tab-temple').click();
    await fallenCard.dragTo(page.getByTestId('temple-drop-slot'));
    await page.getByTestId('btn-resurrect-hero_fallen_tank').click();
    await expect(page.getByTestId('town-notice')).toContainText('LV.4');
    await expect(page.getByTestId('res-tears')).toHaveText('1');
    await expect(page.getByTestId('res-gold')).toHaveText('20');
    await expect(fallenCard).toHaveAttribute('data-hero-dead', 'false');

    // Switch to Guild -> Recruit-only board immediately shows Emergency free recruit when living < 4 AND gold < 45
    await page.getByTestId('tab-guild').click();
    await expect(page.getByTestId('emergency-recruit-bar')).toBeVisible();
    await page.getByTestId('btn-recruit-healer').click();
    await expect(page.getByTestId('res-gold')).toHaveText('20');

    // Reset returns cleanly to Town Hub with 300G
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
});
