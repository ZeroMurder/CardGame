// game/passives.ts
// ============================================================================
// Пассивки — типизированные эффекты с явными точками применения. Закрытый
// union PassiveEffectId даёт компилятору шанс проверить все места, где
// эффект применяется.
// ============================================================================

import type { BoardUnit, MatchState, PassiveAbility } from "./types";

export const PASSIVES: PassiveAbility[] = [
  { id: "iron_will",     name: "Железная воля",     icon: "🛡️", effect: "iron_will",     description: "+3 к стартовому здоровью героя." },
  { id: "ember_heart",   name: "Угольное сердце",   icon: "🔥", effect: "ember_heart",   description: "+1 к максимальной энергии в начале боя." },
  { id: "swift_draw",    name: "Быстрый добор",     icon: "📜", effect: "swift_draw",    description: "+1 карта в начальной руке." },
  { id: "drained_foe",   name: "Ослабленный враг",  icon: "💀", effect: "drained_foe",   description: "Враг начинает с 0 энергии." },
  { id: "surge",         name: "Прилив",            icon: "⚡", effect: "surge",         description: "Призванные существа могут атаковать сразу." },
  { id: "warband",       name: "Боевой отряд",      icon: "⚔️", effect: "warband",       description: "+1 к атаке всех ваших существ." },
  { id: "frugal_mind",   name: "Бережливый ум",     icon: "🪙", effect: "frugal_mind",   description: "Первое существо стоит на 1 меньше." },
  { id: "mending_light", name: "Целебный свет",     icon: "✨", effect: "mending_light", description: "+1 HP за каждое сыгранное заклинание." },
  { id: "void_tithe",    name: "Десятина Пустоты",  icon: "💠", effect: "void_tithe",    description: "Каждые 3 хода +1 энергия." },
  { id: "toll_of_war",   name: "Пошлина войны",     icon: "🏆", effect: "toll_of_war",   description: "+1 монета за каждую победу." },
];

const BY_ID = new Map(PASSIVES.map((p) => [p.id, p]));

export function getPassive(id: string): PassiveAbility | undefined {
  return BY_ID.get(id);
}

export function hasEffect(
  state: MatchState,
  effect: PassiveAbility["effect"],
): boolean {
  return state.playerPassives.some((p) => p.effect === effect);
}

// ─── Точки применения ──────────────────────────────────────────────────────

export function applyStartingPassives(base: MatchState): MatchState {
  let next = base;

  if (hasEffect(next, "iron_will")) {
    next = { ...next, playerHealth: next.playerHealth + 3 };
  }
  if (hasEffect(next, "ember_heart")) {
    next = {
      ...next,
      maxEnergy: next.maxEnergy + 1,
      playerEnergy: next.playerEnergy + 1,
    };
  }
  if (hasEffect(next, "swift_draw")) {
    const extra = next.deck[0];
    if (extra) {
      next = { ...next, hand: [...next.hand, extra], deck: next.deck.slice(1) };
    }
  }
  if (hasEffect(next, "drained_foe")) {
    next = { ...next, enemyEnergy: Math.max(0, next.enemyEnergy - 1) };
  }
  return next;
}

export function creatureDiscount(state: MatchState): number {
  if (!hasEffect(state, "frugal_mind")) return 0;
  if (state.firstCreaturePlayed) return 0;
  return 1;
}

export function summonAttackBonus(state: MatchState): number {
  return hasEffect(state, "warband") ? 1 : 0;
}

export function summonsReadyToAttack(state: MatchState): boolean {
  return hasEffect(state, "surge");
}

export function spellHealBonus(state: MatchState): number {
  return hasEffect(state, "mending_light") ? 1 : 0;
}

export function tickTurnPassives(state: MatchState): MatchState {
  if (!hasEffect(state, "void_tithe")) return state;
  const count = (state.passiveTicker.void_tithe ?? 0) + 1;
  const gained = count % 3 === 0 ? 1 : 0;
  return {
    ...state,
    playerEnergy: Math.min(state.maxEnergy, state.playerEnergy + gained),
    passiveTicker: { ...state.passiveTicker, void_tithe: count },
  };
}

/** +1 монета за победу, если у героя есть toll_of_war. */
export function winCoinBonus(passiveIds: string[]): number {
  return passiveIds.some((id) => getPassive(id)?.effect === "toll_of_war")
    ? 1
    : 0;
}

export function withSummonBonus(
  unit: BoardUnit,
  attackBonus: number,
): BoardUnit {
  if (attackBonus <= 0) return unit;
  return {
    ...unit,
    card: { ...unit.card, attack: unit.card.attack + attackBonus },
  };
}

/** Максимальный HP героя с учётом iron_will — чтобы хил не переполнял. */
export function maxPlayerHealth(state: MatchState): number {
  return 20 + (hasEffect(state, "iron_will") ? 3 : 0);
}