import type { CardData } from "../game/types";

interface Props {
  card: CardData;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  compact?: boolean;
}

// Карта — переиспользуемый UI-компонент. Данные приходят через props.
export default function CardView({ card, selected = false, disabled = false, onClick, compact = false }: Props) {
  return (
    <button
      className={`game-card rarity-${card.rarity} art-${card.art} ${selected ? "selected" : ""} ${disabled ? "disabled" : ""} ${compact ? "compact" : ""}`}
      onClick={onClick}
      disabled={disabled}
      title={`${card.name} — ${card.description}`}
      type="button"
    >
      <span className="card-cost">{card.cost}</span>
      <span className="card-art"><span className="art-symbol">{symbol(card.art)}</span><span className="art-glow" /></span>
      <span className="card-name">{card.name}</span>
      <span className="card-faction">{card.faction}</span>
      <span className="card-description">{card.description}</span>
      <span className="card-stats"><b>⚔ {card.attack}</b><b>♥ {card.kind === "spell" ? "—" : card.health}</b></span>
      <span className="card-rarity">{rarityName(card.rarity)}</span>
    </button>
  );
}

function symbol(art: string) {
  const symbols: Record<string, string> = {
    dragon:"♨", wraith:"☽", warden:"♜", troll:"♟", witch:"❄", necromancer:"☠",
    angel:"✧", orb:"◉", meteor:"✦", heal:"✧", hunter:"⌁", colossus:"♜"
  };
  return symbols[art] || "✦";
}
function rarityName(rarity: CardData["rarity"]) {
  return ({ common:"ОБЫЧНАЯ", rare:"РЕДКАЯ", epic:"ЭПИЧЕСКАЯ", legendary:"ЛЕГЕНДАРНАЯ" })[rarity];
}
