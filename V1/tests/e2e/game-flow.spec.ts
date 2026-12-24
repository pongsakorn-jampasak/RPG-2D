import { expect, test, type Page } from '@playwright/test';

async function expectPixelImageLoaded(page: Page, testId: string): Promise<void> {
  const img = page.getByTestId(testId);
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el) => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0))
    .toBe(true);
}

test.describe('Radiant Spire V1.0 (6 Classes, 12 Ascendancies, Floors 1–50 & 3 Sin Bosses) — E2E Flow (Headless)', () => {
  test('Town Hub, Character Sanctuary (4 Equipment Slots incl. Artifact), 6-Class Guild Recruit Board, Forge Relic Vault, Temple & Floor 1 Combat', async ({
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
    await expect(page.getByTestId('res-gold')).toHaveText('350');
    await expect(page.getByTestId('res-shards')).toHaveText('8');
    await expect(page.getByTestId('res-potions')).toHaveText('2');
    await expect(page.getByTestId('res-resist-potions')).toHaveText('1');

    // Click starter Tank on persistent rail -> opens 4-page Character Sanctuary
    const starterRailCard = page.locator('[data-testid^="hub-hero-card-"]').first();
    await expect(page.locator('[data-testid^="rail-sp-alert-"]').first()).toBeVisible();
    await starterRailCard.click();
    await expect(page.getByTestId('hero-detail-modal')).toBeVisible();

    // PAGE 1: STATS (Name, LV/EXP, Background + Quirks, Clickable Stat Explanations, HD-2D Model Stage)
    await expect(page.getByTestId('char-page-stats')).toBeVisible();
    await expect(page.getByTestId('character-model-stage')).toBeVisible();
    await expect(page.getByTestId('dossier-level-block')).toContainText('LV.1');
    await expect(page.getByTestId('dossier-quirks-section')).toContainText('จิตใจมั่นคง');

    // Rename hero inline on Page 1
    await page.getByTestId('btn-start-rename').click();
    await page.getByTestId('input-rename-hero').fill('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-save-rename').click();
    await expect(page.getByTestId('sheet-hero-name')).toHaveText('เซอร์อาร์เธอร์');

    // Click a stat row -> verifies explanation card explains effect & formula
    await page.getByTestId('stat-row-dodge').click();
    await expect(page.getByTestId('stat-explanation-card')).toBeVisible();
    await expect(page.getByTestId('stat-explanation-card')).toContainText('SPD / (SPD + 90)');
    await page.getByTestId('stat-row-critDmg').click();
    await expect(page.getByTestId('stat-explanation-card')).toContainText('ความแรงคริติคอล');
    await page.getByTestId('btn-close-stat-explanation').click();
    await expect(page.getByTestId('stat-explanation-card')).toHaveCount(0);

    // PAGE 2: EQUIPMENT (4 Slots: Weapon + Armor + Accessory + Boss Artifact!)
    await page.getByTestId('tab-char-equipment').click();
    await expect(page.getByTestId('char-page-equipment')).toBeVisible();
    await expect(page.getByTestId('character-model-stage')).toBeVisible();
    // Starter Tank has weapon equipped + 3 empty slots (armor, accessory, artifact)
    await expect(page.locator('.empty-slot-placeholder')).toHaveCount(3);
    await expect(page.getByTestId('char-equip-inspector')).toBeVisible();
    await expect(page.getByTestId('inspector-substats')).toContainText('0 /');

    // Upgrade equipped weapon directly on Page 2 (+0 -> +1 unlocks 1st Substat!)
    const goldBeforeUpgrade = Number(await page.getByTestId('res-gold').textContent());
    await page.locator('[data-testid^="btn-char-upgrade-"]').click();
    await expect(page.getByTestId('inspector-substats')).toContainText('1 /');
    await expect(page.getByTestId('sanctum-notice')).toContainText('ปลดล็อก Substat');
    expect(Number(await page.getByTestId('res-gold').textContent())).toBeLessThan(goldBeforeUpgrade);

    // PAGE 3: SKILL TREE (Unlock Provoke)
    await page.getByTestId('tab-char-skills').click();
    await expect(page.getByTestId('char-page-skills')).toBeVisible();
    await expect(page.getByTestId('skill-tree-view')).toBeVisible();
    await expect(page.getByTestId('selected-hero-sp')).toHaveText('1');

    await page.getByTestId('skill-node-provoke').click();
    await page.getByTestId('btn-upgrade-skill-provoke').click();
    await expect(page.getByTestId('selected-hero-sp')).toHaveText('0');

    // Close Character Sanctuary
    await page.getByTestId('btn-close-hero-sheet').click();
    await expect(page.getByTestId('hero-detail-modal')).toHaveCount(0);
    await expect(page.locator('[data-testid^="rail-sp-alert-"]')).toHaveCount(0);

    // 2. Guild (6-Class Stage Coach Recruit Board, no Rarity, flat 50G + Backgrounds)
    await page.getByTestId('hub-landmark-guild').click();
    await expect(page.getByTestId('location-scene-guild')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-guild');
    await expect(page.getByTestId('recruit-board')).toBeVisible();
    await expect(page.locator('[data-testid^="recruit-card-"]')).toHaveCount(6);
    await page.locator('[data-testid^="btn-hire-"]').first().click();
    await expect(page.locator('[data-testid^="hub-hero-card-"]')).toHaveCount(2);
    await page.getByTestId('btn-refresh-board').click();
    await expect(page.getByTestId('town-notice')).toContainText('รีเฟรชรายชื่อผู้สมัคร');

    // Open Character Sanctuary and switch between the 2 living heroes via top Hero Switcher
    await page.locator('[data-testid^="hub-hero-card-"]').first().click();
    await expect(page.locator('[data-testid^="char-switcher-"]')).toHaveCount(2);
    await page.locator('[data-testid^="char-switcher-"]').nth(1).click();
    await expect(page.getByTestId('sheet-hero-name')).not.toHaveText('เซอร์อาร์เธอร์');
    await page.getByTestId('btn-close-hero-sheet').click();

    // Return to Town Hub
    await page.getByTestId('btn-back-to-hub').click();
    await expect(page.getByTestId('town-hub')).toBeVisible();

    // 3. Buy-Only Town Shop + Relic Vault (10 Boss Artifacts)
    await page.getByTestId('hub-landmark-forge').click();
    await expect(page.getByTestId('location-scene-forge')).toBeVisible();
    await expectPixelImageLoaded(page, 'scene-bg-forge');

    await expect(page.getByTestId('forge-equipment-shop')).toBeVisible();
    const firstAffordableOffer = page.locator('[data-testid^="shop-tile-"]:not(.is-dimmed)').first();
    await expect(firstAffordableOffer.locator('.tile-main-stat')).toHaveCount(2);
    await firstAffordableOffer.click();
    await expect(page.getByTestId('forge-shop-inspector')).toBeVisible();
    await page.locator('[data-testid^="btn-buy-forge-item-"]').click();
    await expect(page.getByTestId('town-notice')).toContainText('เข้าคลังเมืองแล้ว');

    // Check Relic Vault tab (10 Boss Artifacts F5..F50)
    await page.getByTestId('forge-tab-relics').click();
    await expect(page.getByTestId('forge-relic-vault')).toBeVisible();
    await expect(page.locator('[data-testid^="vault-relic-"]')).toHaveCount(14);
    await expect(page.getByTestId('vault-relic-artifact_f50_mammon_scale')).toBeVisible();
    await expect(page.getByTestId('vault-relic-artifact_f100_lucifer_crown')).toBeVisible();

    // Switch to Supplies tab -> Buy Shard, Heal Potion, Resist Potion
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

    // Use Elemental Resist Potion in combat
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

  test('Legacy V0.8 Save Migration -> Fallen Hero Grayscale on Rail -> Drag into Temple Slot to Resurrect LV.4 -> 6-Class Emergency Free Recruit -> Reset to Hub', async ({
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
      gold: 90,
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

    // Emergency recruit bar now covers all 6 classes including Rogue!
    await page.getByTestId('tab-guild').click();
    await expect(page.getByTestId('emergency-recruit-bar')).toBeVisible();
    await page.getByTestId('btn-recruit-rogue').click();
    await expect(page.getByTestId('res-gold')).toHaveText('20');

    await page.getByTestId('btn-reset-game').click();
    await expect(page.getByTestId('town-hub')).toBeVisible();
    await expect(page.getByTestId('res-gold')).toHaveText('350');

    expect(consoleErrors).toEqual([]);
  });

  test('Post-Combat Bag Drag-and-Drop + Old vs New Comparison: compare & drag dropped Epic armor onto hero', async ({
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
      version: 2,
      gold: 200,
      shards: 6,
      phoenixTears: 1,
      potionsOwned: 2,
      resistPotionsOwned: 1,
      unlockedCheckpoint: 1,
      highestFloorCleared: 1,
      v1Cleared: false,
      claimedBossArtifacts: [],
      relicVault: [],
      roster: [
        {
          id: 'h_tank_1',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          ascendancyId: null,
          ascendancyNodes: [],
          backgroundId: 'wall_guard',
          traits: ['steadfast'],
          level: 2,
          exp: 15,
          skillPoints: 1,
          skillLevels: { shield_bash: 1, provoke: 1, bastion_riposte: 0 },
          equippedActiveIds: ['shield_bash', 'provoke'],
          equippedUltimateId: null,
          equipment: { weapon: null, armor: null, accessory: null, artifact: null },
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

  test('V1.0 Guide Codex (8 Categories incl. 3 Sin Bosses), New Class Ascendancy (Archer -> Warden Trapper at LV.17 = 8 pts), Quirk Cleansing, Relic Reforge, 10 Checkpoints & Floor 50 Mammon Toll', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    // 1. Open Guide Codex from TopBar, browse all 8 V1.0 categories, test search filter!
    await page.getByTestId('btn-open-codex').click();
    await expect(page.getByTestId('guide-codex-modal')).toBeVisible();

    for (const catId of ['town', 'progression', 'equipment', 'elements', 'combos', 'classes', 'combat', 'sins']) {
      await page.getByTestId(`codex-cat-${catId}`).click();
      await expect(page.getByTestId('codex-content')).toBeVisible();
    }
    await page.getByTestId('codex-cat-combos').click();
    await expect(page.getByTestId('codex-combo-vaporize')).toContainText('1.75×');
    await expect(page.getByTestId('codex-combo-melt')).toContainText('2.00×');
    await expect(page.getByTestId('codex-combo-overload')).toContainText('2.5×');

    // Instant Search filter for Sin Boss & Combos
    await page.getByTestId('codex-search-input').fill('แมมมอน');
    await expect(page.getByTestId('codex-search-results')).toContainText('แมมมอน');
    await page.getByTestId('codex-search-input').fill('ละลาย');
    await expect(page.getByTestId('codex-search-results')).toContainText('ละลาย (Melt)');
    await page.getByTestId('btn-close-codex').click();
    await expect(page.getByTestId('guide-codex-modal')).toHaveCount(0);

    // 2. Import V1.0 endgame save (LV.17 Archer + Swordsman + Rogue, F45 Checkpoint, Relic Vault w/ Asmodeus Masque, Negative Quirk)
    const v1Save = {
      version: 2,
      gold: 800,
      shards: 20,
      phoenixTears: 2,
      potionsOwned: 3,
      resistPotionsOwned: 3,
      unlockedCheckpoint: 45,
      highestFloorCleared: 45,
      v1Cleared: false,
      claimedBossArtifacts: ['artifact_f30_asmodeus_masque'],
      relicVault: ['artifact_f30_asmodeus_masque'],
      roster: [
        {
          id: 'h_sw_17',
          name: 'เวนซ์',
          primaryClassId: 'swordsman',
          ascendancyId: null,
          ascendancyNodes: [],
          backgroundId: 'arena_duelist',
          traits: ['steadfast', 'timid'],
          level: 17,
          exp: 0,
          skillPoints: 5,
          skillLevels: { heroic_slash: 3, flame_charge: 2, thunder_cleave: 2, dawnbreaker: 2 },
          equippedActiveIds: ['heroic_slash', 'flame_charge', 'thunder_cleave'],
          equippedUltimateId: 'dawnbreaker',
          equipment: { weapon: null, armor: null, accessory: null, artifact: null },
          status: 'alive',
          deathCount: 0,
        },
        {
          id: 'h_arch_17',
          name: 'ซิลวาน่า',
          primaryClassId: 'archer',
          ascendancyId: null,
          ascendancyNodes: [],
          backgroundId: 'wandering_smith',
          traits: ['hawkeye'],
          level: 17,
          exp: 0,
          skillPoints: 5,
          skillLevels: { swift_shot: 3, frost_arrow: 2, hunters_mark: 2, rain_of_arrows: 2 },
          equippedActiveIds: ['swift_shot', 'frost_arrow', 'hunters_mark'],
          equippedUltimateId: 'rain_of_arrows',
          equipment: { weapon: null, armor: null, accessory: null, artifact: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['h_sw_17', 'h_arch_17'],
      recruitBoard: [],
      stash: [],
      activeRun: null,
      townNotice: null,
    };

    await page.getByTestId('input-import-save').setInputFiles({
      name: 'v1-endgame-town.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(v1Save)),
    });

    // Cleanse Negative Quirk ('timid') in Temple!
    await page.getByTestId('hub-landmark-temple').click();
    await expect(page.getByTestId('temple-quirk-cleanse')).toBeVisible();
    await page.getByTestId('btn-cleanse-h_sw_17-timid').click();
    await expect(page.getByTestId('town-notice')).toContainText('บำบัดนิสัยเสีย');
    await expect(page.getByTestId('temple-quirk-cleanse')).toHaveCount(0);

    // Reforge Asmodeus's Masque from Relic Vault in Forge!
    await page.getByTestId('tab-forge').click();
    await page.getByTestId('forge-tab-relics').click();
    await expect(page.getByTestId('btn-reforge-artifact_f30_asmodeus_masque')).toBeEnabled();
    await page.getByTestId('btn-reforge-artifact_f30_asmodeus_masque').click();
    await expect(page.getByTestId('town-notice')).toContainText('หลอมคืนอาร์ติแฟกต์');

    // Open Archer -> Ascendancy tab -> LV.17 grants full 8 Ascendancy points -> pick Warden Trapper & unlock nodes!
    await page.getByTestId('hub-hero-card-h_arch_17').click();
    await page.getByTestId('tab-char-ascendancy').click();
    await expect(page.getByTestId('hero-asc-points')).toHaveText('8');

    await page.getByTestId('btn-pick-asc-warden_trapper').click();
    await page.getByTestId('btn-confirm-asc-warden_trapper').click();
    await expect(page.getByTestId('active-ascendancy-badge')).toContainText('พรานกับดักและศรธาตุ');

    await page.getByTestId('asc-node-wt_s1').click();
    await page.getByTestId('btn-unlock-asc-node-wt_s1').click();
    await page.getByTestId('asc-node-wt_dual_traps').click();
    await page.getByTestId('btn-unlock-asc-node-wt_dual_traps').click();
    await expect(page.getByTestId('hero-asc-points')).toHaveText('6');
    await page.getByTestId('btn-close-hero-sheet').click();

    // Open Dungeon Gate -> verify Checkpoint Floor 45 is unlocked (out of 10 checkpoints F1..F45)
    await page.getByTestId('tab-dungeon_gate').click();
    await expect(page.getByTestId('choice-floor-45')).toBeEnabled();

    // 3. Import active Floor 50 Mammon Sin Boss combat save -> verify Sin Boss Banner, Mammon Toll Button & In-Combat Combo Quick-Guide!
    const mammonCombatSave = {
      ...v1Save,
      activeRun: {
        startCheckpoint: 45,
        currentFloor: 50,
        phase: 'combat',
        partyHeroIds: ['h_sw_17', 'h_arch_17'],
        heroSnapshots: {
          h_sw_17: { hp: 320, ultimateGauge: 50, isDead: false, isDeathsDoor: false, expGained: 0 },
          h_arch_17: { hp: 260, ultimateGauge: 50, isDead: false, isDeathsDoor: false, expGained: 0 },
        },
        potionsLeft: 3,
        resistPotionsLeft: 2,
        elementBuffFloorsLeft: 0,
        bag: { gold: 450, shards: 5, phoenixTears: 0, items: [], expEarned: 0 },
        combat: {
          floor: 50,
          biome: 5,
          round: 1,
          heroes: [
            {
              id: 'u_sw',
              sourceId: 'h_sw_17',
              name: 'เวนซ์',
              side: 'hero',
              classId: 'swordsman',
              backgroundId: 'arena_duelist',
              rank: 1,
              size: 1,
              hp: 320,
              maxHp: 320,
              shield: 0,
              atk: 95,
              prot: 22,
              speed: 14,
              acc: 10,
              critRate: 25,
              critDmg: 170,
              fireRes: 10,
              waterRes: 10,
              iceRes: 10,
              lightningRes: 10,
              fireDmgPct: 0,
              waterDmgPct: 0,
              iceDmgPct: 0,
              lightningDmgPct: 0,
              reactionDmgPct: 0,
              aura: null,
              burn: null,
              bleed: null,
              shock: null,
              poisons: [],
              buffs: [],
              cooldowns: {},
              skillLevels: { heroic_slash: 3, flame_charge: 2, thunder_cleave: 2, dawnbreaker: 2 },
              equippedActiveIds: ['heroic_slash', 'flame_charge', 'thunder_cleave'],
              equippedUltimateId: 'dawnbreaker',
              ultimateGauge: 50,
              isDeathsDoor: false,
              deathblowRes: 70,
              isDead: false,
            },
            {
              id: 'u_arch',
              sourceId: 'h_arch_17',
              name: 'ซิลวาน่า',
              side: 'hero',
              classId: 'archer',
              backgroundId: 'wandering_smith',
              rank: 2,
              size: 1,
              hp: 260,
              maxHp: 260,
              shield: 0,
              atk: 105,
              prot: 14,
              speed: 16,
              acc: 15,
              critRate: 35,
              critDmg: 185,
              fireRes: 10,
              waterRes: 10,
              iceRes: 10,
              lightningRes: 10,
              fireDmgPct: 0,
              waterDmgPct: 0,
              iceDmgPct: 0,
              lightningDmgPct: 0,
              reactionDmgPct: 0,
              aura: null,
              burn: null,
              bleed: null,
              shock: null,
              poisons: [],
              buffs: [],
              cooldowns: {},
              skillLevels: { swift_shot: 3, frost_arrow: 2, hunters_mark: 2, rain_of_arrows: 2 },
              equippedActiveIds: ['swift_shot', 'frost_arrow', 'hunters_mark'],
              equippedUltimateId: 'rain_of_arrows',
              ultimateGauge: 50,
              isDeathsDoor: false,
              deathblowRes: 70,
              isDead: false,
            },
          ],
          enemies: [
            {
              id: 'u_mammon',
              sourceId: 'sin_mammon',
              monsterId: 'sin_mammon',
              name: 'แมมมอน แห่งความโลภ (7 บาป #3)',
              side: 'enemy',
              isBossOrMiniBoss: true,
              sinBossId: 'mammon',
              rank: 1,
              size: 2,
              hp: 2500,
              maxHp: 2500,
              shield: 450,
              atk: 68,
              prot: 30,
              speed: 10,
              acc: 14,
              critRate: 15,
              critDmg: 175,
              fireRes: 15,
              waterRes: 15,
              iceRes: 15,
              lightningRes: -15,
              fireDmgPct: 0,
              waterDmgPct: 0,
              iceDmgPct: 0,
              lightningDmgPct: 0,
              reactionDmgPct: 0,
              aura: { element: 'fire', turns: 2 },
              burn: null,
              bleed: null,
              shock: null,
              poisons: [],
              buffs: [],
              cooldowns: {},
              skillLevels: {},
              ultimateGauge: 0,
              isDeathsDoor: false,
              deathblowRes: 0,
              isDead: false,
            },
          ],
          summons: [],
          traps: [],
          turnOrder: ['u_arch', 'u_sw', 'u_mammon'],
          activeUnitIndex: 0,
          status: 'ongoing',
          logs: ['👑 บอส 7 บาป #3 แมมมอน ปรากฏกายพร้อมเกราะทองคำ!'],
          lastFx: null,
        },
        currentEvent: null,
        lastEventResult: null,
        lastRoomSummary: null,
        recentDrops: [],
      },
    };

    await page.getByTestId('input-import-save').setInputFiles({
      name: 'mammon-f50-combat.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(mammonCombatSave)),
    });

    await expect(page.getByTestId('combat-arena')).toBeVisible();
    await expect(page.getByTestId('sin-boss-banner')).toBeVisible();
    await expect(page.getByTestId('sin-boss-banner')).toContainText('แมมมอน');

    // Pay Mammon Golden Toll (-100G) to weaken Golden Toll by 40%!
    await expect(page.getByTestId('btn-pay-mammon-toll')).toBeEnabled();
    await page.getByTestId('btn-pay-mammon-toll').click();
    await expect(page.getByTestId('sin-boss-banner')).toContainText('จ่ายภาษีรอบนี้แล้ว');

    // Open In-Combat Elemental Combo Quick-Guide -> sees live Fire aura on Mammon -> Close!
    await expectPixelImageLoaded(page, 'battle-bg-biome-5');
    await expectPixelImageLoaded(page, 'battle-vs-crest');
    await expectPixelImageLoaded(page, 'monster-sprite-sin_mammon');

    await page.getByTestId('btn-combat-combo-guide').click();
    await expect(page.getByTestId('guide-codex-modal')).toBeVisible();
    await expect(page.getByTestId('codex-live-aura-banner')).toBeVisible();
    await expect(page.getByTestId('codex-combo-grid')).toBeVisible();
    await page.getByTestId('btn-close-codex').click();
    await expect(page.getByTestId('guide-codex-modal')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });

  test('One-Shot Animation & Pixel-RPG Stage Verification: Attack/Hit plays ONCE and auto-returns to idle without stuck callouts', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    // Hire a 2nd hero so we have 2 heroes in Floor 1 combat
    await page.getByTestId('hub-landmark-guild').click();
    await page.locator('[data-testid^="btn-hire-"]').first().click();
    await page.getByTestId('tab-dungeon_gate').click();
    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();

    // Verify Pixel Art Biome 1 backdrop, VS crest, and Pixel Monster sprites loaded cleanly
    await expectPixelImageLoaded(page, 'battle-bg-biome-1');
    await expectPixelImageLoaded(page, 'battle-vs-crest');
    const firstMonsterImg = page.locator('[data-testid^="monster-sprite-"]').first();
    await expect(firstMonsterImg).toBeVisible();
    await expect
      .poll(() => firstMonsterImg.evaluate((el) => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0))
      .toBe(true);

    // Wait for hero turn, then strike an enemy
    await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });

    const firstSkill = page.locator('[data-testid^="skill-btn-"]:not([disabled])').first();
    await firstSkill.click();
    const targetEnemy = page.locator('[data-testid^="enemy-unit-rank-"].is-valid-target').first();
    if (await targetEnemy.isVisible()) {
      await targetEnemy.click();
    }

    // Wait for enemy counter-turn (if any) + one-shot animation/callout windows (460ms + 860ms) to settle WITHOUT clicking anything else!
    await expect(page.getByTestId('btn-combat-flee')).toBeEnabled({ timeout: 8000 });
    await page.waitForTimeout(1000);

    // Assert EVERY sprite on screen has settled strictly back to 'idle' (NOT stuck looping 'attack' or 'hit'!)
    const animStates = await page.locator('[data-anim]').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-anim'))
    );
    expect(animStates.length).toBeGreaterThan(0);
    for (const anim of animStates) {
      expect(anim).toBe('idle');
    }

    // Assert floating damage callout has cleared cleanly (NOT frozen over status badges!)
    await expect(page.locator('.float-callout')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });

  test('HD-2D Atmosphere, Enemy Intent Telegraph, SFX/BGM Toggles & Combat Keyboard Shortcuts', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Toggle SFX Mute & BGM buttons in TopBar
    const muteBtn = page.getByTestId('btn-toggle-mute');
    const bgmBtn = page.getByTestId('btn-toggle-bgm');
    await expect(muteBtn).toContainText('SFX');
    await muteBtn.click();
    await expect(muteBtn).toContainText('🔇');
    await muteBtn.click();
    await expect(muteBtn).toContainText('🔊');
    await bgmBtn.click();
    await expect(bgmBtn).toContainText('🎵 BGM');
    await bgmBtn.click();
    await expect(bgmBtn).toContainText('ปิด BGM');

    // Enter Floor 1 combat
    await page.getByTestId('hub-landmark-guild').click();
    await page.getByTestId('tab-dungeon_gate').click();
    await page.getByTestId('btn-start-floor-1').click();
    await expect(page.getByTestId('combat-arena')).toBeVisible();

    // Verify Biome Atmosphere Canvas & Enemy Intent badge render
    await expect(page.getByTestId('biome-particles-1')).toBeVisible();
    await expect(page.getByTestId('enemy-intent-rank-1')).toBeVisible();

    // Wait for a hero turn, then use keyboard shortcut 'p' (Pass Turn) and confirm log updates
    await expect(page.getByTestId('btn-combat-pass')).toBeEnabled({ timeout: 10000 });
    await page.keyboard.press('p');
    await expect(page.getByTestId('combat-log')).toContainText('ข้ามเทิร์น');

    expect(consoleErrors).toEqual([]);
  });
});
