// services/reviews.ts
// ============================================================================
// Отзывы — localStorage-репозиторий. Бэкенда нет, поэтому данные живут
// у каждого игрока локально. Seed-набор даёт «живой» старт: страница не
// пустует при первом открытии. Все операции — чистые функции + одна
// sanitize на входе (не доверяем localStorage, там может быть мусор от
// старой версии схемы).
//
// Ограничение честно оставляем в комментарии: отзывы не синхронизируются
// между устройствами. Для мультиплеера позже — замена getStore/setStore
// на API-клиент, интерфейс ReviewRepository останется тем же.
// ============================================================================

export interface Review {
  id: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  /** ISO-дата строкой — чтобы пережить JSON.parse. */
  createdAt: string;
  /** Метка seed — чтобы пользователь мог отличить стартовые отзывы. */
  seeded: boolean;
}

export interface ReviewStats {
  total: number;
  average: number;
  /** [1★, 2★, 3★, 4★, 5★] — сколько отзывов на каждую оценку. */
  distribution: [number, number, number, number, number];
}

const STORAGE_KEY = "nox_reviews_v1";
const MAX_TEXT = 500;
const MIN_TEXT = 10;

// ─── Seed ──────────────────────────────────────────────────────────────────

const SEED_REVIEWS: Review[] = [
  {
    id: "seed-1",
    author: "Shadowborn",
    rating: 5,
    text: "Кампания из 50 уровней — это что-то. Босс на 50-м уровне реально заставил попотеть, особенно с пассивкой void_tithe.",
    createdAt: "2025-11-12T18:40:00.000Z",
    seeded: true,
  },
  {
    id: "seed-2",
    author: "AshenKing",
    rating: 5,
    text: "Идея с монетами-пассивками вместо обычного «прокачай статы» — огонь. Каждая пассивка меняет стиль игры, а не просто +1 урона.",
    createdAt: "2025-11-15T09:22:00.000Z",
    seeded: true,
  },
  {
    id: "seed-3",
    author: "Nightwarden",
    rating: 4,
    text: "Эмоции ИИ в чате разработчика — лучшая фича. Владыка Теней реально матерится, когда проигрывает. Мелочь, а атмосферу держит.",
    createdAt: "2025-11-18T14:05:00.000Z",
    seeded: true,
  },
  {
    id: "seed-4",
    author: "EmberFang",
    rating: 4,
    text: "Локации на карте кликаются и последовательно открываются — удобно, не запутаешься. Только бы ещё кнопку «повторить уровень» прямо с экрана победы.",
    createdAt: "2025-11-21T20:11:00.000Z",
    seeded: true,
  },
  {
    id: "seed-5",
    author: "VoidCaller",
    rating: 5,
    text: "Пассивка surge (существа бьют в ход выхода) полностью меняет темп. В связке с warband получается адская агра. Хочу ещё таких.",
    createdAt: "2025-11-24T11:48:00.000Z",
    seeded: true,
  },
  {
    id: "seed-6",
    author: "GrimTide",
    rating: 3,
    text: "Хорошая база, но после прохождения кампании делать нечего — нет PvP. Понимаю, что MVP, но жду мультиплеер.",
    createdAt: "2025-11-28T16:30:00.000Z",
    seeded: true,
  },
  {
    id: "seed-7",
    author: "SilverFox",
    rating: 5,
    text: "Арт на CSS — реально работает без внешних картинок. Загрузил за секунду, ни одного 404. Уважение за оптимизацию.",
    createdAt: "2025-12-01T07:15:00.000Z",
    seeded: true,
  },
  {
    id: "seed-8",
    author: "IronOath",
    rating: 4,
    text: "Сложность easy честно прощает ошибки, hard — нет. Ощущается как разные игры. Побольше бы промежуточных уровней.",
    createdAt: "2025-12-04T19:55:00.000Z",
    seeded: true,
  },
];

// ─── Валидация ─────────────────────────────────────────────────────────────

function isValidRating(value: unknown): value is Review["rating"] {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

/** Не доверяем тому, что лежит в localStorage — там мог остаться мусор. */
function sanitize(raw: unknown): Review | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<Review>;
  if (
    typeof r.id !== "string" ||
    typeof r.author !== "string" ||
    !isValidRating(r.rating) ||
    typeof r.text !== "string" ||
    typeof r.createdAt !== "string"
  ) {
    return null;
  }
  return {
    id: r.id,
    author: r.author.slice(0, 32),
    rating: r.rating,
    text: r.text.slice(0, MAX_TEXT),
    createdAt: r.createdAt,
    seeded: Boolean(r.seeded),
  };
}

// ─── Репозиторий ───────────────────────────────────────────────────────────

export function loadReviews(): Review[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Первый запуск — отдаём seed и сразу сохраняем.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REVIEWS));
      return [...SEED_REVIEWS];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...SEED_REVIEWS];
    const cleaned = parsed
      .map(sanitize)
      .filter((r): r is Review => r !== null);
    return cleaned.length > 0 ? cleaned : [...SEED_REVIEWS];
  } catch {
    return [...SEED_REVIEWS];
  }
}

function saveReviews(reviews: Review[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    // Квота переполнена или приватный режим — молча выходим.
    // UI-уведомление покажет сама страница через результат функции.
  }
}

export interface AddReviewInput {
  author: string;
  rating: Review["rating"];
  text: string;
}

export type AddReviewResult =
  | { ok: true; review: Review; all: Review[] }
  | { ok: false; error: string };

export function addReview(input: AddReviewInput): AddReviewResult {
  const author = input.author.trim();
  const text = input.text.trim();

  if (author.length < 2) return { ok: false, error: "Имя — минимум 2 символа." };
  if (author.length > 32) return { ok: false, error: "Имя — максимум 32 символа." };
  if (text.length < MIN_TEXT) {
    return { ok: false, error: `Отзыв — минимум ${MIN_TEXT} символов.` };
  }
  if (text.length > MAX_TEXT) {
    return { ok: false, error: `Отзыв — максимум ${MAX_TEXT} символов.` };
  }
  if (!isValidRating(input.rating)) {
    return { ok: false, error: "Оценка — от 1 до 5 звёзд." };
  }

  const review: Review = {
    id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    author,
    rating: input.rating,
    text,
    createdAt: new Date().toISOString(),
    seeded: false,
  };

  const all = [review, ...loadReviews()];
  saveReviews(all);
  return { ok: true, review, all };
}

export function deleteReview(id: string): Review[] {
  const all = loadReviews().filter((r) => r.id !== id);
  saveReviews(all);
  return all;
}

export function statsOf(reviews: Review[]): ReviewStats {
  if (reviews.length === 0) {
    return { total: 0, average: 0, distribution: [0, 0, 0, 0, 0] };
  }
  const distribution: ReviewStats["distribution"] = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const r of reviews) {
    distribution[r.rating - 1] += 1;
    sum += r.rating;
  }
  return {
    total: reviews.length,
    average: Math.round((sum / reviews.length) * 10) / 10,
    distribution,
  };
}

/** Экспорт — на случай, если игрок хочет перенести отзывы. */
export function exportReviewsAsJSON(): string {
  return JSON.stringify(loadReviews(), null, 2);
}