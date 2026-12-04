// game/campaign.ts
// ============================================================================
// Кампания: 10 локаций × 5 уровней = 50. Seed-структуры + фабрика
// buildLevel: вручную заполняется только уникальное (имя, HP, награда),
// остальное выводится из локации и тира.
// ============================================================================

import type {
  AiCharacter,
  AiPersonality,
  DifficultyId,
  LevelDefinition,
  LocationDefinition,
  PassiveAbility,
} from "./types";
import { PASSIVES } from "./passives";

function mustPassive(id: string): PassiveAbility {
  const p = PASSIVES.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown passive: ${id}`);
  return p;
}

const TIER_DIFFICULTY: Record<1 | 2 | 3 | 4 | 5, DifficultyId> = {
  1: "easy",
  2: "easy",
  3: "medium",
  4: "medium",
  5: "hard",
};

function deckOf(pool: string[], tier: 1 | 2 | 3 | 4 | 5): string[] {
  const size = 10 + tier;
  const result: string[] = [];
  for (let i = 0; i < size; i++) result.push(pool[i % pool.length]);
  return result;
}

interface LevelSeed {
  slug: string;
  name: string;
  description: string;
  aiName: string;
  aiTitle: string;
  aiPortrait: string;
  personality: AiPersonality;
  enemyHealth: number;
  coins: number;
  passiveId?: string;
}

interface LocationSeed {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  icon: string;
  faction: string;
  pool: string[];
  levels: LevelSeed[];
}

function buildLevel(
  locationId: string,
  faction: string,
  pool: string[],
  tier: 1 | 2 | 3 | 4 | 5,
  seed: LevelSeed,
  globalNumber: number,
): LevelDefinition {
  const id = `${locationId}-${tier}`;
  const ai: AiCharacter = {
    id: `${id}-ai`,
    name: seed.aiName,
    title: seed.aiTitle,
    portrait: seed.aiPortrait,
    faction,
    personality: seed.personality,
    difficulty: TIER_DIFFICULTY[tier],
  };
  return {
    id,
    locationId,
    number: globalNumber,
    name: seed.name,
    description: seed.description,
    ai,
    enemyHealth: seed.enemyHealth,
    enemyDeck: deckOf(pool, tier),
    reward: {
      coins: seed.coins,
      passive: seed.passiveId ? mustPassive(seed.passiveId) : undefined,
    },
  };
}

// ─── 10 локаций × 5 уровней ────────────────────────────────────────────────

const LOCATION_SEEDS: LocationSeed[] = [
  {
    id: "ash-wastes", name: "Пепельные пустоши", subtitle: "Тлеющие равнины",
    description: "Земля помнит каждый пожар. Пепел не остывает, а существа рождаются уже обожжёнными.",
    icon: "🔥", faction: "Пепел",
    pool: ["ash-cultist", "cinder-hound", "smoke-wraith", "ember-drake", "void-orb", "meteor", "lightning-spear"],
    levels: [
      { slug: "a1", name: "Тлеющий ученик", description: "Первый шаг в пепел.", aiName: "Кайл Тлеющий", aiTitle: "Ученик культа", aiPortrait: "♨️", personality: "aggressive", enemyHealth: 18, coins: 15 },
      { slug: "a2", name: "Угольная стая", description: "Гончие не знают пощады.", aiName: "Хорт", aiTitle: "Вожак стаи", aiPortrait: "🐕", personality: "feral", enemyHealth: 20, coins: 20 },
      { slug: "a3", name: "Дымный ритуал", description: "Жрец взывает к дыму.", aiName: "Морвен", aiTitle: "Дымный жрец", aiPortrait: "🌫️", personality: "trickster", enemyHealth: 22, coins: 25 },
      { slug: "a4", name: "Вестник огня", description: "Он несёт пламя впереди себя.", aiName: "Игнис", aiTitle: "Огненный вестник", aiPortrait: "🔥", personality: "aggressive", enemyHealth: 24, coins: 30 },
      { slug: "a5", name: "Владыка углей", description: "БОСС · Правитель сгоревших земель.", aiName: "Аш-Король", aiTitle: "Владыка углей", aiPortrait: "☄️", personality: "ancient", enemyHealth: 28, coins: 50, passiveId: "iron_will" },
    ],
  },
  {
    id: "misty-marsh", name: "Туманные топи", subtitle: "Гниющие воды",
    description: "Туман живой. Он шепчет, убаюкивает и утаскивает под воду тех, кто заснул.",
    icon: "🌫️", faction: "Дикая чаща",
    pool: ["mire-troll", "bog-lurker", "spore-mother", "night-hunter", "healing", "void-orb"],
    levels: [
      { slug: "m1", name: "Трясинный пловец", description: "Не дайте ему утянуть вас.", aiName: "Болотник", aiTitle: "Страж ила", aiPortrait: "🌿", personality: "cautious", enemyHealth: 20, coins: 15 },
      { slug: "m2", name: "Шёпот трясины", description: "Слова из-под воды.", aiName: "Шептун", aiTitle: "Дух трясины", aiPortrait: "👁️", personality: "trickster", enemyHealth: 22, coins: 20 },
      { slug: "m3", name: "Мать-споронос", description: "Дышать здесь — уже ошибка.", aiName: "Спора", aiTitle: "Прародительница", aiPortrait: "🍄", personality: "ancient", enemyHealth: 24, coins: 25 },
      { slug: "m4", name: "Топяной страж", description: "Хранитель затопленных врат.", aiName: "Гнилой Страж", aiTitle: "Страж врат", aiPortrait: "🛡️", personality: "cautious", enemyHealth: 26, coins: 30 },
      { slug: "m5", name: "Королева трясины", description: "БОСС · Её слово — закон болот.", aiName: "Мораг", aiTitle: "Королева трясины", aiPortrait: "👑", personality: "noble", enemyHealth: 30, coins: 50, passiveId: "ember_heart" },
    ],
  },
  {
    id: "frozen-peaks", name: "Ледяные пики", subtitle: "Стужа веков",
    description: "Здесь останавливается время. Существа, застывшие на склонах, помнят первый снег.",
    icon: "❄️", faction: "Север",
    pool: ["frost-witch", "ice-witch", "rune-wolf", "frost-giant", "frost-nova", "healing"],
    levels: [
      { slug: "f1", name: "Рунический волк", description: "Руны горят на шерсти.", aiName: "Фенрир", aiTitle: "Рунический волк", aiPortrait: "🐺", personality: "feral", enemyHealth: 20, coins: 15 },
      { slug: "f2", name: "Стужа-ведьма", description: "Замораживает кровь.", aiName: "Скади", aiTitle: "Ведьма стужи", aiPortrait: "🧙‍♀️", personality: "trickster", enemyHealth: 22, coins: 20 },
      { slug: "f3", name: "Рунический охотник", description: "Он читает следы на льду.", aiName: "Ульф", aiTitle: "Охотник на льду", aiPortrait: "🏹", personality: "cautious", enemyHealth: 24, coins: 25 },
      { slug: "f4", name: "Морозный великан", description: "Трещины от его шагов.", aiName: "Трюм", aiTitle: "Морозный великан", aiPortrait: "🗿", personality: "aggressive", enemyHealth: 26, coins: 30 },
      { slug: "f5", name: "Древний лёд", description: "БОСС · Первый снег был его.", aiName: "Имир", aiTitle: "Древний лёд", aiPortrait: "🧊", personality: "ancient", enemyHealth: 30, coins: 50, passiveId: "swift_draw" },
    ],
  },
  {
    id: "forgotten-ruins", name: "Забытые руины", subtitle: "Прах империй",
    description: "Камни помнят имена королей. Но никто уже не помнит, кому они служили.",
    icon: "🏛️", faction: "Порядок",
    pool: ["iron-warden", "stone-colossus", "rune-wolf", "bone-armor", "meteor", "healing"],
    levels: [
      { slug: "r1", name: "Каменный страж", description: "Он не отступит.", aiName: "Голем-01", aiTitle: "Первый страж", aiPortrait: "🛡️", personality: "silent", enemyHealth: 22, coins: 15 },
      { slug: "r2", name: "Рунный жрец", description: "Слова, которые нельзя читать.", aiName: "Орден", aiTitle: "Рунный жрец", aiPortrait: "📜", personality: "cautious", enemyHealth: 24, coins: 20 },
      { slug: "r3", name: "Пыльный голем", description: "Прах его предков.", aiName: "Глиняный", aiTitle: "Пыльный голем", aiPortrait: "🗿", personality: "silent", enemyHealth: 26, coins: 25 },
      { slug: "r4", name: "Хранитель врат", description: "За вратами — то, что нельзя будить.", aiName: "Вратник", aiTitle: "Хранитель врат", aiPortrait: "⚔️", personality: "noble", enemyHealth: 28, coins: 30 },
      { slug: "r5", name: "Колосс забытых королей", description: "БОСС · Он пережил империи.", aiName: "Тар-Колосс", aiTitle: "Последний король", aiPortrait: "👑", personality: "ancient", enemyHealth: 32, coins: 50, passiveId: "drained_foe" },
    ],
  },
  {
    id: "blood-canyons", name: "Кровавые каньоны", subtitle: "Земля войны",
    description: "Реки здесь красные не от глины. Каждый камень — чей-то памятник.",
    icon: "🩸", faction: "Хаос",
    pool: ["mire-troll", "night-hunter", "cinder-hound", "void-orb", "meteor", "lightning-spear"],
    levels: [
      { slug: "b1", name: "Кровавый налётчик", description: "Быстрый и злой.", aiName: "Скар", aiTitle: "Налётчик", aiPortrait: "🗡️", personality: "aggressive", enemyHealth: 24, coins: 15 },
      { slug: "b2", name: "Палач каньонов", description: "Топор знает своё дело.", aiName: "Гракх", aiTitle: "Палач", aiPortrait: "🪓", personality: "aggressive", enemyHealth: 26, coins: 20 },
      { slug: "b3", name: "Огненный берсерк", description: "Он сражается с собой.", aiName: "Бран", aiTitle: "Огненный берсерк", aiPortrait: "🔥", personality: "feral", enemyHealth: 28, coins: 25 },
      { slug: "b4", name: "Вожак стаи", description: "За ним — все каньоны.", aiName: "Волк-Отец", aiTitle: "Вожак", aiPortrait: "🐺", personality: "feral", enemyHealth: 30, coins: 30 },
      { slug: "b5", name: "Багровый тиран", description: "БОСС · Он пьёт победы.", aiName: "Карн", aiTitle: "Багровый тиран", aiPortrait: "👹", personality: "aggressive", enemyHealth: 34, coins: 50, passiveId: "surge" },
    ],
  },
  {
    id: "underground-halls", name: "Подземные залы", subtitle: "Склепы Тьмы",
    description: "Здесь не бывает рассвета. И не бывает тишины — кости шепчут.",
    icon: "🕳️", faction: "Тень",
    pool: ["bone-caller", "bone-armor", "crypt-titan", "moon-wraith", "void-orb", "meteor"],
    levels: [
      { slug: "u1", name: "Костяной страж", description: "Собран из павших.", aiName: "Кальций", aiTitle: "Костяной страж", aiPortrait: "💀", personality: "silent", enemyHealth: 24, coins: 15 },
      { slug: "u2", name: "Зовущий кости", description: "Он слышит шёпот глубин.", aiName: "Некро", aiTitle: "Зовущий", aiPortrait: "☠️", personality: "trickster", enemyHealth: 26, coins: 20 },
      { slug: "u3", name: "Склепный призрак", description: "Он не помнит своего имени.", aiName: "Безымянный", aiTitle: "Склепный призрак", aiPortrait: "👻", personality: "cautious", enemyHealth: 28, coins: 25 },
      { slug: "u4", name: "Латник-некромант", description: "Он не снимает брони и не снимает масок.", aiName: "Мортис", aiTitle: "Латник-некромант", aiPortrait: "🛡️", personality: "noble", enemyHealth: 30, coins: 30 },
      { slug: "u5", name: "Титан склепа", description: "БОСС · Пробуждён стуком сердец.", aiName: "Ат-Титан", aiTitle: "Титан склепа", aiPortrait: "🗿", personality: "ancient", enemyHealth: 36, coins: 50, passiveId: "warband" },
    ],
  },
  {
    id: "sky-islands", name: "Небесные острова", subtitle: "Свет над бездной",
    description: "Порядок здесь помнит каждый шаг. Каждый шаг — по правилам.",
    icon: "☁️", faction: "Свет",
    pool: ["sun-angel", "silver-archer", "iron-warden", "moon-priestess", "healing", "frost-nova"],
    levels: [
      { slug: "s1", name: "Серебряный лучник", description: "Первый из стражей.", aiName: "Сильва", aiTitle: "Серебряный лучник", aiPortrait: "🏹", personality: "cautious", enemyHealth: 24, coins: 15 },
      { slug: "s2", name: "Небесный паж", description: "Ученик света.", aiName: "Пейдж", aiTitle: "Небесный паж", aiPortrait: "✨", personality: "noble", enemyHealth: 26, coins: 20 },
      { slug: "s3", name: "Ангел-хранитель", description: "Хранитель врат света.", aiName: "Аэль", aiTitle: "Ангел-хранитель", aiPortrait: "👼", personality: "noble", enemyHealth: 28, coins: 25 },
      { slug: "s4", name: "Хранитель рассвета", description: "Он видел первый рассвет.", aiName: "Аурин", aiTitle: "Хранитель рассвета", aiPortrait: "🌅", personality: "ancient", enemyHealth: 30, coins: 30 },
      { slug: "s5", name: "Ангел последнего рассвета", description: "БОСС · Свет его крыльев возвращает надежду.", aiName: "Серафим", aiTitle: "Последний рассвет", aiPortrait: "🌟", personality: "noble", enemyHealth: 36, coins: 50, passiveId: "frugal_mind" },
    ],
  },
  {
    id: "cursed-forest", name: "Проклятый лес", subtitle: "Живые деревья",
    description: "Лес не прощает тех, кто вошёл без имени.",
    icon: "🌲", faction: "Тень",
    pool: ["night-hunter", "bog-lurker", "mire-troll", "bone-caller", "rune-wolf", "healing"],
    levels: [
      { slug: "c1", name: "Ночной охотник", description: "Первый шорох — и его нет.", aiName: "Тень", aiTitle: "Ночной охотник", aiPortrait: "🐈‍⬛", personality: "feral", enemyHealth: 24, coins: 15 },
      { slug: "c2", name: "Теневой волк", description: "Волк без стаи — самый злой.", aiName: "Одинокий", aiTitle: "Теневой волк", aiPortrait: "🐺", personality: "feral", enemyHealth: 26, coins: 20 },
      { slug: "c3", name: "Проклятый дриад", description: "Он помнит лес до проклятия.", aiName: "Стар-Дриад", aiTitle: "Проклятый дриад", aiPortrait: "🌳", personality: "ancient", enemyHealth: 28, coins: 25 },
      { slug: "c4", name: "Тёмный друид", description: "Он забыл своё имя ради силы.", aiName: "Каин", aiTitle: "Тёмный друид", aiPortrait: "🌑", personality: "trickster", enemyHealth: 30, coins: 30 },
      { slug: "c5", name: "Владыка проклятого леса", description: "БОСС · Его корни оплели мир.", aiName: "Древень", aiTitle: "Владыка леса", aiPortrait: "🌲", personality: "ancient", enemyHealth: 36, coins: 50, passiveId: "mending_light" },
    ],
  },
  {
    id: "moon-citadel", name: "Лунная цитадель", subtitle: "Серебро и лёд",
    description: "Здесь Луна ближе, чем где-либо. И она смотрит.",
    icon: "🌙", faction: "Луна",
    pool: ["moon-wraith", "moon-priestess", "silver-archer", "sun-angel", "frost-nova", "healing"],
    levels: [
      { slug: "l1", name: "Лунный страж", description: "Серебро против тьмы.", aiName: "Люмен", aiTitle: "Лунный страж", aiPortrait: "🌙", personality: "cautious", enemyHealth: 26, coins: 15 },
      { slug: "l2", name: "Серебряный клинок", description: "Он режет пополам.", aiName: "Селена", aiTitle: "Серебряный клинок", aiPortrait: "⚔️", personality: "noble", enemyHealth: 28, coins: 20 },
      { slug: "l3", name: "Жрица завесы", description: "Она говорит за Луну.", aiName: "Артемида", aiTitle: "Жрица завесы", aiPortrait: "🌕", personality: "noble", enemyHealth: 30, coins: 25 },
      { slug: "l4", name: "Лунный рыцарь", description: "Он не проиграл ни разу.", aiName: "Сэр Люмьер", aiTitle: "Лунный рыцарь", aiPortrait: "🛡️", personality: "noble", enemyHealth: 32, coins: 30 },
      { slug: "l5", name: "Владычица Луны", description: "БОСС · Её слово — закон ночи.", aiName: "Луноликая", aiTitle: "Владычица Луны", aiPortrait: "👸", personality: "noble", enemyHealth: 38, coins: 50, passiveId: "void_tithe" },
    ],
  },
  {
    id: "void-rift", name: "Разлом Пустоты", subtitle: "Край реальности",
    description: "Здесь заканчиваются карты и начинается то, что за ними.",
    icon: "🌀", faction: "Пустота",
    pool: ["void-horror", "void-seer", "void-bolt", "moon-wraith", "meteor", "void-orb", "frost-giant"],
    levels: [
      { slug: "v1", name: "Пустотный шёпот", description: "Он говорит на языке без слов.", aiName: "Шёпот", aiTitle: "Пустотный шёпот", aiPortrait: "👁️", personality: "silent", enemyHealth: 28, coins: 15 },
      { slug: "v2", name: "Пожиратель снов", description: "Он забирает не только жизнь.", aiName: "Морфей", aiTitle: "Пожиратель снов", aiPortrait: "🌑", personality: "trickster", enemyHealth: 30, coins: 20 },
      { slug: "v3", name: "Провозвестник", description: "Он говорит о конце.", aiName: "Вестник", aiTitle: "Провозвестник", aiPortrait: "🔮", personality: "ancient", enemyHealth: 32, coins: 25 },
      { slug: "v4", name: "Пожиратель звёзд", description: "Он съел уже несколько.", aiName: "Ур-Тот", aiTitle: "Пожиратель звёзд", aiPortrait: "☄️", personality: "aggressive", enemyHealth: 34, coins: 30 },
      { slug: "v5", name: "Владыка Теней", description: "ФИНАЛ · Тот, чьё имя произносят шёпотом.", aiName: "NOX", aiTitle: "Владыка Теней", aiPortrait: "☠️", personality: "ancient", enemyHealth: 40, coins: 50, passiveId: "toll_of_war" },
    ],
  },
];

// ─── Сборка ────────────────────────────────────────────────────────────────

let globalCounter = 0;

export const LOCATIONS: LocationDefinition[] = LOCATION_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  subtitle: seed.subtitle,
  description: seed.description,
  icon: seed.icon,
  cardPool: seed.pool,
  levels: seed.levels.map((lv, idx) => {
    globalCounter += 1;
    return buildLevel(
      seed.id,
      seed.faction,
      seed.pool,
      (idx + 1) as 1 | 2 | 3 | 4 | 5,
      lv,
      globalCounter,
    );
  }),
}));

export const ALL_LEVELS: LevelDefinition[] = LOCATIONS.flatMap((l) => l.levels);

const LEVEL_BY_ID = new Map(ALL_LEVELS.map((l) => [l.id, l]));

export function getLevel(id: string): LevelDefinition | undefined {
  return LEVEL_BY_ID.get(id);
}

export function getLocationOf(level: LevelDefinition): LocationDefinition {
  const loc = LOCATIONS.find((l) => l.id === level.locationId);
  if (!loc) throw new Error(`Location ${level.locationId} missing`);
  return loc;
}

export function isLevelUnlocked(
  level: LevelDefinition,
  completed: Record<string, { completedAt: number }>,
): boolean {
  if (level.number === 1) return true;
  const prev = ALL_LEVELS[level.number - 2];
  return Boolean(prev && completed[prev.id]);
}