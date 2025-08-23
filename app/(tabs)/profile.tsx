import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/context/AuthContext";
import { apiClient, userAPI } from "../../src/services/api";
import { MatchStatus, CardDTO } from "../../src/types/game";
import CardDetailModal from "../../components/shared/CardDetailModal";
import { ThemedView } from "../../components/shared/ThemedView";
import { ThemedText } from "../../components/shared/ThemedText";

type DeckDTO = {
  id: string;
  owner: string;
  name: string;
  icon?: string;
  cardList: Record<string, number>;
};

type MatchHistoryItem = {
  id: string;
  player1: string;
  player2: string;
  status: MatchStatus | string;
  createdAt: string;
  turn: number;
};

type UserProfileDTO = {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  gems: number;
  credits: number;
  cards: Record<string, number>;
  decks: DeckDTO[];
  selectedDeck?: DeckDTO | null;
  matchesHistory: MatchHistoryItem[];
};

type Stats = {
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
};

type TabKey = "cards" | "matches" | "decks";

export default function Profile() {
  const { loggedIn, signOut } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabKey>("cards");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfileDTO | null>(null);
  const [stats, setStats] = useState<Stats>({ wins: 0, losses: 0, draws: 0, winRate: 0 });

  const [cardDetails, setCardDetails] = useState<CardDTO[]>([]);
  const [selectedCard, setSelectedCard] = useState<CardDTO | null>(null);

  const avatarLetter = useMemo(
    () => (profile?.username ? profile.username.charAt(0).toUpperCase() : "?"),
    [profile?.username]
  );

  const calculateMatchStats = useCallback((matches: MatchHistoryItem[], username: string) => {
    let wins = 0, losses = 0, draws = 0;
    matches.forEach((m) => {
      const isP1 = m.player1 === username;
      if (m.status === "PLAYER1_WIN") wins += isP1 ? 1 : 0;
      else if (m.status === "PLAYER2_WIN") wins += isP1 ? 0 : 1;
      else if (m.status === "DRAW") draws += 1;
      else if (m.status === "PLAYER1_WIN") losses += isP1 ? 0 : 1;
      else if (m.status === "PLAYER2_WIN") losses += isP1 ? 1 : 0;
    });
    const total = matches.length;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
    setStats({ wins, losses, draws, winRate });
  }, []);

  const fetchCardDetails = useCallback(async (cardIds: string[]) => {
    if (!cardIds.length) {
      setCardDetails([]);
      return;
    }
    try {
      const res = await apiClient.post<CardDTO[]>("/card/cardByIds", cardIds);
      setCardDetails(res.data || []);
    } catch (e: any) {
      console.error("Failed to fetch card details", e);
      // keep UI usable even if this fails
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userAPI.getProfile();
      const p: UserProfileDTO = res.data;
      setProfile(p);
      if (p?.matchesHistory?.length) {
        calculateMatchStats(p.matchesHistory, p.username);
      } else {
        setStats({ wins: 0, losses: 0, draws: 0, winRate: 0 });
      }
      if (p?.cards && Object.keys(p.cards).length > 0) {
        fetchCardDetails(Object.keys(p.cards));
      } else {
        setCardDetails([]);
      }
    } catch (e: any) {
      console.error("Failed to load profile", e);
      setError("Failed to load profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [calculateMatchStats, fetchCardDetails]);

  useEffect(() => {
    if (loggedIn) fetchProfile();
  }, [loggedIn, fetchProfile]);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => signOut(),
      },
    ]);
  };

  const getOpponentName = (m: MatchHistoryItem) => {
    if (!profile) return "";
    return profile.username === m.player1 ? m.player2 : m.player1;
  };

  const getMatchBadge = (m: MatchHistoryItem) => {
    if (!profile) return { label: "Unknown", color: "#6c757d" };
    const isP1 = profile.username === m.player1;
    if (m.status === "PLAYER1_WIN") return isP1 ? { label: "Win", color: "#28a745" } : { label: "Loss", color: "#dc3545" };
    if (m.status === "PLAYER2_WIN") return isP1 ? { label: "Loss", color: "#dc3545" } : { label: "Win", color: "#28a745" };
    if (m.status === "DRAW") return { label: "Draw", color: "#ffc107" };
    if (m.status === "PLAYING") return { label: "In Progress", color: "#17a2b8" };
    return { label: "Unknown", color: "#6c757d" };
  };

  if (!loggedIn) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={{ fontSize: 16 }}>🔒 Login to view your profile.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <ThemedText type="title" style={styles.title}>Profile</ThemedText>
          <Pressable style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        {loading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {/* Profile card */}
        {profile && (
          <View style={styles.profileCard}>
            <View style={styles.profileLeft}>
              <View style={styles.avatar}>
                <Text style={styles.avatarLetter}>{avatarLetter}</Text>
              </View>
              <View>
                <Text style={styles.username}>{profile.username}</Text>
              </View>
            </View>

            <View style={styles.profileRight}>
              <View style={[styles.creditsBadge]}>
                <Text style={styles.creditsText}>💎 {profile.credits}</Text>
              </View>
              {/* Optional admin-only action (mobile has no admin screen; omit or adapt) */}
            </View>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { borderColor: "#28a745" }]}>
            <Text style={[styles.statValue, { color: "#28a745" }]}>{stats.wins}</Text>
            <Text style={styles.statLabel}>Wins</Text>
          </View>
          <View style={[styles.statBox, { borderColor: "#dc3545" }]}>
            <Text style={[styles.statValue, { color: "#dc3545" }]}>{stats.losses}</Text>
            <Text style={styles.statLabel}>Losses</Text>
          </View>
          <View style={[styles.statBox, { borderColor: "#ffc107" }]}>
            <Text style={[styles.statValue, { color: "#ffc107" }]}>{stats.draws}</Text>
            <Text style={styles.statLabel}>Draws</Text>
          </View>
          <View style={[styles.statBox, { borderColor: "#6c757d" }]}>
            <Text style={styles.statValue}>{stats.winRate}%</Text>
            <Text style={styles.statLabel}>Win Rate</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabRow}>
          {(["cards", "matches", "decks"] as TabKey[]).map((k) => (
            <Pressable
              key={k}
              style={[styles.tabBtn, activeTab === k && styles.tabBtnActive]}
              onPress={() => setActiveTab(k)}
            >
              <Text style={[styles.tabText, activeTab === k && styles.tabTextActive]}>
                {k === "cards" ? "Cards" : k === "matches" ? "Matches" : "My Decks"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Tab content */}
        <View style={styles.tabContentContainer}>
          {activeTab === "cards" && (
            <View style={{ flex: 1 }}>
              {cardDetails.length === 0 ? (
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyText}>
                    You don't have any cards yet. Open a booster pack!
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={cardDetails}
                  keyExtractor={(c) => c.id}
                  numColumns={2}
                  columnWrapperStyle={styles.cardRowStyle}
                  contentContainerStyle={styles.tabContent}
                  renderItem={({ item }) => (
                    <Pressable style={styles.tabCard} onPress={() => setSelectedCard(item)}>
                      <Text style={styles.tabCardTitle} numberOfLines={2}>{item.name}</Text>
                      <Text style={styles.tabCardSubtitle}>Power: {item.power} • Tier {item.tier}</Text>
                      {!!profile?.cards?.[item.id] && profile.cards[item.id] > 1 && (
                        <View style={styles.tabBadge}>
                          <Text style={styles.tabBadgeText}>x{profile.cards[item.id]}</Text>
                        </View>
                      )}
                    </Pressable>
                  )}
                />
              )}
            </View>
          )}

          {activeTab === "matches" && (
            <View style={{ flex: 1 }}>
              {!profile?.matchesHistory?.length ? (
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyText}>
                    No matches played yet. Go play your first match!
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={profile.matchesHistory}
                  keyExtractor={(m) => m.id}
                  contentContainerStyle={styles.tabContent}
                  renderItem={({ item: m }) => {
                    const b = getMatchBadge(m);
                    return (
                      <View style={styles.tabCard}>
                        <View style={styles.matchCardContent}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.tabCardTitle}>
                              {new Date(m.createdAt).toLocaleDateString()}
                            </Text>
                            <Text style={styles.tabCardSubtitle}>vs {getOpponentName(m)}</Text>
                          </View>
                          <View style={styles.matchCardRight}>
                            <View style={[styles.tabBadge, { borderColor: b.color, backgroundColor: `${b.color}20` }]}>
                              <Text style={[styles.tabBadgeText, { color: b.color }]}>{b.label}</Text>
                            </View>
                            <Text style={styles.tabCardMeta}>Turns: {m.turn}</Text>
                          </View>
                        </View>
                      </View>
                    );
                  }}
                />
              )}
            </View>
          )}

          {activeTab === "decks" && (
            <View style={{ flex: 1 }}>
              {!profile?.decks?.length ? (
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyText}>You haven't created any decks yet.</Text>
                </View>
              ) : (
                <FlatList
                  data={profile.decks}
                  keyExtractor={(d) => d.id}
                  contentContainerStyle={styles.tabContent}
                  renderItem={({ item }) => {
                    const isSelected = profile?.selectedDeck?.id === item.id;
                    const totalCards = Object.values(item.cardList || {}).reduce((a, b) => a + b, 0);
                    return (
                      <View style={[styles.tabCard, isSelected && styles.tabCardSelected]}>
                        <View style={styles.deckCardContent}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.tabCardTitle}>{item.name || "Untitled Deck"}</Text>
                            <Text style={styles.tabCardSubtitle}>{totalCards} cards</Text>
                          </View>
                          {isSelected && (
                            <View style={[styles.tabBadge, { borderColor: "#28a745", backgroundColor: "#28a74520" }]}>
                              <Text style={[styles.tabBadgeText, { color: "#28a745" }]}>Selected</Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.deckCardActions}>
                          <Pressable
                            style={styles.tabActionButton}
                            onPress={() => router.push({ pathname: "/deckBuilder", params: { deckId: item.id } })}
                          >
                            <Text style={styles.tabActionButtonText}>View Deck</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  }}
                />
              )}
            </View>
          )}
        </View>

        <CardDetailModal
          visible={!!selectedCard}
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
        />
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    textShadowColor: "rgba(67, 97, 238, 0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  logoutBtn: {
    backgroundColor: "#ff4444",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: { color: "#fff", fontWeight: "700" },
  errorText: { color: "#FF5A5A", marginTop: 8 },

  profileCard: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.2)",
    borderWidth: 1,
    borderColor: "#333a",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  profileLeft: { flexDirection: "row", gap: 12, alignItems: "center" },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#4361EE",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: { color: "#fff", fontSize: 28, fontWeight: "800" },
  username: { fontSize: 18, fontWeight: "700", color: "#fff" },
  memberSince: { color: "#ddd", marginTop: 2 },
  profileRight: { alignItems: "flex-end", justifyContent: "space-between" },
  creditsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#4361EE",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  creditsText: { fontWeight: "700", fontSize: 16, color: "#4CC9F0" },

  statsRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  statBox: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.15)",
  },
  statValue: { fontSize: 18, fontWeight: "800", color: "#fff" },
  statLabel: { color: "#ddd", marginTop: 2 },

  tabRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#2b2b3d",
  },
  tabBtnActive: { backgroundColor: "#4361EE" },
  tabText: { color: "#bbb", fontWeight: "700" },
  tabTextActive: { color: "#fff" },
  reloadButton: {
    marginLeft: "auto",
    backgroundColor: "#e8f0fe",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  reloadText: { color: "#1a73e8", fontWeight: "600" },

  // Common empty state
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
  },
  emptyText: { color: "#ccc" },

  // Unified tab content styles
  tabContentContainer: {
    flex: 1,
    marginTop: 16,
  },
  tabContent: {
    paddingBottom: 16,
  },
  cardRowStyle: {
    gap: 12,
    paddingHorizontal: 0,
  },

  // Unified card styles for all tabs
  tabCard: {
    backgroundColor: "rgba(0,0,0,0.25)",
    borderWidth: 1,
    borderColor: "#333a",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    position: "relative",
  },
  tabCardSelected: {
    borderColor: "#28a745",
    borderWidth: 1.5,
  },
  tabCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4cc9f0",
    marginBottom: 4,
  },
  tabCardSubtitle: {
    color: "#e0e0e0",
    fontSize: 14,
  },
  tabCardMeta: {
    color: "#bbb",
    fontSize: 12,
    marginTop: 2,
  },

  // Unified badge styles
  tabBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "#6c757d",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#6c757d",
  },
  tabBadgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },

  // Unified action button styles
  tabActionButton: {
    backgroundColor: "#4cc9f0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 24,
  },
  tabActionButtonText: {
    color: "#0b132b",
    fontWeight: "700",
  },

  // Tab-specific content layouts
  matchCardContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  matchCardRight: {
    alignItems: "flex-end",
  },
  deckCardContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  deckCardActions: {
    flexDirection: "row",
    gap: 8,
  },

  // For cards tab - make cards flex to fill space in 2-column layout
  cardSlot: {
    flex: 1,
    minHeight: 120,
    marginHorizontal: 0,
  },
});