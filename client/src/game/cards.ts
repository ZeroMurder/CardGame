// game/cards.ts
import type { CardData } from "./types";

export const CARDS: CardData[] = [
  // ── Базовый пул ────────────────────────────────────────────────────────
  { id:"ember-drake", name:"Дракон Пепельного Пламени", kind:"creature", rarity:"legendary", cost:7, attack:7, health:6, description:"Древний дракон, чьё дыхание обращает поле в пепел.", art:"dragon", faction:"Пепел" },
  { id:"moon-wraith", name:"Призрак Лунной Завесы", kind:"creature", rarity:"epic", cost:4, attack:4, health:3, description:"Возникает из тумана и поражает неосторожных.", art:"wraith", faction:"Тень" },
  { id:"iron-warden", name:"Страж Железной Клятвы", kind:"creature", rarity:"common", cost:3, attack:2, health:6, description:"Непоколебимый защитник древних врат.", art:"warden", faction:"Порядок" },
  { id:"mire-troll", name:"Болотный исполин", kind:"creature", rarity:"common", cost:4, attack:5, health:5, description:"Медлительный, но сокрушительный монстр.", art:"troll", faction:"Дикая чаща" },
  { id:"frost-witch", name:"Ведьма ледяного круга", kind:"creature", rarity:"rare", cost:5, attack:3, health:5, description:"Сковывает волю врагов дыханием зимы.", art:"witch", faction:"Север" },
  { id:"bone-caller", name:"Зовущий кости", kind:"creature", rarity:"rare", cost:3, attack:3, health:2, description:"Некромант, слышащий шёпот подземелий.", art:"necromancer", faction:"Тень" },
  { id:"sun-angel", name:"Ангел последнего рассвета", kind:"creature", rarity:"epic", cost:6, attack:5, health:7, description:"Свет его крыльев возвращает надежду.", art:"angel", faction:"Свет" },
  { id:"void-orb", name:"Сфера разлома", kind:"spell", rarity:"rare", cost:2, attack:3, health:0, description:"Наносит 3 урона герою противника.", art:"orb", faction:"Хаос" },
  { id:"meteor", name:"Падение звезды", kind:"spell", rarity:"epic", cost:5, attack:5, health:0, description:"Наносит 5 урона вражескому герою.", art:"meteor", faction:"Хаос" },
  { id:"healing", name:"Свет древнего источника", kind:"spell", rarity:"common", cost:2, attack:0, health:4, description:"Восстанавливает 4 здоровья герою.", art:"heal", faction:"Свет" },
  { id:"night-hunter", name:"Ночной охотник", kind:"creature", rarity:"common", cost:2, attack:3, health:2, description:"Быстрый хищник сумеречных лесов.", art:"hunter", faction:"Тень" },
  { id:"stone-colossus", name:"Колосс забытых королей", kind:"creature", rarity:"legendary", cost:8, attack:8, health:9, description:"Каменный титан, переживший падение империй.", art:"colossus", faction:"Порядок" },

  // ── Пепел ──────────────────────────────────────────────────────────────
  { id:"ash-cultist", name:"Пепельный культист", kind:"creature", rarity:"common", cost:2, attack:2, health:2, description:"Шепчет имена павшим в огне.", art:"cultist", faction:"Пепел" },
  { id:"cinder-hound", name:"Угольная гончая", kind:"creature", rarity:"common", cost:1, attack:3, health:1, description:"Быстрая, голодная, обжигает.", art:"hound", faction:"Пепел" },
  { id:"smoke-wraith", name:"Дымный призрак", kind:"creature", rarity:"rare", cost:4, attack:3, health:4, description:"Скрывается в дыму пожарищ.", art:"smokewraith", faction:"Пепел" },

  // ── Дикая чаща ─────────────────────────────────────────────────────────
  { id:"bog-lurker", name:"Трясинный скрытень", kind:"creature", rarity:"common", cost:3, attack:4, health:2, description:"Утаскивает неосторожных в ил.", art:"lurker", faction:"Дикая чаща" },
  { id:"spore-mother", name:"Мать-споронос", kind:"creature", rarity:"rare", cost:5, attack:3, health:6, description:"Дышит спорами, отравляя воздух.", art:"spore", faction:"Дикая чаща" },

  // ── Север ──────────────────────────────────────────────────────────────
  { id:"ice-witch", name:"Ведьма-стужа", kind:"creature", rarity:"rare", cost:4, attack:3, health:4, description:"Замораживает кровь одним словом.", art:"icewitch", faction:"Север" },
  { id:"rune-wolf", name:"Рунический волк", kind:"creature", rarity:"common", cost:3, attack:4, health:3, description:"Покрыт светящимися рунами.", art:"runewolf", faction:"Север" },
  { id:"frost-giant", name:"Ледяной великан", kind:"creature", rarity:"legendary", cost:7, attack:8, health:8, description:"Дышит стужей веков.", art:"giant", faction:"Север" },
  { id:"frost-nova", name:"Ледяная новая", kind:"spell", rarity:"rare", cost:4, attack:4, health:0, description:"Наносит 4 урона вражескому герою.", art:"nova", faction:"Север" },

  // ── Тень ───────────────────────────────────────────────────────────────
  { id:"bone-armor", name:"Костяной латник", kind:"creature", rarity:"common", cost:3, attack:2, health:5, description:"Собран из тел павших воинов.", art:"bonearmor", faction:"Тень" },
  { id:"crypt-titan", name:"Титан склепа", kind:"creature", rarity:"legendary", cost:7, attack:7, health:8, description:"Пробуждается от стука сердец.", art:"crypttitan", faction:"Тень" },

  // ── Луна ───────────────────────────────────────────────────────────────
  { id:"silver-archer", name:"Серебряный лучник", kind:"creature", rarity:"common", cost:2, attack:3, health:2, description:"Попадает в сердце с первой стрелы.", art:"archer", faction:"Луна" },
  { id:"moon-priestess", name:"Жрица Лунной Завесы", kind:"creature", rarity:"epic", cost:5, attack:4, health:6, description:"Слышит шёпот самой Луны.", art:"moonpriest", faction:"Луна" },

  // ── Пустота ────────────────────────────────────────────────────────────
  { id:"void-seer", name:"Провидец Пустоты", kind:"creature", rarity:"epic", cost:5, attack:4, health:5, description:"Видит концы всех нитей.", art:"seer", faction:"Пустота" },
  { id:"void-horror", name:"Ужас Пустоты", kind:"creature", rarity:"legendary", cost:9, attack:10, health:9, description:"За краем реальности ждёт.", art:"horror", faction:"Пустота" },
  { id:"void-bolt", name:"Разломный залп", kind:"spell", rarity:"epic", cost:6, attack:6, health:0, description:"Наносит 6 урона вражескому герою.", art:"voidbolt", faction:"Пустота" },
  { id:"lightning-spear", name:"Громовое копьё", kind:"spell", rarity:"common", cost:1, attack:2, health:0, description:"Наносит 2 урона вражескому герою.", art:"lightning", faction:"Хаос" },
];