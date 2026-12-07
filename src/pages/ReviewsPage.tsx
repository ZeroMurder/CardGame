// pages/ReviewsPage.tsx
// ============================================================================
// Экран отзывов. Один компонент, три блока: сводка (средний рейтинг +
// распределение), форма добавления, лента отзывов с фильтром. Состояние
// держим локально — репозиторий синхронный (localStorage), поэтому
// перечитываем список на каждое действие, не плодим кэш.
//
// Классы переиспользуем существующие: content-page, page-heading, count-pill,
// feature-tile, ranking-list, ranking-row, notice, gold-button, outline-button.
// ============================================================================

import { useMemo, useState } from "react";
import { Star, Trash2, Download } from "lucide-react";
import {
  addReview,
  deleteReview,
  exportReviewsAsJSON,
  loadReviews,
  statsOf,
  type Review,
} from "../services/reviews";
import type { UserProfile } from "../services/api";

type FilterId = "all" | "5" | "4" | "3" | "low";

interface Props {
  user: UserProfile;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StarRow({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill={n <= value ? "currentColor" : "none"}
          strokeWidth={1.4}
        />
      ))}
    </span>
  );
}

export default function ReviewsPage({ user }: Props) {
  const [reviews, setReviews] = useState<Review[]>(() => loadReviews());
  const [filter, setFilter] = useState<FilterId>("all");

  const [author, setAuthor] = useState(user.name);
  const [rating, setRating] = useState<Review["rating"]>(5);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const stats = useMemo(() => statsOf(reviews), [reviews]);

  const filtered = useMemo(() => {
    if (filter === "all") return reviews;
    if (filter === "low") return reviews.filter((r) => r.rating <= 3);
    const target = Number(filter);
    return reviews.filter((r) => r.rating === target);
  }, [reviews, filter]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const result = addReview({ author, rating, text });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setReviews(result.all);
    setText("");
    setRating(5);
    setSuccess("Спасибо! Отзыв добавлен.");
  }

  function removeReview(id: string) {
    if (!window.confirm("Удалить этот отзыв?")) return;
    setReviews(deleteReview(id));
  }

  function downloadJSON() {
    const blob = new Blob([exportReviewsAsJSON()], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nox-reviews.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="content-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">ГОЛОС АРЕНЫ</div>
          <h1>Отзывы игроков</h1>
          <p>
            Что говорят те, кто прошёл кампанию. Оставь и свой след — отзывы
            хранятся у тебя в браузере.
          </p>
        </div>
        <span className="count-pill">
          {stats.total} отзывов · {stats.average.toFixed(1)} ★
        </span>
      </div>

      {/* ── Сводка ─────────────────────────────────────────────────── */}
      <section className="feature-tile" style={{ cursor: "default" }}>
        <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 40, fontWeight: 700 }}>
              {stats.average.toFixed(1)}
            </div>
            <StarRow value={Math.round(stats.average)} size={18} />
            <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>
              на основе {stats.total} отзывов
            </div>
          </div>
          <div style={{ flex: 1 }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.distribution[star - 1];
              const pct = stats.total
                ? Math.round((count / stats.total) * 100)
                : 0;
              return (
                <div
                  key={star}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 4,
                    fontSize: 13,
                  }}
                >
                  <span style={{ width: 28 }}>{star}★</span>
                  <div
                    style={{
                      flex: 1,
                      height: 6,
                      background: "rgba(255,255,255,0.08)",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: "currentColor",
                        opacity: 0.7,
                      }}
                    />
                  </div>
                  <span style={{ width: 32, textAlign: "right", opacity: 0.7 }}>
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Форма ──────────────────────────────────────────────────── */}
      <section style={{ marginTop: 24 }}>
        <h2 className="section-title">Оставить отзыв</h2>

        {error && <p className="notice">{error}</p>}
        {success && <p className="notice">{success}</p>}

        <form
          onSubmit={submit}
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <label>
            Ваше имя
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              minLength={2}
              maxLength={32}
              required
            />
          </label>

          <label>
            Оценка
            <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n as Review["rating"])}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    color: "inherit",
                  }}
                  aria-label={`${n} звёзд`}
                >
                  <Star
                    size={24}
                    fill={n <= rating ? "currentColor" : "none"}
                    strokeWidth={1.4}
                  />
                </button>
              ))}
            </div>
          </label>

          <label>
            Отзыв
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              minLength={10}
              maxLength={500}
              required
              rows={4}
              placeholder="Что понравилось? Что бы улучшил? (10–500 символов)"
              style={{ resize: "vertical", fontFamily: "inherit" }}
            />
            <small style={{ opacity: 0.6 }}>{text.length} / 500</small>
          </label>

          <button className="gold-button wide" type="submit">
            Отправить отзыв
          </button>
        </form>
      </section>

      {/* ── Фильтры ────────────────────────────────────────────────── */}
      <section style={{ marginTop: 24 }}>
        <div
          style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}
        >
          {(
            [
              ["all", "Все"],
              ["5", "5★"],
              ["4", "4★"],
              ["3", "3★"],
              ["low", "Критика (≤3★)"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={filter === id ? "gold-button" : "outline-button"}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
          <button className="outline-button" onClick={downloadJSON}>
            <Download size={14} /> Экспорт
          </button>
        </div>

        {/* ── Лента ─────────────────────────────────────────────── */}
        <div className="ranking-list">
          {filtered.length === 0 && (
            <p className="notice">Под этот фильтр отзывов пока нет.</p>
          )}
          {filtered.map((review) => (
            <div key={review.id} className="ranking-row">
              <span className="rank-place">
                {review.seeded ? "★" : "●"}
              </span>
              <div className="rank-player">
                <b>
                  {review.author}
                  {review.seeded && (
                    <span
                      style={{ marginLeft: 8, fontSize: 11, opacity: 0.6 }}
                    >
                      · стартовый
                    </span>
                  )}
                </b>
                <small>{formatDate(review.createdAt)}</small>
                <p style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>
                  {review.text}
                </p>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                  gap: 6,
                }}
              >
                <StarRow value={review.rating} size={14} />
                {!review.seeded && (
                  <button
                    className="outline-button"
                    onClick={() => removeReview(review.id)}
                    aria-label="Удалить отзыв"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="ranking-note" style={{ marginTop: 16 }}>
        <Star size={20} />
        <p>
          Отзывы хранятся локально в вашем браузере (localStorage). Это
          честный MVP без серверной части — но структура готова к подключению
          бэкенда: замените loadReviews/addReview на HTTP-запросы.
        </p>
      </section>
    </main>
  );
}