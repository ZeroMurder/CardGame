// pages/CampaignPage.tsx
// ============================================================================
// Экран кампании: карта локаций → уровни локации. Переиспользуем классы
// feature-tile / ranking-list / ranking-row / count-pill. Никаких новых
// border'ов — только opacity для заблокированных элементов.
// ============================================================================

import { useState } from "react";
import { ChevronLeft, Lock, Star } from "lucide-react";
import {
  ALL_LEVELS,
  LOCATIONS,
  isLevelUnlocked,
} from "../game/campaign";
import type { CampaignProgress } from "../game/types";

interface Props {
  progress: CampaignProgress;
  onStartLevel: (levelId: string) => void;
  onBack: () => void;
}

export default function CampaignPage({
  progress,
  onStartLevel,
  onBack,
}: Props) {
  const [openLocation, setOpenLocation] = useState<string | null>(null);

  const completed = progress.completedLevels;
  const totalDone = Object.keys(completed).length;

  // ── Режим 1: карта локаций ──────────────────────────────────────────
  if (!openLocation) {
    return (
      <main className="content-page">
        <div className="page-heading">
          <div>
            <div className="eyebrow">ПОХОД ПРОТИВ ТЬМЫ</div>
            <h1>Кампания</h1>
            <p>
              Пройди {ALL_LEVELS.length} сражений в десяти локациях.
              За победу — монеты, за боссов — пассивки.
            </p>
          </div>
          <span className="count-pill">
            {totalDone} / {ALL_LEVELS.length} · 🪙 {progress.coins}
          </span>
        </div>

        <div className="home-grid">
          {LOCATIONS.map((loc) => {
            const doneInLoc = loc.levels.filter((l) => completed[l.id]).length;
            const firstLevel = loc.levels[0];
            const isOpen = isLevelUnlocked(firstLevel, completed);
            return (
              <button
                key={loc.id}
                className="feature-tile"
                style={{
                  opacity: isOpen ? 1 : 0.5,
                  cursor: isOpen ? "pointer" : "not-allowed",
                }}
                disabled={!isOpen}
                onClick={() => isOpen && setOpenLocation(loc.id)}
              >
                <span style={{ fontSize: 28 }}>{loc.icon}</span>
                <b>{loc.name}</b>
                <span>{loc.subtitle}</span>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  {doneInLoc} / {loc.levels.length} пройдено
                </span>
              </button>
            );
          })}
        </div>

        <button
          className="outline-button"
          onClick={onBack}
          style={{ marginTop: 16 }}
        >
          <ChevronLeft size={15} /> На главную
        </button>
      </main>
    );
  }

  // ── Режим 2: уровни выбранной локации ───────────────────────────────
  const loc = LOCATIONS.find((l) => l.id === openLocation);
  if (!loc) return null;

  return (
    <main className="content-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">{loc.subtitle.toUpperCase()}</div>
          <h1>
            {loc.icon} {loc.name}
          </h1>
          <p>{loc.description}</p>
        </div>
        <span className="count-pill">
          {loc.levels.filter((l) => completed[l.id]).length} /{" "}
          {loc.levels.length}
        </span>
      </div>

      <div className="ranking-list">
        {loc.levels.map((level) => {
          const unlocked = isLevelUnlocked(level, completed);
          const done = Boolean(completed[level.id]);
          return (
            <div
              key={level.id}
              className={`ranking-row${done ? " current" : ""}`}
              style={{
                opacity: unlocked ? 1 : 0.45,
                cursor: unlocked ? "pointer" : "not-allowed",
              }}
              onClick={() => unlocked && onStartLevel(level.id)}
              title={level.description}
            >
              <span className="rank-place">#{level.number}</span>
              <div className="rank-player">
                <b>
                  {level.ai.portrait} {level.name}
                  {level.reward.passive && (
                    <span
                      style={{ marginLeft: 6, fontSize: 12, opacity: 0.8 }}
                    >
                      · {level.reward.passive.icon}{" "}
                      {level.reward.passive.name}
                    </span>
                  )}
                </b>
                <small>
                  {level.ai.name} · {level.ai.title}
                </small>
              </div>
              <span className="rank-wins">
                {done ? (
                  <Star size={14} fill="currentColor" />
                ) : unlocked ? null : (
                  <Lock size={14} />
                )}
                {"  "}🪙 {level.reward.coins}
              </span>
            </div>
          );
        })}
      </div>

      <button
        className="outline-button"
        onClick={() => setOpenLocation(null)}
        style={{ marginTop: 16 }}
      >
        <ChevronLeft size={15} /> К локациям
      </button>
    </main>
  );
}