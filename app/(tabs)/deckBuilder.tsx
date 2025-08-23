import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useAuth } from "../../src/context/AuthContext";
import { apiClient, gameAPI } from "../../src/services/api";
import { useLocalSearchParams } from 'expo-router';

/**
 * Deck object returned by GET /users/deck
 */
interface DeckResponse {
  id: string;
  owner: string;
  name: string;
  icon?: string;
  cardList: Record<string, number>; // { cardId: count }
}

/**
 * Minimal card meta for mapping id -> name (fetched from GET /cards)
 */
interface CardMeta {
  id: string;
  name: string;
}

export default function DeckBuilder() {
  const { loggedIn } = useAuth();
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();

  /* -------------------- state -------------------- */
  const [deck, setDeck] = useState<DeckResponse | null>(null);
  const [cardNameMap, setCardNameMap] = useState<Record<string, string>>({});
  const [userCards, setUserCards] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* -------------------- helpers -------------------- */
  const fetchDeckAndCards = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch deck, user's collection, and full card list concurrently
      const [deckRes, userCardRes, cardsRes] = await Promise.all([
        deckId ? apiClient.get<DeckResponse>(`/decks/${deckId}`) : apiClient.get<DeckResponse>('/users/deck'),
        apiClient.get<Record<string, number>>('/users/card'),
        gameAPI.getCards(),
      ]);

      setDeck(deckRes.data);
      setUserCards(userCardRes.data || {});

      // Build id -> name map
      const names: Record<string, string> = {};
      (cardsRes.data as CardMeta[]).forEach((c) => {
        names[c.id] = c.name;
      });
      setCardNameMap(names);
    } catch (e) {
      console.error('Failed to fetch deck', e);
      setError('Failed to load deck – please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loggedIn && deckId) {
      fetchDeckAndCards();
    }
  }, [deckId, loggedIn]);

  const removeCard = async (cardId: string) => {
    if (!deck) return;
    try {
      await apiClient.delete(`/decks/removeDeck/${deck.id}/${cardId}`);
      // Optimistically update local state
      setDeck((prev) => {
        if (!prev) return prev;
        const updated = { ...prev.cardList };
        const newCount = (updated[cardId] || 0) - 1;
        if (newCount <= 0) {
          delete updated[cardId];
        } else {
          updated[cardId] = newCount;
        }
        return { ...prev, cardList: updated };
      });
    } catch (e) {
      console.error('Failed to remove card', e);
      setError('Failed to remove card.');
    }
  };

  const addCard = async (cardId: string) => {
    if (!deck) return;
    const deckCount = deck.cardList[cardId] || 0;
    const owned = userCards[cardId] || 0;
    const available = Math.max(0, owned - deckCount);
    if (available <= 0) return; // nothing to add

    try {
      await apiClient.put(`/decks/addDeck/${deck.id}/${cardId}`);
      // Optimistically update deck state
      setDeck((prev) => {
        if (!prev) return prev;
        const updated = { ...prev.cardList };
        updated[cardId] = (updated[cardId] || 0) + 1;
        return { ...prev, cardList: updated };
      });
    } catch (e) {
      console.error('Failed to add card', e);
      setError('Failed to add card.');
    }
  };

  const getAvailableCount = (cardId: string) => {
    const owned = userCards[cardId] || 0;
    const inDeck = deck?.cardList[cardId] || 0;
    return Math.max(0, owned - inDeck);
  };

  /* -------------------- UI guards -------------------- */
  if (!loggedIn) {
    return <Text style={styles.center}>🔒 Login to view the deck builder.</Text>;
  }

  /* -------------------- render -------------------- */
  return (
    <View style={styles.root}>
      {/* LEFT – Deck list */}
      <View style={styles.leftColumn}>
        {/* Top controls */}
        <Pressable style={styles.loadButton} onPress={fetchDeckAndCards} disabled={loading}>
          <Text style={styles.loadButtonText}>{deckId ? 'Load This Deck' : 'Load My Deck'}</Text>
        </Pressable>

        {loading && <ActivityIndicator size="small" style={styles.loading} />}
        {error && <Text style={[styles.center, styles.error]}>{error}</Text>}

        {deck && (
          <ScrollView>
            <Text style={styles.deckTitle}>{deck.name || 'My Deck'}</Text>
            {Object.keys(deck.cardList).length > 0 ? (
              Object.entries(deck.cardList).map(([cardId, count]) => (
                <Pressable
                  key={cardId}
                  style={styles.cardRowButton}
                  onPress={() => removeCard(cardId)}
                >
                  <Text style={styles.cardRowText}>{`${count}x ${cardNameMap[cardId] ?? cardId}`}</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.center}>This deck has no cards yet.</Text>
            )}
          </ScrollView>
        )}
      </View>

      {/* RIGHT – User collection minus cards currently in deck */}
      <View style={styles.rightColumn}>
        <ScrollView>
          <Text style={styles.deckTitle}>My Collection</Text>
          {Object.keys(userCards).length === 0 ? (
            <Text style={styles.center}>No cards found in your collection.</Text>
          ) : (
            // Show only cards the user owns; subtract deck usage
            Object.keys(userCards)
              .sort((a, b) => (cardNameMap[a] || a).localeCompare(cardNameMap[b] || b))
              .map((cardId) => {
                const available = getAvailableCount(cardId);
                const disabled = available <= 0;
                return (
                  <Pressable
                    key={`col-${cardId}`}
                    style={[styles.cardRowButton, disabled && styles.disabledRow]}
                    onPress={() => !disabled && addCard(cardId)}
                    disabled={disabled}
                  >
                    <Text style={[styles.cardRowText, disabled && styles.disabledText]}>
                      {`${available}x ${cardNameMap[cardId] ?? cardId}`}
                    </Text>
                  </Pressable>
                );
              })
          )}
        </ScrollView>
      </View>
    </View>
  );
}

/* -------------------- styles -------------------- */
const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#0b1220',
  },
  leftColumn: {
    flex: 1,
    padding: 12,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: '#1f2937',
  },
  rightColumn: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 8,
    borderRadius: 4,
    marginBottom: 12,
  },
  loadButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '600',
  },
  loading: {
    marginVertical: 8,
  },
  center: {
    textAlign: 'center',
    marginTop: 12,
    color: '#e5e7eb',
  },
  error: {
    color: '#fca5a5',
  },
  deckTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#e5e7eb',
  },
  cardRowButton: {
    paddingVertical: 6,
  },
  cardRowText: {
    fontSize: 16,
    color: '#cbd5e1',
  },
  disabledRow: {
    opacity: 0.5,
  },
  disabledText: {
    color: '#64748b',
  },
  placeholderText: {
    color: '#9CA3AF',
  },
});
