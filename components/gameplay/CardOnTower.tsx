import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { CardDTO, Colour } from "../../src/types/game";

interface CardOnTowerProps {
  card: CardDTO;
  onLongPress?: () => void;
  onPress?: () => void; // Handle regular tap (e.g., to play on top of this card)
}

export default function CardOnTower({ 
  card,
  onLongPress,
  onPress
}: CardOnTowerProps) {
  return (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: getCardColor(card.colour) }]}
      onLongPress={onLongPress}
      onPress={onPress}
      delayLongPress={500}
      // Disable regular press when no handler provided so UX stays unchanged elsewhere
      disabled={!onPress && !onLongPress}
    >
      <Text style={styles.cardName} numberOfLines={2}>
        {card.name}
      </Text>
      <View style={styles.powerContainer}>
        <Text style={styles.powerText}>{card.power}</Text>
      </View>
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
    width: 50,
    height: 50,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ccc",
    justifyContent: "space-between",
    alignItems: "center",
    margin: 2,
    padding: 4,
  },
  cardName: {
    fontSize: 8,
    textAlign: "center",
    color: "#333",
    fontWeight: "500",
    flex: 1,
    textAlignVertical: "center",
  },
  powerContainer: {
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: "center",
  },
  powerText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#333",
  },
}); 