// pages/GamePage.tsx
import { useEffect, useMemo, useState } from "react";
import CardView from "../components/CardView";
import CampaignPage from "./CampaignPage";
import { AI_CHAT, drainAiChat, type AiChatLine } from "../game/ai";
import {
  ArrowRight,
  BookOpen,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { CARDS } from "../game/cards";
import { createMatch, endPlayerTurn, playPlayerCard } from "../game/engine";
import { ALL_LEVELS, getLevel } from "../game/campaign";
import { PASSIVES, winCoinBonus } from "../game/passives";
import ReviewsPage from "./ReviewsPage";

import type {
  CampaignProgress,
  LevelDefinition,
  MatchState,
  PassiveAbility,
} from "../game/types";
import type { UserProfile } from "../services/api";

type PageId =
  | "home"
  | "campaign"
  | "collection"
  | "deck"
  | "battle"
  | "progress"
  | "form_feature"
  | "archive"
  | "ranking";

const MAX_DECK_SIZE = 20;
const MAX_STARTER_CARDS = 2;
const XP_PER_LEVEL = 200;
const PROGRESS_KEY = "nox_campaign_progress";
const NAV_ITEMS = [
  { id: "home", label: "Главная" },
  { id: "campaign", label: "Кампания" },
  { id: "deck", label: "Колоды" },
  { id: "collection", label: "Коллекция" },
  { id: "progress", label: "Прогресс" },
  { id: "form_feature", label: "Отзывы" },
  { id: "archive", label: "Архив" },
  { id: "ranking", label: "Рейтинг" },
] as const;
const MILESTONES = [
  "Первый призыв",
  "Охотник на тени",
  "Тактик",
  "Повелитель арены",
  "Легенда NOX",
];
const ARCHIVE_ENTRIES = [
  {
    id: "nox-origin",
    title: "Происхождение NOX",
    text: "До появления Цитадели сумерек мир был разделён на изолированные королевства. Древние существа спали под землёй, а магия считалась легендой.",
  },
  {
    id: "citadel",
    title: "Цитадель сумерек",
    text: "Цитадель появилась в ночь, когда небо потемнело без затмения. Из её врат начали выходить существа, подчинённые Владыке Теней.",
  },
  {
    id: "summoners",
    title: "Призыватели",
    text: "Призыватели умеют связывать существ контрактами. Чем сильнее существо, тем больше энергии требуется для его призыва.",
  },
  {
    id: "shadow-war",
    title: "Война теней",
    text: "Война теней началась, когда Владыка Теней попытался поглотить энергию всех призывателей. Игрок сражается на стороне сопротивления.",
  },
];
const RANKING = [
  { place: 1, name: "Shadowborn", wins: 148, level: 27 },
  { place: 2, name: "AshenKing", wins: 132, level: 24 },
  { place: 3, name: "VoidCaller", wins: 121, level: 23 },
  { place: 4, name: "Nightwarden", wins: 97, level: 21 },
  { place: 5, name: "EmberFang", wins: 84, level: 19 },
];

function loadProgress(): CampaignProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) return JSON.parse(raw) as CampaignProgress;
  } catch {
    /* повреждённые данные — стартуем с чистого листа */
  }
  return { completedLevels: {}, coins: 0, passives: [] };
}

interface GamePageProps {
  user: UserProfile;
  onLogout: () => void;
  onProgress: (xp: number, wins: number) => void;
}

export default function GamePage({
  user,
  onLogout,
  onProgress,
}: GamePageProps) {
  const [page, setPage] = useState<PageId>("home");
  const [deck, setDeck] = useState<string[]>(
    CARDS.slice(0, 8).map((card) => card.id),
  );
  const [match, setMatch] = useState<MatchState | null>(null);
  const [starter, setStarter] = useState<string[]>([]);
  const [showDraft, setShowDraft] = useState(false);
  const [notice, setNotice] = useState("");

  const [aiChat, setAiChat] = useState<AiChatLine[]>([]);
  const [progress, setProgress] = useState<CampaignProgress>(loadProgress);
  const [currentLevel, setCurrentLevel] = useState<LevelDefinition | null>(
    null,
  );
  const [lastEmotion, setLastEmotion] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  }, [progress]);

  const ownedCards = useMemo(() => CARDS, []);
  const featuredCards = ownedCards.slice(0, 4);
  const draftCards = ownedCards.slice(0, 3);

  const isPlayerWinner = match?.finished === "player";
  const isMatchFinished = Boolean(match?.finished);

  // ── Быстрый бой ────────────────────────────────────────────────────
  function startBattle() {
    const newMatch = createMatch();
    setMatch(newMatch);
    setCurrentLevel(null);
    setLastEmotion(newMatch.lastEmotion);
    setAiChat([]);
    setStarter([]);
    setShowDraft(true);
    setPage("battle");
  }

  // ── Запуск уровня кампании ─────────────────────────────────────────
  function startLevel(levelId: string) {
    const level = getLevel(levelId);
    if (!level) return;

    const passives = progress.passives
      .map((id) => PASSIVES.find((p) => p.id === id))
      .filter((p): p is PassiveAbility => Boolean(p));

    const newMatch = createMatch({ level, passives });
    setMatch(newMatch);
    setCurrentLevel(level);
    setLastEmotion(newMatch.lastEmotion);
    setAiChat([]);
    setShowDraft(false);
    setPage("battle");
  }

  // ── Награда за пройденный уровень ──────────────────────────────────
  function awardLevelWin(level: LevelDefinition) {
    setProgress((p) => {
      const alreadyDone = Boolean(p.completedLevels[level.id]);
      const coinBonus = winCoinBonus(p.passives);
      const coins = alreadyDone ? 0 : level.reward.coins + coinBonus;
      const passives =
        level.reward.passive && !p.passives.includes(level.reward.passive.id)
          ? [...p.passives, level.reward.passive.id]
          : p.passives;
      return {
        coins: p.coins + coins,
        passives,
        completedLevels: alreadyDone
          ? p.completedLevels
          : {
              ...p.completedLevels,
              [level.id]: { completedAt: Date.now() },
            },
      };
    });
  }

  function toggleDeckCard(cardId: string) {
    setDeck((currentDeck) => {
      if (currentDeck.includes(cardId)) {
        return currentDeck.filter((id) => id !== cardId);
      }
      if (currentDeck.length >= MAX_DECK_SIZE) return currentDeck;
      return [...currentDeck, cardId];
    });
  }

  function resetDeck() {
    setDeck([]);
    setNotice("Состав колоды сброшен.");
  }

  function saveDeck() {
    setNotice("Колода сохранена для текущей сессии.");
    setPage("home");
  }

  function playCard(cardId: string) {
    if (!match) return;
    setMatch(playPlayerCard(match, cardId));
  }

  function finishTurn() {
    if (!match) return;

    const updatedMatch = endPlayerTurn(match);
    setMatch(updatedMatch);
    setLastEmotion(updatedMatch.lastEmotion);

    if (AI_CHAT) {
      setAiChat((prev) => [...prev, ...drainAiChat()].slice(-60));
    }

    if (updatedMatch.finished === "player") {
      onProgress(100, 1);
      if (currentLevel) awardLevelWin(currentLevel);
      return;
    }
    if (updatedMatch.finished) {
      onProgress(35, 0);
    }
  }

  function toggleStarterCard(cardId: string) {
    setStarter((current) => {
      if (current.includes(cardId)) {
        return current.filter((id) => id !== cardId);
      }
      if (current.length >= MAX_STARTER_CARDS) return current;
      return [...current, cardId];
    });
  }

  function confirmStarterCards() {
    setShowDraft(false);
    if (!starter.length) return;

    setMatch((currentMatch) => {
      if (!currentMatch) return currentMatch;
      const selectedCards = CARDS.filter((card) =>
        starter.includes(card.id),
      );
      return {
        ...currentMatch,
        hand: [...currentMatch.hand, ...selectedCards],
      };
    });
  }

  function resetMatch() {
    if (currentLevel) {
      startLevel(currentLevel.id);
    } else {
      const newMatch = createMatch();
      setMatch(newMatch);
      setLastEmotion(newMatch.lastEmotion);
      setAiChat([]);
      setShowDraft(false);
    }
  }

  function getDeckCard(cardId: string) {
    return CARDS.find((card) => card.id === cardId);
  }

  function getEnergyCurveValue(energy: number) {
    const cardsCount = deck.filter(
      (cardId) => getDeckCard(cardId)?.cost === energy,
    ).length;
    return Math.max(8, cardsCount * 18);
  }

  function getUnitIcon(art: string) {
    return art === "dragon" ? "♨" : "☠";
  }

  return (
    <div className="game-shell">
      <header className="topbar">
        <button className="wordmark" onClick={() => setPage("home")}>
          NOX
          <small>TACTICAL CARDS</small>
        </button>

        <nav>
          {NAV_ITEMS.map(({ id, label }) => (
            <button
              key={id}
              className={page === id ? "nav-active" : ""}
              onClick={() => setPage(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="profile-chip">
          <span className="avatar">♜</span>
          <span>
            {user.name}
            <small>Уровень {user.level}</small>
          </span>
          <button onClick={onLogout} title="Выйти">
            Выйти[X]
          </button>
        </div>
      </header>

      {/* ── Главная ───────────────────────────────────────────────── */}
      {page === "home" && (
        <main className="home-page">
          <section className="hero-panel">
            <div className="hero-copy">
              <div className="eyebrow">МИР НАХОДИТСЯ НА ГРАНИ</div>
              <h1>
                Собери легенду.
                <br />
                <em>Покори тьму.</em>
              </h1>
              <p>
                Создай колоду, призови древних существ и проверь свою
                стратегию против Владыки Теней.
              </p>
              <button className="gold-button" onClick={startBattle}>
                <Swords size={18} />
                Начать сражение
                <ArrowRight size={17} />
              </button>
            </div>
            <div className="hero-stats">
              <span>
                УРОВЕНЬ <b>{user.level}</b>
              </span>
              <span>
                ОПЫТ <b>{user.xp} XP</b>
              </span>
              <span>
                ПОБЕДЫ <b>{user.wins}</b>
              </span>
            </div>
          </section>

          <section className="home-grid">
            <button
              className="feature-tile"
              onClick={() => setPage("campaign")}
            >
              <Swords />
              <b>Кампания</b>
              <span>
                {Object.keys(progress.completedLevels).length} /{" "}
                {ALL_LEVELS.length} уровней · 🪙 {progress.coins}
              </span>
            </button>

            <button
              className="feature-tile"
              onClick={() => setPage("deck")}
            >
              <BookOpen />
              <b>Создание колоды</b>
              <span>Собери армию из своей коллекции</span>
            </button>

            <button
              className="feature-tile"
              onClick={() => setPage("collection")}
            >
              <Sparkles />
              <b>Коллекция</b>
              <span>{ownedCards.length} доступных карт и существ</span>
            </button>

            <button
              className="feature-tile"
              onClick={() => setPage("progress")}
            >
              <Trophy />
              <b>Путь героя</b>
              <span>Уровни, опыт и награды</span>
            </button>

            <button
              className="feature-tile"
              onClick={() => setPage("archive")}
            >
              <BookOpen />
              <b>Архив</b>
              <span>История мира NOX</span>
            </button>

            <button
              className="feature-tile"
              onClick={() => setPage("ranking")}
            >
              <Trophy />
              <b>Рейтинг</b>
              <span>Лучшие призыватели арены</span>
            </button>
          </section>

          <h2 className="section-title">Избранные существа</h2>
          <div className="card-row">
            {featuredCards.map((card) => (
              <CardView key={card.id} card={card} compact />
            ))}
          </div>
        </main>
      )}

      {/* ── Коллекция ─────────────────────────────────────────────── */}
      {page === "collection" && (
        <main className="content-page">
          <div className="page-heading">
            <div>
              <div className="eyebrow">АРХИВ ЗНАНИЙ</div>
              <h1>Коллекция</h1>
              <p>Все доступные карты. Изучай свойства и собирай синергии.</p>
            </div>
            <span className="count-pill">
              {ownedCards.length} / {ownedCards.length} карт
            </span>
          </div>
          <div className="collection-grid">
            {ownedCards.map((card) => (
              <CardView key={card.id} card={card} compact />
            ))}
          </div>
        </main>
      )}

      {/* ── Колода ────────────────────────────────────────────────── */}
      {page === "deck" && (
        <main className="content-page">
          <div className="page-heading">
            <div>
              <div className="eyebrow">ПОДГОТОВКА К БОЮ</div>
              <h1>Создание колоды</h1>
              <p>
                Выбери до {MAX_DECK_SIZE} карт. Нажми на карту, чтобы
                добавить или убрать её.
              </p>
            </div>
            <span className="count-pill">
              {deck.length} / {MAX_DECK_SIZE}
            </span>
          </div>

          {notice && <p className="notice">{notice}</p>}

          <div className="deck-layout">
            <div className="collection-grid">
              {ownedCards.map((card) => (
                <CardView
                  key={card.id}
                  card={card}
                  compact
                  selected={deck.includes(card.id)}
                  onClick={() => toggleDeckCard(card.id)}
                />
              ))}
            </div>

            <aside className="deck-sidebar">
              <h3>Твоя колода</h3>
              <div className="deck-count">
                {deck.length}
                <small> / {MAX_DECK_SIZE} карт</small>
              </div>
              <div className="deck-list">
                {deck.map((cardId) => {
                  const card = getDeckCard(cardId);
                  if (!card) return null;
                  return (
                    <div key={cardId}>
                      <span className="mini-cost">{card.cost}</span>
                      {card.name}
                      <button onClick={() => toggleDeckCard(cardId)}>×</button>
                    </div>
                  );
                })}
              </div>
              <div className="mana-curve">
                <b>Кривая энергии</b>
                <div>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((energy) => (
                    <span
                      key={energy}
                      style={{ height: `${getEnergyCurveValue(energy)}px` }}
                      title={`${energy} энергии`}
                    />
                  ))}
                </div>
              </div>
              <button className="outline-button" onClick={resetDeck}>
                <RotateCcw size={15} /> Сбросить
              </button>
              <button className="gold-button wide" onClick={saveDeck}>
                Сохранить колоду
              </button>
            </aside>
          </div>
        </main>
      )}

      {/* ── Прогресс ──────────────────────────────────────────────── */}
      {page === "progress" && (
        <main className="content-page progress-page">
          <div className="eyebrow">ТВОЯ ЛЕГЕНДА</div>
          <h1>Путь героя</h1>
          <p>Каждая победа приближает тебя к новым вершинам.</p>

          <div className="level-card">
            <div className="level-emblem">Level_</div>
            <div>
              <small>ТЕКУЩИЙ УРОВЕНЬ</small>
              <h2>{user.level} · Искатель</h2>
              <div className="xp-track">
                <span
                  style={{
                    width: `${Math.min(
                      100,
                      (user.xp % XP_PER_LEVEL) / 2,
                    )}%`,
                  }}
                />
              </div>
              <small>
                {user.xp % XP_PER_LEVEL} / {XP_PER_LEVEL} XP до следующего
                уровня
              </small>
            </div>
          </div>

          <div className="milestones">
            {MILESTONES.map((milestone, index) => (
              <div
                key={milestone}
                className={user.level >= index + 1 ? "unlocked" : ""}
              >
                <span>{index + 1}</span>
                <b>{milestone}</b>
                <small>{(index + 1) * XP_PER_LEVEL} XP</small>
              </div>
            ))}
          </div>

          <div className="stats-strip">
            <div>
              <b>{user.wins}</b>
              <span>Побед</span>
            </div>
            <div>
              <b>{user.xp}</b>
              <span>Всего опыта</span>
            </div>
            <div>
              <b>{CARDS.length}</b>
              <span>Карт в коллекции</span>
            </div>
            <div>
              <b>🪙 {progress.coins}</b>
              <span>Монет кампании</span>
            </div>
          </div>

          {progress.passives.length > 0 && (
            <section style={{ marginTop: 24 }}>
              <h2 className="section-title">Монеты-пассивки</h2>
              <div className="card-row">
                {progress.passives.map((id) => {
                  const p = PASSIVES.find((x) => x.id === id);
                  if (!p) return null;
                  return (
                    <div
                      key={id}
                      className="feature-tile"
                      style={{ cursor: "default" }}
                    >
                      <span style={{ fontSize: 24 }}>{p.icon}</span>
                      <b>{p.name}</b>
                      <span>{p.description}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      )}

      {/* ── Архив ─────────────────────────────────────────────────── */}
      {page === "archive" && (
        <main className="content-page archive-page">
          <div className="page-heading">
            <div>
              <div className="eyebrow">ХРОНИКИ ПУСТОТЫ</div>
              <h1>Архив NOX</h1>
              <p>
                Обрывки древних записей, найденные в руинах Цитадели
                сумерек.
              </p>
            </div>
            <span className="count-pill">
              {ARCHIVE_ENTRIES.length} записей
            </span>
          </div>
          <div className="archive-list">
            {ARCHIVE_ENTRIES.map((entry) => (
              <article key={entry.id} className="archive-entry">
                <h3>{entry.title}</h3>
                <p>{entry.text}</p>
              </article>
            ))}
          </div>
          <section className="archive-warning">
            <Shield size={22} />
            <div>
              <b>Предупреждение архивариуса</b>
              <p>
                Некоторые записи содержат следы чужой воли. Не читай их
                вслух возле открытых врат.
              </p>
            </div>
          </section>
        </main>
      )}

      {/* ── Рейтинг ───────────────────────────────────────────────── */}
      {page === "ranking" && (
        <main className="content-page ranking-page">
          <div className="page-heading">
            <div>
              <div className="eyebrow">АРЕНА ВЛАДЫК</div>
              <h1>Рейтинг призывателей</h1>
              <p>
                Здесь те, кто выдержал войну теней и вернулся с победой.
              </p>
            </div>
            <span className="count-pill">{RANKING.length} игроков</span>
          </div>
          <div className="ranking-list">
            {RANKING.map((player) => (
              <div
                key={player.place}
                className={
                  player.name === user.name
                    ? "ranking-row current"
                    : "ranking-row"
                }
              >
                <span className="rank-place">#{player.place}</span>
                <div className="rank-player">
                  <b>{player.name}</b>
                  <small>Уровень {player.level}</small>
                </div>
                <span className="rank-wins">{player.wins} побед</span>
              </div>
            ))}
          </div>
          <section className="ranking-note">
            <Trophy size={20} />
            <p>
              Твоё место в рейтинге определяется количеством побед и уровнем
              призывателя.
            </p>
          </section>
        </main>
      )}

      {/* ── Кампания ──────────────────────────────────────────────── */}
      {page === "campaign" && (
        <CampaignPage
          progress={progress}
          onStartLevel={startLevel}
          onBack={() => setPage("home")}
        />
      )}

      {/* ── Бой ───────────────────────────────────────────────────── */}
      {page === "battle" && match && (
        <main className="battle-page">
          <div className="battle-top">
            <div>
              <span className="eyebrow">АРЕНА · МАТЧ {match.turn}</span>
              <h2>
                {match.levelId
                  ? `Уровень ${currentLevel?.number ?? "?"}`
                  : "Цитадель сумерек"}
              </h2>
              {currentLevel && (
                <small style={{ opacity: 0.7 }}>{currentLevel.name}</small>
              )}
            </div>

            <div className="enemy-badge">
              <span>{match.enemyCharacter?.portrait ?? "☠"}</span>
              <div>
                {match.enemyCharacter?.name ?? "Владыка Теней"}
                <small>
                  {match.enemyCharacter?.title ??
                    "Искусственный интеллект"}
                </small>
              </div>
              <b>♥ {match.enemyHealth}</b>
            </div>
          </div>

          {lastEmotion && (
            <p className="notice" style={{ marginTop: 0 }}>
              💭{" "}
              <b>{match.enemyCharacter?.name ?? "Владыка Теней"}:</b>{" "}
              {lastEmotion}
            </p>
          )}

          <div className="arena">
            <div className="combatant enemy">
              <span className="portrait">
                {match.enemyCharacter?.portrait ?? "☠"}
              </span>
              <div>
                <b>{match.enemyCharacter?.name ?? "Владыка Теней"}</b>
                <small>{match.enemyCharacter?.title ?? "Противник"}</small>
              </div>
              <strong>♥ {match.enemyHealth}</strong>
              <span>Энергия {match.enemyEnergy}</span>
            </div>

            <div className="board enemy-board">
              {match.enemyBoard.map((unit) => (
                <div className="unit" key={unit.instanceId}>
                  <span>{getUnitIcon(unit.card.art)}</span>
                  <b>{unit.card.name}</b>
                  <small>
                    ⚔ {unit.card.attack} · ♥ {unit.currentHealth}
                  </small>
                </div>
              ))}
            </div>

            <div className="board-divider">
              <span>⚔</span>
              ПОЛЕ БИТВЫ
              <span>⚔</span>
            </div>

            <div className="board player-board">
              {match.playerBoard.map((unit) => (
                <div className="unit friendly" key={unit.instanceId}>
                  <span>Magic</span>
                  <b>{unit.card.name}</b>
                  <small>
                    ⚔ {unit.card.attack} · ♥ {unit.currentHealth}
                  </small>
                </div>
              ))}
            </div>

            <div className="combatant player">
              <span className="portrait">♜</span>
              <div>
                <b>{user.name}</b>
                <small>Ваш герой</small>
              </div>
              <strong>♥ {match.playerHealth}</strong>
              <span>
                Энергия {match.playerEnergy}/{match.maxEnergy}
              </span>
            </div>
          </div>

          <div className="battle-bottom">
            <div className="hand-area">
              <div className="hand-label">
                ВАША РУКА
                <span>
                  {match.hand.length} карт · Колода {match.deck.length}
                </span>
              </div>
              <div className="hand-cards">
                {match.hand.map((card) => (
                  <CardView
                    key={card.id}
                    card={card}
                    compact
                    disabled={
                      card.cost > match.playerEnergy || isMatchFinished
                    }
                    onClick={() => playCard(card.id)}
                  />
                ))}
              </div>
            </div>

            <div className="turn-controls">
              <div className="energy-orbs">
                {Array.from({ length: match.maxEnergy }, (_, index) => (
                  <i
                    key={index}
                    className={index < match.playerEnergy ? "filled" : ""}
                  />
                ))}
              </div>
              <button
                className="gold-button"
                disabled={isMatchFinished}
                onClick={finishTurn}
              >
                Завершить ход
                <ArrowRight size={16} />
              </button>
              <button className="outline-button" onClick={resetMatch}>
                Сбросить матч
              </button>
            </div>
          </div>

          <div className="battle-log">
            {match.log.slice(0, 3).map((line, index) => (
              <span key={index}>{line}</span>
            ))}
          </div>

          {AI_CHAT && (
            <aside className="dev-chat">
              <b>Чат разработчика · рассуждения ИИ</b>
              {aiChat.map((line, index) => (
                <div
                  key={index}
                  className={`chat-line chat-${line.kind}`}
                >
                  <small>[ход {line.turn}]</small> {line.text}
                </div>
              ))}
            </aside>
          )}

          {match.finished && (
            <div className="result-overlay">
              <div className="result-panel">
                <div className="eyebrow">ИСХОД СРАЖЕНИЯ</div>
                <h1>{isPlayerWinner ? "ПОБЕДА" : "ПОРАЖЕНИЕ"}</h1>
                <p>
                  {isPlayerWinner
                    ? currentLevel
                      ? `Уровень ${currentLevel.number} пройден. Награда: 🪙 ${currentLevel.reward.coins}${currentLevel.reward.passive ? ` · ${currentLevel.reward.passive.icon} ${currentLevel.reward.passive.name}` : ""}.`
                      : "Владыка Теней повержен. Твоя легенда продолжается."
                    : "Тьма оказалась сильнее. Следующая битва будет твоей."}
                </p>
                <button
                  className="gold-button"
                  onClick={() => {
                    setPage("home");
                    setMatch(null);
                    setCurrentLevel(null);
                  }}
                >
                  Вернуться в меню
                </button>
                <button className="outline-button" onClick={startBattle}>
                  Сразиться снова
                </button>
              </div>
            </div>
          )}

          {showDraft && (
            <div className="result-overlay">
              <div className="draft-panel">
                <div className="eyebrow">ПЕРЕД СРАЖЕНИЕМ</div>
                <h2>Выбери стартовые карты</h2>
                <p>
                  Выбери до {MAX_STARTER_CARDS} карт, которые хочешь
                  добавить в начальную руку.
                </p>
                <div className="draft-cards">
                  {draftCards.map((card) => (
                    <CardView
                      key={card.id}
                      card={card}
                      compact
                      selected={starter.includes(card.id)}
                      onClick={() => toggleStarterCard(card.id)}
                    />
                  ))}
                </div>
                <button
                  className="gold-button"
                  onClick={confirmStarterCards}
                >
                  Подтвердить выбор
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      <footer className="game-footer">
        <span>NOX: TACTICAL CARDS · BUILD 1.0.0</span>
        <span>Develop Давыдов Андрей</span>
      </footer>
    </div>
  );
}