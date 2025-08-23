import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { getHandCardSize, moderateScale } from "@/src/utils/responsive";
import { CardDTO, Colour } from "../../src/types/game";

interface CardInHandProps {
  card: CardDTO;
  onPress?: () => void;
  onLongPress?: () => void;
  isSelected?: boolean;
}

export default function CardInHand({ 
  card,
  onPress,
  onLongPress,
  isSelected = false
}: CardInHandProps) {
  const { width, height } = getHandCardSize();
  return (
    <TouchableOpacity 
      style={[
        styles.card,
        { width, height, backgroundColor: getCardColor(card.colour) },
        isSelected && styles.selectedCard
      ]}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
    >
      <Text style={styles.cardText}>{card.name}</Text>
      <Text style={styles.powerText}>Power: {card.power}</Text>
      {isSelected && <Text style={styles.selectedText}>✓</Text>}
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
  card: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    justifyContent: "space-between",
    alignItems: "center",
    margin: 4,
    padding: 6,
  },
  selectedCard: {
    borderWidth: 3,
    borderColor: "#007AFF",
    backgroundColor: "#E3F2FD",
  },
  cardText: {
    fontSize: 11,
    textAlign: "center",
    color: "#223",
    flex: 1,
    textAlignVertical: "center",
  },
  powerText: {
    fontSize: 9,
    color: "#445",
    fontWeight: "500",
  },
  selectedText: {
    position: "absolute",
    top: 2,
    right: 2,
    fontSize: 12,
    color: "#007AFF",
    fontWeight: "bold",
  },
}); 