import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { getCardSlotSize } from "@/src/utils/responsive";
import CardOnTower from "./CardOnTower";
import { CardDTO, Colour } from "../../src/types/game";

interface CardSlotProps {
  towerIndex: number;
  slotIndex: number;
  playerSide: 'player' | 'opponent';
  card?: CardDTO;
  onCardPlayed?: (towerIndex: number, slotIndex: number, cardId?: string) => void;
  onCardLongPress?: (card: CardDTO) => void;
  isEmpty?: boolean;
  isHighlighted?: boolean; // Add highlighting when a card is selected
}

export default function CardSlot({
  
  towerIndex,
  slotIndex,
  playerSide,
  card,
  onCardPlayed,
  onCardLongPress,
  isEmpty = true,
  isHighlighted = false
}: CardSlotProps) {
  const handlePress = () => {
    // Allow playing when:
    // 1) It's the player's side AND
    // 2) Either the slot is empty or the player has a card selected (isHighlighted)
    if (onCardPlayed && playerSide === 'player' && (isEmpty || isHighlighted)) {
      console.log(`Slot pressed: Tower ${towerIndex}, Slot ${slotIndex}, Side: ${playerSide}`);
      onCardPlayed(towerIndex, slotIndex);
    }
  };

  // If there's a card in this slot, render CardOnTower
  if (card && !isEmpty) {
    return (
      <CardOnTower
        card={card}
        onLongPress={() => onCardLongPress?.(card)}
        onPress={handlePress}
      />
    );
  }

  // Otherwise, render empty slot
  return (
    <TouchableOpacity
      style={[
        styles.emptySlot,
        playerSide === 'player' ? styles.playerSlot : styles.opponentSlot,
        isHighlighted && playerSide === 'player' && styles.highlightedSlot
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
      // Alternate look for the opponent slots
      // activeOpacity={playerSide === 'player' ? 0.7 : 1}
      // disabled={playerSide === 'opponent'}
    >
      <Text style={styles.emptySlotText}>+</Text>
      <Text style={styles.slotInfo}>
        {slotIndex}
      </Text>
    </TouchableOpacity>
  );
}

// Helper function to get card color based on colour property
function getCardColor(colour?: Colour): string {
  const colorName = colour?.name?.toLowerCase();
  switch (colorName) {
    case 'red':
      return '#ffcccc';
    case 'green':
      return '#ccffcc';
    case 'blue':
      return '#ccccff';
    case 'yellow':
      return '#ffffcc';
    case 'purple':
      return '#e6ccff';
    default:
      return '#f0f0f0';
  }
}

const styles = StyleSheet.create({
  emptySlot: {
    width: getCardSlotSize().width,
    height: getCardSlotSize().height,
    borderRadius: 6,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  playerSlot: {
    borderColor: '#4CC9F0',
    backgroundColor: 'rgba(76,201,240,0.08)',
  },
  opponentSlot: {
    borderColor: '#FF6B6B',
    backgroundColor: 'rgba(255,107,107,0.08)',
  },
  highlightedSlot: {
    borderColor: '#007AFF',
    borderWidth: 3,
    backgroundColor: 'rgba(0,122,255,0.15)',
    borderStyle: 'solid',
  },
  emptySlotText: {
    fontSize: 18,
    color: '#999',
    fontWeight: 'bold',
  },
  slotInfo: {
    fontSize: 8,
    color: '#bbb',
    position: 'absolute',
    bottom: 2,
    right: 3,
  },
}); 