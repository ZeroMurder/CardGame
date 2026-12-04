// game/types.ts
// ============================================================================
// Контракт игрового мира. Всё, что не здесь — вычисляемо. Единый снимок
// MatchState — единственный источник истины для UI.
// ============================================================================

export type Rarity = "common" | "rare" | "epic" | "legendary";
export type CardKind = "creature" | "spell";

export interface CardData {
  id: string;
  name: string;
  kind: CardKind;
  rarity: Rarity;
  cost: number;
  attack: number;
  health: number;
  description: string;
  art: string;
  faction: string;
}

export interface BoardUnit {
  instanceId: string;
  card: CardData;
  currentHealth: number;
  canAttack: boolean;
}

// ─── Кампания ───────────────────────────────────────────────────────────────

export type DifficultyId = "easy" | "medium" | "hard";

export type AiPersonality =
  | "aggressive"
  | "cautious"
  | "trickster"
  | "noble"
  | "ancient"
  | "feral"
  | "mercantile"
  | "silent";

export interface AiCharacter {
  id: string;
  name: string;
  title: string;
  portrait: string;
  faction: string;
  personality: AiPersonality;
  difficulty: DifficultyId;
}

export type PassiveEffectId =
  | "iron_will"
  | "ember_heart"
  | "swift_draw"
  | "drained_foe"
  | "surge"
  | "warband"
  | "frugal_mind"
  | "mending_light"
  | "void_tithe"
  | "toll_of_war";

export interface PassiveAbility {
  id: string;
  name: string;
  icon: string;
  description: string;
  effect: PassiveEffectId;
}

export interface LevelReward {
  coins: number;
  passive?: PassiveAbility;
}

export interface LevelDefinition {
  id: string;
  locationId: string;
  number: number;
  name: string;
  description: string;
  ai: AiCharacter;
  enemyHealth: number;
  enemyDeck: string[];
  reward: LevelReward;
}

export interface LocationDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  icon: string;
  cardPool: string[];
  levels: LevelDefinition[];
}

export interface CampaignProgress {
  completedLevels: Record<string, { completedAt: number }>;
  coins: number;
  passives: string[];
}

// ─── Матч ───────────────────────────────────────────────────────────────────

export interface MatchState {
  playerHealth: number;
  enemyHealth: number;
  playerEnergy: number;
  maxEnergy: number;
  enemyEnergy: number;
  hand: CardData[];
  deck: CardData[];
  enemyHand: CardData[];
  enemyDeck: CardData[];
  playerBoard: BoardUnit[];
  enemyBoard: BoardUnit[];
  log: string[];
  turn: number;
  finished: "player" | "enemy" | null;

  // Контекст кампании (null в «быстром бою»).
  enemyCharacter: AiCharacter | null;
  levelId: string | null;
  playerPassives: PassiveAbility[];

  // Реплика ИИ для пузыря у профиля.
  lastEmotion: string | null;

  // Служебные счётчики пассивок.
  passiveTicker: Record<string, number>;
  firstCreaturePlayed: boolean;
}