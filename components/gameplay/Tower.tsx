import { Text, View, StyleSheet } from "react-native";
import { getCardSlotSize } from "@/src/utils/responsive";
import CardSlot from "./CardSlot";
import { CardDTO } from "../../src/types/game";

interface TowerProps {
  towerIndex: number;
  onCardPlayed?: (towerIndex: number, slotIndex: number, cardId?: string) => void;
  onCardLongPress?: (card: CardDTO) => void;
  playerCards?: (CardDTO | null)[];
  opponentCards?: (CardDTO | null)[];
  isCardSelected?: boolean;
}

export default function Tower({ 
  towerIndex = 0, 
  onCardPlayed,
  onCardLongPress,
  playerCards = [],
  opponentCards = [],
  isCardSelected = false
}: TowerProps) {
  // Ensure we have 4 slots for each side
  const actualPlayerCards = playerCards.length === 4 ? playerCards : [null, null, null, null];
  const actualOpponentCards = opponentCards.length === 4 ? opponentCards : [null, null, null, null];
  
  // Calculate power for each side
  const playerPower = actualPlayerCards.reduce((total, card) => total + (card?.power || 0), 0);
  const opponentPower = actualOpponentCards.reduce((total, card) => total + (card?.power || 0), 0);
  
  return (
    <View style={styles.tower}>
      {/* Opponent's cards area */}
      <View style={styles.cardArea}>
        <View style={styles.cardRow}>
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={0}
            playerSide="opponent"
            card={actualOpponentCards[0] || undefined}
            isEmpty={!actualOpponentCards[0]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
          />
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={1}
            playerSide="opponent"
            card={actualOpponentCards[1] || undefined}
            isEmpty={!actualOpponentCards[1]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
          />
        </View>
        <View style={styles.cardRow}>
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={2}
            playerSide="opponent"
            card={actualOpponentCards[2] || undefined}
            isEmpty={!actualOpponentCards[2]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
          />
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={3}
            playerSide="opponent"
            card={actualOpponentCards[3] || undefined}
            isEmpty={!actualOpponentCards[3]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
          />
        </View>
      </View>
      
      {/* power display */}
      <View style={styles.power}>
        <Text style={styles.powerText}>Power: {playerPower} vs {opponentPower}</Text>
      </View>
      
      {/* Player's cards area */}
      <View style={styles.cardArea}>
        <View style={styles.cardRow}>
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={0}
            playerSide="player"
            card={actualPlayerCards[0] || undefined}
            isEmpty={!actualPlayerCards[0]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
            isHighlighted={isCardSelected}
          />
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={1}
            playerSide="player"
            card={actualPlayerCards[1] || undefined}
            isEmpty={!actualPlayerCards[1]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
            isHighlighted={isCardSelected}
          />
        </View>
        <View style={styles.cardRow}>
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={2}
            playerSide="player"
            card={actualPlayerCards[2] || undefined}
            isEmpty={!actualPlayerCards[2]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
            isHighlighted={isCardSelected}
          />
          <CardSlot 
            towerIndex={towerIndex}
            slotIndex={3}
            playerSide="player"
            card={actualPlayerCards[3] || undefined}
            isEmpty={!actualPlayerCards[3]}
            onCardPlayed={onCardPlayed}
            onCardLongPress={onCardLongPress}
            isHighlighted={isCardSelected}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tower: {
    width: getCardSlotSize().width * 2.2, // Uses your 0.2 allowance
    padding: Math.max(2, Math.floor(getCardSlotSize().width * 0.03)),
    borderWidth: 1,
    margin: Math.max(1, Math.floor(getCardSlotSize().width * 0.02)),
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 10,
    borderColor: "#334155",
    alignItems: "center",
  },
  towerTitle: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#e5e7eb",
  },
  cardArea: {
    alignItems: "center",
    marginVertical: 4,
  },
  areaLabel: {
    fontSize: 10,
    color: "#9CA3AF",
    marginBottom: 4,
  },
  cardRow: {
    flexDirection: "row",
    justifyContent: "center",
  },
  power: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 6,
    padding: 6,
    marginVertical: 8,
    alignItems: "center",
  },
  victoryPointsText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#e5e7eb",
  },
  powerText: {
    fontSize: 9,
    color: "#cbd5e1",
  },
}); 