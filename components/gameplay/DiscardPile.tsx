import { Text, TouchableOpacity, StyleSheet, Alert, Modal, View, ScrollView } from "react-native";
import { getDeckTileSize } from "@/src/utils/responsive";
import { useState } from "react";

interface DiscardPileProps {
  cardCount: number;
  isPlayer: boolean;
  cards?: string[];
}

export default function DiscardPile({ cardCount = 0, isPlayer = true, cards = [] }: DiscardPileProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    Alert.alert("Discard Pile", `${isPlayer ? "Your" : "Opponent's"} discard pile has ${cardCount} cards`);
  };

  const handleLongPress = () => {
    setModalVisible(true);
  };

  // Use actual card names, or show empty message if no cards
  const cardsToShow = cards.length > 0 ? cards : [];

  return (
    <>
      <TouchableOpacity 
        style={styles.discardPile} 
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={500}
      >
        <Text style={styles.discardText}>DISCARD</Text>
        <Text style={styles.cardCount}>{cardCount}</Text>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{isPlayer ? "Your" : "Opponent's"} Discard Pile</Text>
            <ScrollView style={styles.cardList}>
              {cardsToShow.length > 0 ? (
                cardsToShow.map((card, index) => (
                  <Text key={index} style={styles.cardItem}>{card}</Text>
                ))
              ) : (
                <Text style={styles.emptyMessage}>No cards in discard pile</Text>
              )}
            </ScrollView>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  discardPile: {
    ...getDeckTileSize(),
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#888",
    justifyContent: "center",
    alignItems: "center",
    margin: 4,
  },
  discardText: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#111827",
    borderRadius: 10,
    padding: 20,
    margin: 20,
    maxHeight: "80%",
    width: "80%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
    color: "#fff",
  },
  cardList: {
    maxHeight: 300,
  },
  cardItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
    color: "#e5e7eb",
  },
  closeButton: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    alignItems: "center",
  },
  closeButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  emptyMessage: {
    textAlign: "center",
    color: "#9CA3AF",
    padding: 10,
  },
}); 