import { describe, expect, it } from 'vitest';
import { createArtifactEquipmentItem } from '../../src/data/artifacts';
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
import { pickEncounterMonsters } from '../../src/engine/dungeon';
import { generateEquipment, upgradeEquipmentItem } from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import { createHero } from '../../src/engine/town';
import type { Hero } from '../../src/types/game';

function equipTierGear(
  hero: Hero,
  floor: number,
  rarity: 'common' | 'rare' | 'epic',
  upgradeTarget: number,
  rng: ReturnType<typeof createSeededRng>
): Hero {
  const nextEquip = { ...hero.equipment };
  for (const slot of MAIN_EQUIPMENT_SLOTS) {
    let item = generateEquipment(floor, { forcedSlot: slot, forcedRarity: rarity, rng });
    for (let u = 0; u < upgradeTarget; u++) {
      const up = upgradeEquipmentItem(item, 99999, 999, rng);
      if (up.ok) item = up.item;
    }
    nextEquip[slot] = item;
  }
  return { ...hero, equipment: nextEquip };
}

function simulateFight(
  floor: number,
  party: Hero[],
  trials: number,
  seedBase: number
): { winRate: number; avgRounds: number } {
  let wins = 0;
  let totalRounds = 0;

  for (let t = 0; t < trials; t++) {
    const rng = createSeededRng(seedBase + t * 97);
    const monsterIds = pickEncounterMonsters(floor, rng);
    let combat = buildCombatState(floor, party, {}, monsterIds, rng);
    let guard = 0;

    while (combat.status === 'ongoing' && guard < 180) {
      guard += 1;
      const active = getActiveUnit(combat);
      if (!active) break;

      if (active.side === 'enemy') {
        combat = executeEnemyTurn(combat, rng);
      } else {
        const skills = getCombatEquippedSkills(active);
        const usable = skills.filter((s) => canUseSkill(combat, active, s.id).ok);
        // Smart heuristic: heal if ally < 55%, else ultimate, else highest multiplier skill
        const hurtAlly = combat.heroes
          .filter((h) => !h.isDead && h.hp / h.maxHp < 0.55)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const healSkill = hurtAlly ? usable.find((s) => s.isHeal) : undefined;
        const ultSkill = usable.find((s) => s.kind === 'ultimate');
        const chosen =
          healSkill ??
          ultSkill ??
          [...usable].sort((a, b) => (b.multiplier || 0.2) - (a.multiplier || 0.2))[0];

        if (chosen) {
          const valid = getValidTargetIds(combat, active, chosen);
          const targetId = chosen.isHeal && hurtAlly && valid.includes(hurtAlly.id)
            ? hurtAlly.id
            : valid[0];
          combat = applySkillAction(combat, active.id, chosen.id, targetId, { rng });
        } else {
          // Displaced out of launch rank (e.g., Asmodeus Curtain Pull) -> step back into formation
          const wantsBackline =
            active.classId === 'healer' || active.classId === 'mage' || active.classId === 'archer';
          const aliveCount = combat.heroes.filter((h) => !h.isDead).length;
          if (wantsBackline && active.rank < aliveCount) {
            combat = applyMoveAction(combat, active.id, 'back', rng);
          } else if (!wantsBackline && active.rank > 1) {
            combat = applyMoveAction(combat, active.id, 'forward', rng);
          } else {
            combat = applyPassAction(combat, active.id, rng);
          }
        }
      }
    }

    if (combat.status === 'victory') wins += 1;
    totalRounds += combat.round;
  }

  return { winRate: wins / trials, avgRounds: totalRounds / trials };
}

describe('V1.0 Balance Simulation Across Floors 1 -> 50 (Including Sin Bosses F30 / F40 / F50)', () => {
  it('validates smooth combat balance from Floor 1 through Asmodeus (F30), Beelzebub (F40), and Mammon (F50)', () => {
    const rng = createSeededRng(2026);

    // 1. Floor 1 starter party (4 heroes LV.1, starter gear)
    const p1 = [
      createHero('tank', 'T', rng, { backgroundId: 'wall_guard', traits: [] }),
      createHero('swordsman', 'S', rng, { backgroundId: 'arena_duelist', traits: [] }),
      createHero('archer', 'A', rng, { backgroundId: 'wandering_smith', traits: [] }),
      createHero('healer', 'H', rng, { backgroundId: 'temple_acolyte', traits: [] }),
    ];
    const f1 = simulateFight(1, p1, 6, 100);
    expect(f1.winRate).toBeGreaterThanOrEqual(0.5);

    // 2. Floor 30 Sin Boss #1: Asmodeus (LV.12 party, Tier 3 Rare +3 gear + Ascendancies)
    const makeHighParty = (lv: number, floor: number, rarity: 'rare' | 'epic', upg: number, withRelics: boolean) => {
      const tank = equipTierGear(
        {
          ...createHero('tank', 'T', rng, { backgroundId: 'wall_guard', traits: ['steadfast'] }),
          level: lv,
          ascendancyId: 'aegis_warden',
          ascendancyNodes: ['aw_s1', 'aw_twin_guard', 'aw_s3', 'aw_permafrost', 'aw_s5', 'aw_oath'],
          skillLevels: { shield_bash: 3, provoke: 2, tidal_slam: 3, iron_bastion: 3 },
          equippedActiveIds: ['shield_bash', 'provoke', 'tidal_slam'],
          equippedUltimateId: 'iron_bastion',
        },
        floor,
        rarity,
        upg,
        rng
      );
      const sw = equipTierGear(
        {
          ...createHero('swordsman', 'S', rng, { backgroundId: 'arena_duelist', traits: ['hawkeye'] }),
          level: lv,
          ascendancyId: 'crimson_bloodblade',
          ascendancyNodes: ['cb_s1', 'cb_arterial_rend', 'cb_s3', 'cb_blood_pact', 'cb_s6', 'cb_blood_moon'],
          skillLevels: { heroic_slash: 3, flame_charge: 3, thunder_cleave: 3, dawnbreaker: 3 },
          equippedActiveIds: ['heroic_slash', 'flame_charge', 'thunder_cleave'],
          equippedUltimateId: 'blood_moon_execution',
        },
        floor,
        rarity,
        upg,
        rng
      );
      const mage = equipTierGear(
        {
          ...createHero('mage', 'M', rng, { backgroundId: 'flame_scholar', traits: ['elemental_conduit'] }),
          level: lv,
          ascendancyId: 'elementalist',
          ascendancyNodes: ['el_s1', 'el_crit_reactions', 'el_s3', 'el_mastermind', 'el_s4', 'el_prismatic_ult'],
          skillLevels: { arcane_strike: 2, fire_bolt: 3, water_ball: 3, chain_lightning: 3, pyroclasm: 3 },
          equippedActiveIds: ['fire_bolt', 'water_ball', 'chain_lightning', 'arcane_strike'],
          equippedUltimateId: 'prismatic_cataclysm',
        },
        floor,
        rarity,
        upg,
        rng
      );
      const cleric = equipTierGear(
        {
          ...createHero('healer', 'H', rng, { backgroundId: 'temple_acolyte', traits: ['benevolent'] }),
          level: lv,
          ascendancyId: 'radiant_saint',
          ascendancyNodes: ['rs_s1', 'rs_overheal_shield', 'rs_s2', 'rs_guardian_angel', 'rs_s5', 'rs_shared_grace'],
          skillLevels: { purifying_stream: 3, healing_tide: 3, sanctuary_light: 3, divine_miracle: 3 },
          equippedActiveIds: ['purifying_stream', 'healing_tide', 'sanctuary_light'],
          equippedUltimateId: 'divine_miracle',
        },
        floor,
        rarity,
        upg,
        rng
      );
      if (withRelics) {
        tank.equipment.artifact = createArtifactEquipmentItem('artifact_f45_archon_aegis');
        sw.equipment.artifact = createArtifactEquipmentItem('artifact_f30_asmodeus_masque');
        mage.equipment.artifact = createArtifactEquipmentItem('artifact_f20_lich_phylactery');
        cleric.equipment.artifact = createArtifactEquipmentItem('artifact_f40_beelzebub_chalice');
      }
      return [tank, sw, mage, cleric];
    };

    const f30 = simulateFight(30, makeHighParty(12, 28, 'epic', 3, false), 5, 3000);
    const f40 = simulateFight(40, makeHighParty(16, 38, 'epic', 4, false), 5, 4000);
    const f50 = simulateFight(50, makeHighParty(20, 48, 'epic', 5, true), 5, 5000);

    // Every Sin Boss fight should be winnable by a properly leveled & geared party without taking 100 rounds!
    expect(f30.winRate).toBeGreaterThanOrEqual(0.4);
    expect(f40.winRate).toBeGreaterThanOrEqual(0.4);
    expect(f50.winRate).toBeGreaterThanOrEqual(0.4);
    expect(f50.avgRounds).toBeLessThan(35);
  });
});
