import { Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { getDeckTileSize } from "@/src/utils/responsive";

interface DeckProps {
  cardCount: number;
  isPlayer: boolean;
}

export default function Deck({ cardCount = 20, isPlayer = true }: DeckProps) {
  const handlePress = () => {
    Alert.alert("Deck", `${isPlayer ? "Your" : "Opponent's"} deck has ${cardCount} cards`);
  };

  return (
    <TouchableOpacity style={styles.deck} onPress={handlePress}>
      <Text style={styles.deckText}>DECK</Text>
      <Text style={styles.cardCount}>{cardCount}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  deck: {
    ...getDeckTileSize(),
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#888",
    justifyContent: "center",
    alignItems: "center",
    margin: 4,
  },
  deckText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#eee",
    textAlign: "center",
  },
  cardCount: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#ddd",
    marginTop: 4,
  },
}); 