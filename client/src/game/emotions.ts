// game/emotions.ts
// ============================================================================
// «Голос» ИИ. Таблица реплик — обычные данные, правится без пересборки
// логики. Движок решает КОГДА, характер — ЧТО сказать.
// ============================================================================

import type { AiCharacter, AiPersonality, MatchState } from "./types";

export type EmotionContext =
  | "opening"
  | "winning"
  | "losing"
  | "lethal"
  | "victory"
  | "defeat";

type QuoteTable = Record<AiPersonality, Record<EmotionContext, string[]>>;

const QUOTES: QuoteTable = {
  aggressive: {
    opening: ["Ты умрёшь быстро.", "Не будет пощады!", "Кровь! Кровь!"],
    winning: ["Я чувствую твой страх.", "Ты уже мёртв, просто ещё стоишь."],
    losing: ["Боль делает меня сильнее!", "Ты меня разозлил."],
    lethal: ["Вот и конец!", "Ты сдохнешь!"],
    victory: ["Раздавлен.", "Так заканчиваются все."],
    defeat: ["Невозможно…", "Это не конец."],
  },
  cautious: {
    opening: ["Каждый шаг просчитан.", "Не будем торопиться."],
    winning: ["Пока всё по плану.", "Не расслабляйся."],
    losing: ["Нужно перестроиться.", "Придётся отступить."],
    lethal: ["Момент пришёл."],
    victory: ["Терпение победило."],
    defeat: ["Я недооценил тебя."],
  },
  trickster: {
    opening: ["Сыграем в игру?", "Ты знаешь правила? А я — нет."],
    winning: ["Всё идёт по моему сценарию.", "Хи-хи."],
    losing: ["Ты хитрее, чем казался.", "Это было не по правилам!"],
    lethal: ["Фокус-покус!"],
    victory: ["Магия и обман — моё всё."],
    defeat: ["Как ты догадался?"],
  },
  noble: {
    opening: ["Удостой меня честного боя.", "Сразимся как воины."],
    winning: ["Судьба на моей стороне.", "Не отступай."],
    losing: ["Достойный противник.", "Ты заслужил уважение."],
    lethal: ["Прости — но это конец."],
    victory: ["Честь превыше всего."],
    defeat: ["Ты был лучше. Гордись."],
  },
  ancient: {
    opening: ["Я видел рождение мира.", "Время не властно надо мной."],
    winning: ["Всё повторяется.", "Я знал."],
    losing: ["Ты удивил древнего.", "Интересно…"],
    lethal: ["Завершим цикл."],
    victory: ["Как и всегда."],
    defeat: ["Мир изменился.", "Наконец-то…"],
  },
  feral: {
    opening: ["Р-р-р!", "Голод!", "Кровь!"],
    winning: ["Рвать! Кусать!", "Мясо!"],
    losing: ["Рана… боль!", "Р-р-р!"],
    lethal: ["Сожрать!"],
    victory: ["Голод утолён."],
    defeat: ["Скулить…"],
  },
  mercantile: {
    opening: ["Всё имеет цену.", "Плати или уходи."],
    winning: ["Ставки растут.", "Хорошая сделка."],
    losing: ["Убытки… невыгодно.", "Надо исправить."],
    lethal: ["Всё продано."],
    victory: ["Прибыль."],
    defeat: ["Банкрот."],
  },
  silent: {
    opening: ["…", "Тишина говорит громче слов."],
    winning: ["…"],
    losing: ["…"],
    lethal: ["…"],
    victory: ["…"],
    defeat: ["…"],
  },
};

function pick(list: readonly string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}

export function openingQuote(character: AiCharacter): string {
  return pick(QUOTES[character.personality].opening);
}

/** Контекст эмоции по снимку матча. Вызывается ПОСЛЕ хода ИИ. */
export function emotionContext(state: MatchState): EmotionContext {
  if (state.finished === "enemy") return "victory";
  if (state.finished === "player") return "defeat";

  const myAttack = state.enemyBoard.reduce((s, u) => s + u.card.attack, 0);
  if (myAttack >= state.playerHealth) return "lethal";

  const diff = state.enemyHealth - state.playerHealth;
  if (diff > 4) return "winning";
  if (diff < -4) return "losing";
  return "winning";
}

export function pickEmotion(
  character: AiCharacter,
  context: EmotionContext,
): string {
  return pick(QUOTES[character.personality][context]);
}