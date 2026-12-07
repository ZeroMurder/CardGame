// game/engine.ts
// ============================================================================
// Чистые переходы MatchState → MatchState. Никаких классов, никакого this.
// Все числа — в RULES. Пассивки применяются через точки входа из passives.ts.
// ============================================================================

import type {
  BoardUnit,
  CardData,
  LevelDefinition,
  MatchState,
  PassiveAbility,
} from "./types";
import { CARDS } from "./cards";
import { AI_CONFIG, runEnemyTurn } from "./ai";
import { openingQuote } from "./emotions";
import {
  applyStartingPassives,
  creatureDiscount,
  maxPlayerHealth,
  spellHealBonus,
  summonAttackBonus,
  summonsReadyToAttack,
  tickTurnPassives,
  withSummonBonus,
} from "./passives";

export const RULES = {
  startingHealth: 20,
  startingEnergy: 1,
  startingHand: 4,
  maxEnergy: 10,
  maxBoard: 5,
  logLimit: 8,
} as const;

// ─── Хелперы ────────────────────────────────────────────────────────────────

function shuffle<T>(items: ReadonlyArray<T>): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function patchState(base: MatchState, patch: Partial<MatchState>): MatchState {
  return Object.assign({}, base, patch);
}

function logLine(state: MatchState, message: string): MatchState {
  return patchState(state, {
    log: [message, ...state.log].slice(0, RULES.logLimit),
  });
}

function makeUnit(card: CardData, canAttack = false): BoardUnit {
  return {
    instanceId: `${card.id}-${Math.random().toString(36).slice(2, 8)}`,
    card,
    currentHealth: card.health,
    canAttack,
  };
}

function checkWinner(state: MatchState): MatchState {
  if (state.playerHealth <= 0) {
    return patchState(state, { playerHealth: 0, finished: "enemy" });
  }
  if (state.enemyHealth <= 0) {
    return patchState(state, { enemyHealth: 0, finished: "player" });
  }
  return state;
}

// ─── Фабрика матча ──────────────────────────────────────────────────────────

export interface MatchConfig {
  level?: LevelDefinition;
  passives?: PassiveAbility[];
}

export function createMatch(config: MatchConfig = {}): MatchState {
  const { level, passives = [] } = config;

  const playerPool = shuffle([...CARDS, ...CARDS]);

  // Колода ИИ: тематический пул уровня ×2 для глубины, либо полный CARDS.
  const enemyCards: CardData[] = level
    ? level.enemyDeck
        .map((id) => CARDS.find((c) => c.id === id))
        .filter((c): c is CardData => Boolean(c))
    : CARDS;

  const enemyPool = shuffle([...enemyCards, ...enemyCards]);

  const hand = playerPool.slice(0, RULES.startingHand);
  const deck = playerPool.slice(RULES.startingHand);

  const enemyHand = enemyPool.slice(0, AI_CONFIG.handSize);
  const enemyDeck = enemyPool.slice(AI_CONFIG.handSize);

  const base: MatchState = {
    playerHealth: RULES.startingHealth,
    enemyHealth: level?.enemyHealth ?? RULES.startingHealth,
    playerEnergy: RULES.startingEnergy,
    maxEnergy: RULES.startingEnergy,
    enemyEnergy: RULES.startingEnergy,
    hand,
    deck,
    enemyHand,
    enemyDeck,
    playerBoard: [],
    enemyBoard: [],
    log: level
      ? [`Уровень ${level.number} · ${level.name}`]
      : ["Матч начался."],
    turn: 1,
    finished: null,
    enemyCharacter: level?.ai ?? null,
    levelId: level?.id ?? null,
    playerPassives: passives,
    lastEmotion: level ? openingQuote(level.ai) : null,
    passiveTicker: {},
    firstCreaturePlayed: false,
  };

  return applyStartingPassives(base);
}

// ─── Ход игрока: розыгрыш карты ────────────────────────────────────────────

export function playPlayerCard(
  state: MatchState,
  cardId: string,
): MatchState {
  if (state.finished) return state;

  const idx = state.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return state;

  const card = state.hand[idx];
  const isCreature = card.kind === "creature";
  const discount = isCreature ? creatureDiscount(state) : 0;
  const effectiveCost = Math.max(0, card.cost - discount);

  if (effectiveCost > state.playerEnergy) {
    return logLine(state, "Недостаточно энергии.");
  }
  if (isCreature && state.playerBoard.length >= RULES.maxBoard) {
    return logLine(state, "На вашей стороне поля нет свободного места.");
  }

  let next: MatchState = {
    ...state,
    hand: state.hand.filter((_, i) => i !== idx),
    playerEnergy: state.playerEnergy - effectiveCost,
    firstCreaturePlayed: state.firstCreaturePlayed || isCreature,
  };
  next = logLine(
    next,
    `Вы разыграли: ${card.name}${discount ? " (−1 энергии)" : ""}`,
  );

  if (card.kind === "spell") {
    const bonus = spellHealBonus(next);
    if (card.id === "healing") {
      const cap = maxPlayerHealth(next);
      next = {
        ...next,
        playerHealth: Math.min(cap, next.playerHealth + card.health + bonus),
      };
    } else {
      next = { ...next, enemyHealth: next.enemyHealth - card.attack };
    }
  } else {
    const attackBonus = summonAttackBonus(next);
    const canAttack = summonsReadyToAttack(next);
    const raw = makeUnit(card, canAttack);
    next = {
      ...next,
      playerBoard: [...next.playerBoard, withSummonBonus(raw, attackBonus)],
    };
  }

  return checkWinner(next);
}

// ─── Конец хода игрока ─────────────────────────────────────────────────────

export function endPlayerTurn(state: MatchState): MatchState {
  if (state.finished) return state;

  // 1. Атака игрока в лицо.
  const playerAttack = state.playerBoard.reduce(
    (s, u) => s + u.card.attack,
    0,
  );
  let next = checkWinner({
    ...state,
    enemyHealth: state.enemyHealth - playerAttack,
  });
  if (next.finished) return next;

  // 2. Подготовка ИИ: добор до руки и энергия.
  const enemyPool = [...next.enemyDeck];
  const enemyHand = [...next.enemyHand];
  while (enemyHand.length < AI_CONFIG.handSize && enemyPool.length > 0) {
    const drawn = enemyPool.shift();
    if (!drawn) break;
    enemyHand.push(drawn);
  }
  const enemyEnergy = Math.min(RULES.maxEnergy, next.turn + 1);

  // 3. Ход ИИ.
  const aiResult = runEnemyTurn({
    ...next,
    enemyHand,
    enemyDeck: enemyPool,
    enemyEnergy,
  });

  // 4. Добор и энергия игрока к следующему ходу.
  const nextTurn = next.turn + 1;
  const maxEnergy = Math.min(RULES.maxEnergy, next.maxEnergy + 1);
  const deck = [...aiResult.match.deck];
  const hand = [...aiResult.match.hand];
  if (deck.length > 0 && hand.length < AI_CONFIG.handSize) {
    const drawn = deck.shift();
    if (drawn) hand.push(drawn);
  }

  const merged: MatchState = {
    ...aiResult.match,
    turn: nextTurn,
    maxEnergy,
    playerEnergy: maxEnergy,
    hand,
    deck,
  };

  return logLine(
    tickTurnPassives(merged),
    "Ваши существа атаковали. Владыка Теней сделал ход.",
  );
}