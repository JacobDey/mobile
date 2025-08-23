import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../../src/context/AuthContext";
import { apiClient } from "../../src/services/api";

type DeckDTO = {
  id: string;
  owner: string;
  name: string;
  icon?: string;
  cardList: Record<string, number>;
};

export default function DecksScreen() {
  const { loggedIn } = useAuth();
  const router = useRouter();

  const [decks, setDecks] = useState<DeckDTO[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!loggedIn) return;
    setLoading(true);
    setError(null);
    try {
      const [allDecksRes, selectedDeckRes] = await Promise.all([
        apiClient.get<DeckDTO[]>("/users/allDeck"),
        apiClient.get<DeckDTO>("/users/deck"),
      ]);
      setDecks(allDecksRes.data || []);
      setSelectedDeckId(selectedDeckRes.data?.id ?? null);
    } catch (e: any) {
      console.error("Failed to load decks", e);
      setError(e?.message ?? "Failed to load decks");
    } finally {
      setLoading(false);
    }
  }, [loggedIn]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSelect = useCallback(
    async (deckId: string) => {
      if (selectingId) return;
      setSelectingId(deckId);
      try {
        await apiClient.put(`/users/selectDeck/${deckId}`);
        setSelectedDeckId(deckId);
      } catch (e) {
        console.error("Failed to select deck", e);
      } finally {
        setSelectingId(null);
      }
    },
    [selectingId]
  );

  const renderItem = useCallback(
    ({ item }: { item: DeckDTO }) => {
      const isSelected = item.id === selectedDeckId;
      const totalCards = Object.values(item.cardList || {}).reduce((a, b) => a + b, 0);

      return (
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.deckName}>{item.name || "Untitled Deck"}</Text>
            <Text style={styles.cardCount}>{totalCards} cards</Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              style={[styles.button, styles.editButton]}
              onPress={() =>
                router.push({ pathname: "/deckBuilder", params: { deckId: item.id } })
              }
            >
              <Text style={styles.buttonText}>Edit</Text>
            </Pressable>

            <Pressable
              style={[styles.button, isSelected ? styles.selectedButton : styles.selectButton]}
              onPress={() => handleSelect(item.id)}
              disabled={selectingId === item.id}
            >
              <Text style={styles.buttonText}>
                {isSelected ? "☑ Selected" : "☐ Select"}
              </Text>
            </Pressable>
          </View>
        </View>
      );
    },
    [handleSelect, router, selectedDeckId, selectingId]
  );

  if (!loggedIn) {
    return <Text style={styles.center}>🔒 Login to view your decks.</Text>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.title}>🃏 Your Decks</Text>
        <Pressable style={styles.reloadButton} onPress={fetchData} disabled={loading}>
          <Text style={styles.reloadText}>{loading ? "Loading..." : "Reload"}</Text>
        </Pressable>
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
      {loading && decks.length === 0 ? (
        <ActivityIndicator style={{ marginTop: 16 }} />
      ) : (
        <FlatList
          data={decks}
          keyExtractor={(d) => d.id}
          renderItem={renderItem}
          contentContainerStyle={decks.length === 0 ? styles.emptyContainer : undefined}
          ListEmptyComponent={<Text style={styles.emptyText}>No decks yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#0b1220' },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: "700", color: '#e5e7eb' },
  reloadButton: {
    backgroundColor: "#1f2937",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  reloadText: { color: "#93c5fd", fontWeight: "600" },
  errorText: { color: "#fca5a5", marginBottom: 8 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#334155",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#111827",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  deckName: { fontSize: 16, fontWeight: "600", color: '#e5e7eb' },
  cardCount: { color: "#9CA3AF" },
  actionsRow: { flexDirection: "row", gap: 8 },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  editButton: { backgroundColor: "#2563eb" },
  selectButton: { backgroundColor: "#22c55e" },
  selectedButton: { backgroundColor: "#16a34a" },
  buttonText: { color: "#fff", fontWeight: "600" },
  center: { textAlign: "center", marginTop: 12, color: '#e5e7eb' },
  emptyContainer: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
  emptyText: { color: "#9CA3AF" },
});