import { ScrollView, View, StyleSheet, Text } from "react-native";
import { getHandCardSize } from "@/src/utils/responsive";
import CardInHand from "./CardInHand";
import { CardDTO } from "../../src/types/game";

interface PlayerHandComponentProps {
  playerHand?: CardDTO[];
  onCardPress?: (cardId: string) => void;
  onCardLongPress?: (card: CardDTO) => void;
  canPlayCard?: boolean;
  selectedCardId?: string | null;
}

export default function PlayerHandComponent({ 
  playerHand, 
  onCardPress, 
  onCardLongPress,
  canPlayCard = true,
  selectedCardId
}: PlayerHandComponentProps) {
  // Use provided player hand or show empty state
  const cardsToShow = playerHand || [];

  const handleCardPress = (cardId: string) => {
    if (onCardPress && canPlayCard) {
      onCardPress(cardId);
    } else {
      console.log(`Pressed card: ${cardId} (${canPlayCard ? 'can play' : 'cannot play'})`);
    }
  };

  // Show empty state if no cards
  if (cardsToShow.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyHandContainer}>
          <Text style={styles.emptyHandText}>No cards in hand</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.handContainer}>
        <View style={styles.handRow}>
          {cardsToShow.map((card, index) => (
            <CardInHand 
              key={`${card.uid}-${index}`} 
              card={card}
              onPress={() => handleCardPress(card.uid)}
              onLongPress={() => onCardLongPress?.(card)}
              isSelected={selectedCardId === card.uid}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: Math.max(getHandCardSize().height + 20, 100),
    backgroundColor: 'transparent',
  },
  handContainer: {
    flex: 1,
    paddingHorizontal: 10,
  },
  handRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  emptyHandContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyHandText: {
    fontSize: 16,
    color: '#cbd5e1',
    fontStyle: 'italic',
  },
}); 