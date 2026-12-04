// game/ai.ts
// ============================================================================
// «Владыка Теней» — чистый редьюсер runEnemyTurn(state) → { match, chat,
// emotion }. Не знает про React, не мутирует вход, пишет строки чата в
// модульный кольцевой буфер.
// ============================================================================

import type { AiCharacter, BoardUnit, CardData, MatchState } from "./types";
import { emotionContext, pickEmotion } from "./emotions";

export const AI_CONFIG = {
  handSize: 5,
  chatLimit: 60,
  maxPlaysPerTurn: 5,
  playThreshold: 1.2,
} as const;

export const AI_CHAT = true;

// ─── Профили сложности ─────────────────────────────────────────────────────

interface AiProfile {
  readonly noise: number;
  readonly checksLethal: boolean;
  readonly aggression: number;
}

const DIFFICULTY_PROFILES = {
  easy:   { noise: 0.35, checksLethal: false, aggression: 0.9 },
  medium: { noise: 0.18, checksLethal: true,  aggression: 1.1 },
  hard:   { noise: 0.05, checksLethal: true,  aggression: 1.3 },
} as const satisfies Record<string, AiProfile>;

export type DifficultyId = keyof typeof DIFFICULTY_PROFILES;

let currentDifficulty: DifficultyId = "medium";

export function setAiDifficulty(level: DifficultyId): void {
  currentDifficulty = level;
}

export function getAiDifficulty(): DifficultyId {
  return currentDifficulty;
}

// ─── Кольцевой буфер чата ──────────────────────────────────────────────────

export type ChatKind = "think" | "value" | "choice" | "mistake";

export interface AiChatLine {
  turn: number;
  kind: ChatKind;
  text: string;
}

const chatBuffer: AiChatLine[] = [];

export function drainAiChat(): AiChatLine[] {
  const drained = chatBuffer.slice();
  chatBuffer.length = 0;
  return drained;
}

function pushChat(line: AiChatLine): void {
  chatBuffer.push(line);
  if (chatBuffer.length > AI_CONFIG.chatLimit) {
    chatBuffer.splice(0, chatBuffer.length - AI_CONFIG.chatLimit);
  }
}

// ─── Математика ────────────────────────────────────────────────────────────

const WEIGHTS = { attack: 2.0, health: 1.0, cost: 1.8 } as const;

function perceive(value: number, noise: number): number {
  const err = (Math.random() + Math.random() - 1) * noise;
  return value * (1 + err);
}

function rawScore(card: CardData): number {
  return (
    card.attack * WEIGHTS.attack +
    card.health * WEIGHTS.health -
    card.cost * WEIGHTS.cost
  );
}

function boardPower(units: ReadonlyArray<BoardUnit>): number {
  return units.reduce(
    (sum, unit) => sum + unit.card.attack + unit.currentHealth,
    0,
  );
}

interface PlayContext {
  readonly foePower: number;
  readonly myPower: number;
  readonly lethalSeen: boolean;
}

interface ScoredCard {
  card: CardData;
  clean: number;
  noisy: number;
  breakdown: string;
}

function scoreCard(card: CardData, ctx: PlayContext, noise: number): ScoredCard {
  const base = rawScore(card);
  let bonus = 0;
  const parts: string[] = [
    `атака ${card.attack}×${WEIGHTS.attack}=${(card.attack * WEIGHTS.attack).toFixed(1)}`,
    `здоровье ${card.health}×${WEIGHTS.health}=${(card.health * WEIGHTS.health).toFixed(1)}`,
    `цена −${card.cost}×${WEIGHTS.cost}=${(-card.cost * WEIGHTS.cost).toFixed(1)}`,
  ];

  if (ctx.foePower > ctx.myPower) {
    const b = (card.attack + card.health) * 0.25;
    bonus += b;
    parts.push(`контроль +${b.toFixed(1)}`);
  }
  if (ctx.lethalSeen && card.attack > 0) {
    const b = card.attack * 1.5;
    bonus += b;
    parts.push(`летал +${b.toFixed(1)}`);
  }

  const clean = base + bonus;
  return {
    card,
    clean,
    noisy: perceive(clean, noise),
    breakdown: parts.join(", "),
  };
}

// ─── Публичный API ─────────────────────────────────────────────────────────

export interface EnemyTurnResult {
  match: MatchState;
  chat: AiChatLine[];
  emotion: string | null;
}

export function runEnemyTurn(input: MatchState): EnemyTurnResult {
  const profile = DIFFICULTY_PROFILES[currentDifficulty];
  const character: AiCharacter | null = input.enemyCharacter;
  const turnChat: AiChatLine[] = [];

  const say = (kind: ChatKind, text: string): void => {
    const line: AiChatLine = { turn: input.turn, kind, text };
    turnChat.push(line);
    pushChat(line);
  };

  // Клонируем всё, что будем мутировать.
  let state: MatchState = {
    ...input,
    enemyBoard: input.enemyBoard.map((u) => ({ ...u })),
    playerBoard: input.playerBoard.map((u) => ({ ...u })),
    enemyHand: [...input.enemyHand],
  };

  const foePower = boardPower(state.playerBoard);
  const myPower = boardPower(state.enemyBoard);
  const myAttack = state.enemyBoard.reduce(
    (sum, unit) => sum + unit.card.attack,
    0,
  );
  const lethalSeen = profile.checksLethal
    ? perceive(myAttack, profile.noise) >= state.playerHealth
    : false;

  say(
    "value",
    `Сила стола ${myPower} vs ${foePower}. Атака: ${myAttack}, HP игрока: ${state.playerHealth}. ` +
      (lethalSeen ? "Вижу добивающий." : "Летала нет — играю по ценности."),
  );

  // ─── Фаза 1: розыгрыш карт ───────────────────────────────────────────
  for (let step = 0; step < AI_CONFIG.maxPlaysPerTurn; step++) {
    const options = state.enemyHand
      .filter((card) => card.cost <= state.enemyEnergy)
      .map((card) =>
        scoreCard(card, { foePower, myPower, lethalSeen }, profile.noise),
      )
      .sort((a, b) => b.noisy - a.noisy);

    if (options.length === 0) {
      say("think", "Оплачиваемых карт нет — закрываю розыгрыш.");
      break;
    }

    say(
      "value",
      `Оценки руки: ${options
        .map((o) => `«${o.card.name}» ${o.noisy.toFixed(1)}`)
        .join(", ")}.`,
    );

    const best = options[0];
    const threshold = AI_CONFIG.playThreshold * profile.aggression;

    if (best.noisy < threshold) {
      say(
        "think",
        `Лучшая «${best.card.name}» = ${best.noisy.toFixed(1)}, ` +
          `порог ${threshold.toFixed(2)}. Коплю энергию.`,
      );
      break;
    }

    const cleanBest = options.reduce((a, b) => (b.clean > a.clean ? b : a));
    if (best.card.id !== cleanBest.card.id) {
      say(
        "mistake",
        `Соблазнился «${best.card.name}» (${best.noisy.toFixed(1)}), ` +
          `хотя «${cleanBest.card.name}» чище (${cleanBest.clean.toFixed(1)}).`,
      );
    } else {
      say(
        "choice",
        `Играю «${best.card.name}» за ${best.card.cost}. ${best.breakdown}.`,
      );
    }

    state = {
      ...state,
      enemyEnergy: state.enemyEnergy - best.card.cost,
      enemyHand: state.enemyHand.filter((c) => c.id !== best.card.id),
      enemyBoard: [
        ...state.enemyBoard,
        {
          instanceId: `ai-${input.turn}-${step}`,
          card: best.card,
          currentHealth: best.card.health,
          canAttack: false,
        },
      ],
    };
  }

  // ─── Фаза 2: атаки ───────────────────────────────────────────────────
  let remainingAttack = 0;

  for (const unit of state.enemyBoard) {
    if (unit.currentHealth <= 0 || unit.card.attack <= 0) continue;

    remainingAttack += unit.card.attack;
    const candidates = state.playerBoard.filter((t) => t.currentHealth > 0);
    let target: BoardUnit | null = null;

    if (lethalSeen && remainingAttack >= state.playerHealth) {
      say(
        "choice",
        `«${unit.card.name}» в лицо: суммарной атаки (${remainingAttack}) ` +
          `хватает на добив (${state.playerHealth}).`,
      );
    } else {
      const seenHealth = (t: BoardUnit): number =>
        Math.round(perceive(t.currentHealth, profile.noise));

      const killable = candidates
        .filter((t) => seenHealth(t) <= unit.card.attack)
        .sort(
          (a, b) =>
            b.card.attack +
            b.currentHealth -
            (a.card.attack + a.currentHealth),
        );

      const best = killable[0];
      if (best) {
        const survives =
          perceive(unit.currentHealth, profile.noise) > best.card.attack;
        const theirValue = best.card.attack + best.currentHealth;
        const myValue = unit.card.attack + unit.currentHealth;

        if (survives || theirValue >= myValue) {
          target = best;
          say(
            "choice",
            `«${unit.card.name}» меняется с «${best.card.name}».`,
          );
        } else {
          say("think", `Размен с «${best.card.name}» невыгоден — иду в лицо.`);
        }
      } else {
        say(
          "choice",
          `У «${unit.card.name}» нет целей — ${unit.card.attack} в лицо.`,
        );
      }
    }

    if (target) {
      target.currentHealth -= unit.card.attack;
      unit.currentHealth -= target.card.attack;
    } else {
      state = {
        ...state,
        playerHealth: state.playerHealth - unit.card.attack,
      };
      if (state.playerHealth <= 0) break;
    }
  }

  // ─── Фаза 3: уборка + вердикт ────────────────────────────────────────
  state = {
    ...state,
    enemyBoard: state.enemyBoard.filter((u) => u.currentHealth > 0),
    playerBoard: state.playerBoard.filter((u) => u.currentHealth > 0),
  };

  if (state.playerHealth <= 0) {
    state = { ...state, playerHealth: 0, finished: "enemy" };
  } else if (state.enemyHealth <= 0) {
    state = { ...state, enemyHealth: 0, finished: "player" };
  }

  const emotion = character
    ? pickEmotion(character, emotionContext(state))
    : null;

  if (emotion) {
    state = { ...state, lastEmotion: emotion };
  }

  return { match: state, chat: turnChat, emotion };
}