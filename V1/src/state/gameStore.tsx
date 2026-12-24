import React, { createContext, useContext, useEffect, useReducer } from 'react';
import type { GuideCategoryId } from '../data/guideCodex';
import {
  applyMoveAction,
  applyPassAction,
  applySkillAction,
  executeEnemyTurn,
  getActiveUnit,
} from '../engine/combat';
import { MAX_DUNGEON_FLOOR } from '../data/monsters';
import {
  enterFloor,
  equipRunBagItem,
  finalizePartyWipe,
  payMammonTollInCombat,
  reorderRunPartyRank,
  resolveCombatAftermath,
  resolveRoomEventChoice,
  retreatFromDungeon,
  startDungeonRun,
  usePotionDuringCombat,
  useResistPotionDuringCombat,
} from '../engine/dungeon';
import {
  getBgmEnabled,
  getSfxMuted,
  playSfx,
  setBgmEnabled,
  setBgmMood,
  setSfxMuted,
} from '../engine/sfx';
import {
  importSaveJson,
  loadStateFromLocalStorage,
  saveStateToLocalStorage,
} from '../engine/storage';
import {
  assignHeroToPartySlot,
  buyForgeShopItem,
  buyPotionInTown,
  buyResistPotionInTown,
  buyShardInTown,
  chooseHeroAscendancy,
  cleanseHeroNegativeQuirk,
  createInitialGameState,
  dismissHeroFromGuild,
  equipStashItem,
  hireCandidateFromBoard,
  movePartyMemberRank,
  recruitHero,
  reforgeVaultArtifact,
  refreshForgeShop,
  refreshRecruitBoard,
  renameHeroInTown,
  resurrectHeroInTemple,
  salvageStashItem,
  sellStashItem,
  toggleHeroEquippedSkill,
  toggleHeroInParty,
  unequipHeroItem,
  unlockAscendancyNode,
  upgradeHeroSkill,
  upgradeItemInTown,
} from '../engine/town';
import type { AscendancyId, ClassId, EquipmentSlot, GameState, HeroTraitId } from '../types/game';

export type GameAction =
  | { type: 'RECRUIT_HERO'; classId: ClassId }
  | { type: 'HIRE_CANDIDATE'; candidateId: string }
  | { type: 'REFRESH_RECRUIT_BOARD' }
  | { type: 'TOGGLE_PARTY_MEMBER'; heroId: string }
  | { type: 'MOVE_PARTY_RANK'; heroId: string; direction: 'front' | 'back' }
  | { type: 'ASSIGN_PARTY_SLOT'; heroId: string; slotIndex: number }
  | { type: 'UPGRADE_SKILL'; heroId: string; skillId: string }
  | { type: 'TOGGLE_EQUIP_SKILL'; heroId: string; skillId: string }
  | { type: 'CHOOSE_ASCENDANCY'; heroId: string; ascendancyId: AscendancyId }
  | { type: 'UNLOCK_ASCENDANCY_NODE'; heroId: string; nodeId: string }
  | { type: 'EQUIP_ITEM'; heroId: string; itemId: string }
  | { type: 'UNEQUIP_ITEM'; heroId: string; slot: EquipmentSlot }
  | { type: 'FORGE_UPGRADE'; itemId: string; ownerHeroId?: string }
  | { type: 'SALVAGE_ITEM'; itemId: string }
  | { type: 'SELL_ITEM'; itemId: string }
  | { type: 'BUY_POTION' }
  | { type: 'BUY_RESIST_POTION' }
  | { type: 'BUY_SHARD' }
  | { type: 'BUY_FORGE_ITEM'; offerId: string }
  | { type: 'REFRESH_FORGE_SHOP' }
  | { type: 'RESURRECT_HERO'; heroId: string }
  | { type: 'CLEANSE_QUIRK'; heroId: string; traitId: HeroTraitId }
  | { type: 'REFORGE_ARTIFACT'; artifactId: string }
  | { type: 'RENAME_HERO'; heroId: string; newName: string }
  | { type: 'DISMISS_HERO'; heroId: string }
  | { type: 'START_RUN'; checkpoint: number }
  | { type: 'COMBAT_USE_SKILL'; actorId: string; skillId: string; targetId?: string }
  | { type: 'COMBAT_MOVE'; actorId: string; direction: 'forward' | 'back' }
  | { type: 'COMBAT_PASS'; actorId: string }
  | { type: 'COMBAT_USE_POTION'; targetHeroUnitId: string }
  | { type: 'COMBAT_USE_RESIST_POTION' }
  | { type: 'COMBAT_PAY_MAMMON_TOLL' }
  | { type: 'COMBAT_FLEE' }
  | { type: 'COMBAT_STEP_ENEMY' }
  | { type: 'EVENT_CHOOSE'; choiceId: string }
  | { type: 'RUN_EQUIP_ITEM'; heroId: string; itemId: string }
  | { type: 'RUN_REORDER_RANK'; heroId: string; direction: 'front' | 'back' }
  | { type: 'PROCEED_NEXT_FLOOR' }
  | { type: 'RETREAT_TO_TOWN'; isSafeReturn?: boolean }
  | { type: 'FINALIZE_PARTY_WIPE' }
  | { type: 'IMPORT_SAVE'; rawJson: string }
  | { type: 'RESET_NEW_GAME' }
  | { type: 'CLEAR_NOTICE' };

function syncCombatCompletion(state: GameState): GameState {
  if (!state.activeRun?.combat) return state;
  if (state.activeRun.combat.status !== 'ongoing') {
    return resolveCombatAftermath(state);
  }
  return state;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'RECRUIT_HERO':
      return recruitHero(state, action.classId);
    case 'HIRE_CANDIDATE':
      return hireCandidateFromBoard(state, action.candidateId);
    case 'REFRESH_RECRUIT_BOARD':
      return refreshRecruitBoard(state);
    case 'TOGGLE_PARTY_MEMBER':
      return toggleHeroInParty(state, action.heroId);
    case 'MOVE_PARTY_RANK':
      return movePartyMemberRank(state, action.heroId, action.direction);
    case 'ASSIGN_PARTY_SLOT':
      return assignHeroToPartySlot(state, action.heroId, action.slotIndex);
    case 'UPGRADE_SKILL':
      return upgradeHeroSkill(state, action.heroId, action.skillId);
    case 'TOGGLE_EQUIP_SKILL':
      return toggleHeroEquippedSkill(state, action.heroId, action.skillId);
    case 'CHOOSE_ASCENDANCY':
      return chooseHeroAscendancy(state, action.heroId, action.ascendancyId);
    case 'UNLOCK_ASCENDANCY_NODE':
      return unlockAscendancyNode(state, action.heroId, action.nodeId);
    case 'EQUIP_ITEM':
      return equipStashItem(state, action.heroId, action.itemId);
    case 'UNEQUIP_ITEM':
      return unequipHeroItem(state, action.heroId, action.slot);
    case 'FORGE_UPGRADE':
      return upgradeItemInTown(state, action.itemId, action.ownerHeroId);
    case 'SALVAGE_ITEM':
      return salvageStashItem(state, action.itemId);
    case 'SELL_ITEM':
      return sellStashItem(state, action.itemId);
    case 'BUY_POTION':
      return buyPotionInTown(state);
    case 'BUY_RESIST_POTION':
      return buyResistPotionInTown(state);
    case 'BUY_SHARD':
      return buyShardInTown(state);
    case 'BUY_FORGE_ITEM':
      return buyForgeShopItem(state, action.offerId);
    case 'REFRESH_FORGE_SHOP':
      return refreshForgeShop(state);
    case 'RESURRECT_HERO':
      return resurrectHeroInTemple(state, action.heroId);
    case 'CLEANSE_QUIRK':
      return cleanseHeroNegativeQuirk(state, action.heroId, action.traitId);
    case 'REFORGE_ARTIFACT':
      return reforgeVaultArtifact(state, action.artifactId);
    case 'RENAME_HERO':
      return renameHeroInTown(state, action.heroId, action.newName);
    case 'DISMISS_HERO':
      return dismissHeroFromGuild(state, action.heroId);
    case 'START_RUN':
      return startDungeonRun(state, action.checkpoint);
    case 'COMBAT_USE_SKILL': {
      const run = state.activeRun;
      if (!run?.combat) return state;
      const nextCombat = applySkillAction(
        run.combat,
        action.actorId,
        action.skillId,
        action.targetId,
        { elementBuffActive: run.elementBuffFloorsLeft > 0 }
      );
      return syncCombatCompletion({
        ...state,
        activeRun: { ...run, combat: nextCombat },
      });
    }
    case 'COMBAT_MOVE': {
      const run = state.activeRun;
      if (!run?.combat) return state;
      const nextCombat = applyMoveAction(run.combat, action.actorId, action.direction);
      return syncCombatCompletion({
        ...state,
        activeRun: { ...run, combat: nextCombat },
      });
    }
    case 'COMBAT_PASS': {
      const run = state.activeRun;
      if (!run?.combat) return state;
      const nextCombat = applyPassAction(run.combat, action.actorId);
      return syncCombatCompletion({
        ...state,
        activeRun: { ...run, combat: nextCombat },
      });
    }
    case 'COMBAT_USE_POTION':
      return usePotionDuringCombat(state, action.targetHeroUnitId);
    case 'COMBAT_USE_RESIST_POTION':
      return useResistPotionDuringCombat(state);
    case 'COMBAT_PAY_MAMMON_TOLL':
      return payMammonTollInCombat(state);
    case 'COMBAT_FLEE': {
      const run = state.activeRun;
      if (!run?.combat) return state;
      const fledState: GameState = {
        ...state,
        activeRun: {
          ...run,
          combat: { ...run.combat, status: 'fled' },
        },
      };
      return resolveCombatAftermath(fledState);
    }
    case 'COMBAT_STEP_ENEMY': {
      const run = state.activeRun;
      if (!run?.combat || run.combat.status !== 'ongoing') return state;
      const active = getActiveUnit(run.combat);
      if (!active || active.side !== 'enemy') return state;
      const nextCombat = executeEnemyTurn(run.combat);
      return syncCombatCompletion({
        ...state,
        activeRun: { ...run, combat: nextCombat },
      });
    }
    case 'EVENT_CHOOSE':
      return resolveRoomEventChoice(state, action.choiceId);
    case 'RUN_EQUIP_ITEM':
      return equipRunBagItem(state, action.heroId, action.itemId);
    case 'RUN_REORDER_RANK':
      return reorderRunPartyRank(state, action.heroId, action.direction);
    case 'PROCEED_NEXT_FLOOR': {
      const run = state.activeRun;
      if (!run) return state;
      const nextFloor = Math.min(MAX_DUNGEON_FLOOR, run.currentFloor + 1);
      return enterFloor(state, nextFloor);
    }
    case 'RETREAT_TO_TOWN':
      return retreatFromDungeon(state, { isSafeReturn: action.isSafeReturn });
    case 'FINALIZE_PARTY_WIPE':
      return finalizePartyWipe(state);
    case 'IMPORT_SAVE': {
      const res = importSaveJson(action.rawJson);
      if (!res.ok) {
        return { ...state, townNotice: `❌ นำเข้าเซฟล้มเหลว: ${res.error}` };
      }
      return {
        ...res.state,
        townNotice: '✅ นำเข้าไฟล์เซฟสำเร็จแล้ว!',
      };
    }
    case 'RESET_NEW_GAME':
      return createInitialGameState();
    case 'CLEAR_NOTICE':
      return { ...state, townNotice: null };
  }
}

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  combatSpeed: 1 | 2;
  toggleCombatSpeed: () => void;
  isMuted: boolean;
  toggleMute: () => void;
  isBgmEnabled: boolean;
  toggleBgm: () => void;
  saveWarning: string | null;
  dismissSaveWarning: () => void;
  townResetEpoch: number;
  guideCategory: GuideCategoryId | null;
  openGuide: (category?: GuideCategoryId) => void;
  closeGuide: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function initGameState(): GameState {
  return loadStateFromLocalStorage() ?? createInitialGameState();
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, rawDispatch] = useReducer(gameReducer, undefined, initGameState);
  const [combatSpeed, setCombatSpeed] = React.useState<1 | 2>(1);
  const [isMuted, setIsMuted] = React.useState<boolean>(() => getSfxMuted());
  const [isBgmEnabled, setIsBgmEnabled] = React.useState<boolean>(() => getBgmEnabled());
  const [saveWarning, setSaveWarning] = React.useState<string | null>(null);
  const [townResetEpoch, setTownResetEpoch] = React.useState<number>(0);
  const [guideCategory, setGuideCategory] = React.useState<GuideCategoryId | null>(null);

  const dispatch: React.Dispatch<GameAction> = React.useCallback((action) => {
    if (action.type === 'RESET_NEW_GAME') {
      setTownResetEpoch((n) => n + 1);
    }
    rawDispatch(action);
  }, []);

  const toggleCombatSpeed = React.useCallback(() => {
    setCombatSpeed((s) => (s === 1 ? 2 : 1));
  }, []);

  const toggleMute = React.useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      setSfxMuted(next);
      if (next) {
        setBgmEnabled(false);
        setIsBgmEnabled(false);
      } else {
        playSfx('ui_click');
      }
      return next;
    });
  }, []);

  const toggleBgm = React.useCallback(() => {
    setIsBgmEnabled((prev) => {
      const next = !prev;
      if (next && getSfxMuted()) {
        setSfxMuted(false);
        setIsMuted(false);
      }
      setBgmEnabled(next);
      return next;
    });
  }, []);

  const dismissSaveWarning = React.useCallback(() => {
    setSaveWarning(null);
  }, []);

  const openGuide = React.useCallback((category: GuideCategoryId = 'combos') => {
    setGuideCategory(category);
  }, []);

  const closeGuide = React.useCallback(() => {
    setGuideCategory(null);
  }, []);

  useEffect(() => {
    const res = saveStateToLocalStorage(state);
    if (!res.ok && res.error) {
      setSaveWarning(res.error);
    } else {
      setSaveWarning((prev) => (prev ? null : prev));
    }
  }, [state]);

  // Sync procedural BGM mood with current scene (Town / Dungeon / Boss)
  useEffect(() => {
    const combat = state.activeRun?.combat;
    if (!state.activeRun) {
      setBgmMood('town');
    } else if (combat?.enemies.some((e) => !e.isDead && (e.sinBossId || e.isBossOrMiniBoss))) {
      setBgmMood('boss');
    } else {
      setBgmMood('dungeon');
    }
  }, [state.activeRun]);

  useEffect(() => {
    const combat = state.activeRun?.combat;
    if (!combat || combat.status !== 'ongoing') return;
    const active = getActiveUnit(combat);
    if (active && active.side === 'enemy') {
      const delay = combatSpeed === 1 ? 620 : 260;
      const timer = window.setTimeout(() => {
        dispatch({ type: 'COMBAT_STEP_ENEMY' });
      }, delay);
      return () => window.clearTimeout(timer);
    }
  }, [state.activeRun?.combat, combatSpeed]);

  return (
    <GameContext.Provider
      value={{
        state,
        dispatch,
        combatSpeed,
        toggleCombatSpeed,
        isMuted,
        toggleMute,
        isBgmEnabled,
        toggleBgm,
        saveWarning,
        dismissSaveWarning,
        townResetEpoch,
        guideCategory,
        openGuide,
        closeGuide,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
