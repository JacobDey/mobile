import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList, SafeAreaView, Alert } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { userAPI } from '../../src/services/api';
import { CardDTO } from '../../src/types/game';
import CardDetailModal from '../../components/shared/CardDetailModal';
import { ThemedText } from '../../components/shared/ThemedText';
import { ThemedView } from '../../components/shared/ThemedView';

const PACK_COST = 300;

export default function OpenPack() {
  const { loggedIn } = useAuth();

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isOpening, setIsOpening] = useState<boolean>(false);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [userCredits, setUserCredits] = useState<number>(0);
  const [cards, setCards] = useState<CardDTO[]>([]);
  const [selectedCard, setSelectedCard] = useState<CardDTO | null>(null);

  const canAfford = useMemo(() => userCredits >= PACK_COST, [userCredits]);

  const fetchUserCredits = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await userAPI.getProfile();
      const profile = response.data;
      setUserCredits(profile?.credits ?? 0);
    } catch (e: any) {
      setError('Failed to load user data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loggedIn) fetchUserCredits();
  }, [loggedIn, fetchUserCredits]);

  const addCardsToCollection = useCallback(async (cardIds: string[]) => {
    try {
      await userAPI.addCards(cardIds);
    } catch (e: any) {
      setError('Cards obtained but failed to add to collection. Please check your connection.');
    }
  }, []);

  const openBoosterPack = useCallback(async () => {
    if (!loggedIn) {
      setError('Please login to open booster packs');
      return;
    }

    if (!canAfford) {
      setError(`Not enough credits. You need ${PACK_COST} credits to open a pack.`);
      return;
    }

    setIsOpening(true);
    setError(null);
    try {
      const response = await userAPI.openBoosterPack();
      const newCards: CardDTO[] = response.data || [];
      // Server charges credits; optimistically update UI
      setUserCredits((c) => Math.max(0, c - PACK_COST));
      setCards(newCards);

      // Simulate reveal delay like web
      setTimeout(() => {
        setIsRevealed(true);
        addCardsToCollection(newCards.map((c) => c.id));
      }, 1200);
    } catch (e: any) {
      setError('Failed to open booster pack. Please try again.');
      setIsOpening(false);
    }
  }, [addCardsToCollection, canAfford, loggedIn]);

  const resetPack = useCallback(() => {
    setIsOpening(false);
    setIsRevealed(false);
    setCards([]);
    fetchUserCredits();
  }, [fetchUserCredits]);

  if (!loggedIn) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.locked}>🔒 Login to open packs.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>Booster Pack</ThemedText>
          <View style={[styles.creditsBadge, { borderColor: canAfford ? '#4361EE' : '#FF5A5A' }]}>
            <Text style={[styles.creditsText, { color: canAfford ? '#4CC9F0' : '#FF5A5A' }]}>💎 {userCredits}</Text>
          </View>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {!isOpening ? (
          <View style={styles.packArea}>
            <TouchableOpacity
              activeOpacity={canAfford ? 0.7 : 1}
              style={[styles.packCard, { opacity: canAfford ? 1 : 0.6 }]}
              onPress={canAfford ? openBoosterPack : undefined}
            >
              <Text style={styles.packLogo}>🃏</Text>
              <Text style={styles.packLabel}>Triple Siege</Text>
              <Text style={[styles.ctaText, { color: canAfford ? '#f8f9fa' : '#ff6b6b' }]}>
                {canAfford ? 'Tap to Open' : 'Need more credits!'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={!canAfford || isLoading}
              style={[styles.openButton, !canAfford && styles.openButtonDisabled]}
              onPress={openBoosterPack}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.openButtonText}>
                  {canAfford ? 'Open Pack (300)' : `Need ${Math.max(0, PACK_COST - userCredits)}`}
                </Text>
              )}
            </TouchableOpacity>

            {!canAfford && (
              <Text style={styles.helperText}>Play more games to earn credits!</Text>
            )}
          </View>
        ) : (
          <View style={styles.resultsArea}>
            {!isRevealed ? (
              <View style={styles.revealingArea}>
                <ActivityIndicator size="large" color="#4CC9F0" />
                <Text style={styles.revealingText}>Opening...</Text>
              </View>
            ) : (
              <>
                <FlatList
                  data={cards}
                  keyExtractor={(c) => c.id}
                  numColumns={2}
                  columnWrapperStyle={{ gap: 12 }}
                  contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.cardSlot} onPress={() => setSelectedCard(item)}>
                      <Text style={styles.cardName} numberOfLines={2}>{item.name}</Text>
                      <Text style={styles.cardMeta}>Power: {item.power} • Tier {item.tier}</Text>
                    </TouchableOpacity>
                  )}
                />
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={[styles.secondaryButton]} onPress={resetPack} disabled={userCredits < PACK_COST}>
                    <Text style={styles.secondaryButtonText}>
                      {userCredits >= PACK_COST ? 'Open Another Pack' : 'Need More Credits'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.creditsRemaining}>Credits remaining: {userCredits}</Text>
              </>
            )}
          </View>
        )}

        <CardDetailModal visible={!!selectedCard} card={selectedCard} onClose={() => setSelectedCard(null)} />
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locked: {
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    textShadowColor: 'rgba(67, 97, 238, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  creditsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  creditsText: {
    fontWeight: '700',
    fontSize: 16,
  },
  errorText: {
    color: '#FF5A5A',
    marginBottom: 8,
  },
  packArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  packCard: {
    width: 240,
    height: 360,
    borderRadius: 16,
    backgroundColor: '#16213e',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#4361ee',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  packLogo: {
    fontSize: 56,
    marginBottom: 12,
  },
  packLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4cc9f0',
  },
  ctaText: {
    marginTop: 16,
    fontWeight: 'bold',
  },
  openButton: {
    backgroundColor: '#4361ee',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 28,
  },
  openButtonDisabled: {
    backgroundColor: '#6c757d',
  },
  openButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  helperText: {
    marginTop: 8,
    color: '#e0e0e0',
  },
  resultsArea: {
    flex: 1,
    paddingTop: 8,
  },
  revealingArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  revealingText: {
    color: '#e0e0e0',
  },
  cardSlot: {
    flex: 1,
    minHeight: 120,
    marginVertical: 8,
    marginHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#333a',
    padding: 12,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4cc9f0',
    marginBottom: 4,
  },
  cardMeta: {
    color: '#e0e0e0',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  secondaryButton: {
    backgroundColor: '#4cc9f0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
  },
  secondaryButtonText: {
    color: '#0b132b',
    fontWeight: '700',
  },
  creditsRemaining: {
    textAlign: 'center',
    marginBottom: 8,
    color: '#e0e0e0',
  },
});