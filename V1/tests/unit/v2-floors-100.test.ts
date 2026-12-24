import { describe, expect, it } from 'vitest';
import { BOSS_ARTIFACTS, createArtifactEquipmentItem } from '../../src/data/artifacts';
import { MAIN_EQUIPMENT_SLOTS } from '../../src/data/items';
import {
  applyMoveAction,
  applyPassAction,
  applySkillAction,
  buildCombatState,
  canUseSkill,
  executeEnemyTurn,
  getActiveUnit,
  getCombatEquippedSkills,
  getValidTargetIds,
} from '../../src/engine/combat';
import { getBossIdForFloor, pickEncounterMonsters } from '../../src/engine/dungeon';
import { generateEquipment, upgradeEquipmentItem } from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import { createHero } from '../../src/engine/town';
import type { Hero } from '../../src/types/game';

function equipHighTierGear(
  hero: Hero,
  floor: number,
  rng: ReturnType<typeof createSeededRng>
): Hero {
  const nextEquip = { ...hero.equipment };
  for (const slot of MAIN_EQUIPMENT_SLOTS) {
    let item = generateEquipment(floor, { forcedSlot: slot, forcedRarity: 'epic', rng });
    for (let u = 0; u < 5; u++) {
      const up = upgradeEquipmentItem(item, 99999, 999, rng);
      if (up.ok) item = up.item;
    }
    nextEquip[slot] = item;
  }
  return { ...hero, equipment: nextEquip };
}

function makeEndgameParty(
  floor: number,
  rng: ReturnType<typeof createSeededRng>
): Hero[] {
  const tank = equipHighTierGear(
    {
      ...createHero('tank', 'T', rng, { backgroundId: 'wall_guard', traits: ['steadfast'] }),
      level: 20,
      ascendancyId: 'aegis_warden',
      ascendancyNodes: ['aw_s1', 'aw_twin_guard', 'aw_s3', 'aw_permafrost', 'aw_s5', 'aw_oath'],
      skillLevels: { shield_bash: 3, provoke: 3, tidal_slam: 3, iron_bastion: 3 },
      equippedActiveIds: ['shield_bash', 'provoke', 'tidal_slam'],
      equippedUltimateId: 'iron_bastion',
    },
    floor,
    rng
  );
  const sw = equipHighTierGear(
    {
      ...createHero('swordsman', 'S', rng, { backgroundId: 'arena_duelist', traits: ['hawkeye'] }),
      level: 20,
      ascendancyId: 'crimson_bloodblade',
      ascendancyNodes: ['cb_s1', 'cb_arterial_rend', 'cb_s3', 'cb_blood_pact', 'cb_s6', 'cb_blood_moon'],
      skillLevels: { heroic_slash: 3, flame_charge: 3, thunder_cleave: 3, dawnbreaker: 3 },
      equippedActiveIds: ['heroic_slash', 'flame_charge', 'thunder_cleave'],
      equippedUltimateId: 'blood_moon_execution',
    },
    floor,
    rng
  );
  const mage = equipHighTierGear(
    {
      ...createHero('mage', 'M', rng, { backgroundId: 'flame_scholar', traits: ['elemental_conduit'] }),
      level: 20,
      ascendancyId: 'elementalist',
      ascendancyNodes: ['el_s1', 'el_crit_reactions', 'el_s3', 'el_mastermind', 'el_s4', 'el_prismatic_ult'],
      skillLevels: { arcane_strike: 3, fire_bolt: 3, water_ball: 3, chain_lightning: 3, pyroclasm: 3 },
      equippedActiveIds: ['fire_bolt', 'water_ball', 'chain_lightning', 'arcane_strike'],
      equippedUltimateId: 'prismatic_cataclysm',
    },
    floor,
    rng
  );
  const cleric = equipHighTierGear(
    {
      ...createHero('healer', 'H', rng, { backgroundId: 'temple_acolyte', traits: ['benevolent'] }),
      level: 20,
      ascendancyId: 'radiant_saint',
      ascendancyNodes: ['rs_s1', 'rs_overheal_shield', 'rs_s2', 'rs_guardian_angel', 'rs_s5', 'rs_shared_grace'],
      skillLevels: { purifying_stream: 3, healing_tide: 3, sanctuary_light: 3, divine_miracle: 3 },
      equippedActiveIds: ['purifying_stream', 'healing_tide', 'sanctuary_light'],
      equippedUltimateId: 'divine_miracle',
    },
    floor,
    rng
  );

  tank.equipment.artifact = createArtifactEquipmentItem('artifact_f45_archon_aegis', undefined, rng);
  sw.equipment.artifact = createArtifactEquipmentItem('artifact_f60_satan_brand', undefined, rng);
  mage.equipment.artifact = createArtifactEquipmentItem('artifact_f50_mammon_scale', undefined, rng);
  cleric.equipment.artifact = createArtifactEquipmentItem('artifact_f40_beelzebub_chalice', undefined, rng);
  return [tank, sw, mage, cleric];
}

function simulateBoss(floor: number, trials: number, seedBase: number): { winRate: number; avgRounds: number } {
  let wins = 0;
  let totalRounds = 0;
  for (let t = 0; t < trials; t++) {
    const rng = createSeededRng(seedBase + t * 131);
    const party = makeEndgameParty(Math.max(50, floor - 2), rng);
    const monsterIds = pickEncounterMonsters(floor, rng);
    let combat = buildCombatState(floor, party, {}, monsterIds, rng);
    let guard = 0;

    while (combat.status === 'ongoing' && guard < 200) {
      guard += 1;
      const active = getActiveUnit(combat);
      if (!active) break;

      if (active.side === 'enemy') {
        combat = executeEnemyTurn(combat, rng);
      } else {
        const skills = getCombatEquippedSkills(active);
        const usable = skills.filter((s) => canUseSkill(combat, active, s.id).ok);
        const hurtAlly = combat.heroes
          .filter((h) => !h.isDead && h.hp / h.maxHp < 0.6)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const healSkill = hurtAlly ? usable.find((s) => s.isHeal) : undefined;
        const ultSkill = usable.find((s) => s.kind === 'ultimate');
        const chosen =
          healSkill ??
          ultSkill ??
          [...usable].sort((a, b) => (b.multiplier || 0.2) - (a.multiplier || 0.2))[0];

        if (chosen) {
          const valid = getValidTargetIds(combat, active, chosen);
          const targetId =
            chosen.isHeal && hurtAlly && valid.includes(hurtAlly.id) ? hurtAlly.id : valid[0];
          combat = applySkillAction(combat, active.id, chosen.id, targetId, { rng });
        } else {
          const aliveCount = combat.heroes.filter((h) => !h.isDead).length;
          if (active.rank > 1) combat = applyMoveAction(combat, active.id, 'forward', rng);
          else if (active.rank < aliveCount) combat = applyMoveAction(combat, active.id, 'back', rng);
          else combat = applyPassAction(combat, active.id, rng);
        }
      }
    }

    if (combat.status === 'victory') wins += 1;
    totalRounds += combat.round;
  }
  return { winRate: wins / trials, avgRounds: totalRounds / trials };
}

describe('V2.0 Expansion: Floors 51-100 & Deadly Sin Bosses #4-#7 (Satan, Leviathan, Belphegor, Lucifer)', () => {
  it('registers all 4 new Sin Bosses (#4-#7) and their signature Sin Artifacts (#11-#14)', () => {
    expect(getBossIdForFloor(60)).toBe('sin_satan');
    expect(getBossIdForFloor(75)).toBe('sin_leviathan');
    expect(getBossIdForFloor(85)).toBe('sin_belphegor');
    expect(getBossIdForFloor(100)).toBe('sin_lucifer');

    expect(BOSS_ARTIFACTS['artifact_f60_satan_brand']?.bossId).toBe('sin_satan');
    expect(BOSS_ARTIFACTS['artifact_f75_leviathan_mirror']?.bossId).toBe('sin_leviathan');
    expect(BOSS_ARTIFACTS['artifact_f85_belphegor_hourglass']?.bossId).toBe('sin_belphegor');
    expect(BOSS_ARTIFACTS['artifact_f100_lucifer_crown']?.bossId).toBe('sin_lucifer');
  });

  it('validates balanced winnability against Satan (F60), Leviathan (F75), Belphegor (F85), and Lucifer (F100)', () => {
    const f60 = simulateBoss(60, 4, 6000);
    const f75 = simulateBoss(75, 4, 7500);
    const f85 = simulateBoss(85, 4, 8500);
    const f100 = simulateBoss(100, 4, 10000);

    expect(f60.winRate).toBeGreaterThanOrEqual(0.5);
    expect(f75.winRate).toBeGreaterThanOrEqual(0.5);
    expect(f85.winRate).toBeGreaterThanOrEqual(0.5);
    expect(f100.winRate).toBeGreaterThanOrEqual(0.5);
    expect(f100.avgRounds).toBeLessThan(40);
  });
});
