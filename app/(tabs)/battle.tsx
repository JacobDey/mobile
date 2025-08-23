import { Button, Text, View, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, ActivityIndicator, StatusBar } from "react-native";
import { Colors } from "@/src/constants/Colors";
import { getCardSlotSize } from "@/src/utils/responsive";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useEffect, useRef, useCallback } from "react";
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/context/AuthContext";
import { useGame } from "../../src/hooks/useGame";
import Tower from "../../components/gameplay/Tower";
import PlayerHandComponent from "../../components/gameplay/PlayerHandComponent";
import Deck from "../../components/gameplay/Deck";
import DiscardPile from "../../components/gameplay/DiscardPile";
import BattleOptionsMenu from "../../components/gameplay/BattleOptionsMenu";
import CardDetailModal from "../../components/shared/CardDetailModal";
import MatchResultModal from "../../components/shared/MatchResultModal";
import BattleLog from "../../components/shared/BattleLog";
import { CardDTO } from "../../src/types/game";

export default function Battle() {
  // 1. Read route params
  const params = useLocalSearchParams();
  const matchId = params.matchId as string;
  const matchData = params.matchData as string;
  const isAIMatch = params.isAIMatch === 'true';
  const playerPosition = params.playerPosition as string;

  const { loggedIn, username } = useAuth();
  const { 
    currentMatch, 
    isInGame, 
    isLoading, 
    startMatch, 
    joinExistingMatch,
    playCard, 
    endTurn, 
    isPlayerTurn, 
    canPlayCard,
    leaveMatch
  } = useGame();
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [isPlayingCard, setIsPlayingCard] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedCardForModal, setSelectedCardForModal] = useState<CardDTO | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [isScreenActive, setIsScreenActive] = useState(true);
  const lastProcessedMatchId = useRef<string | null>(null);

  // Track when this screen becomes active/inactive
  useFocusEffect(
    useCallback(() => {
      console.log('⚔️ Battle screen focused');
      setIsScreenActive(true);
      return () => {
        console.log('⚔️ Battle screen unfocused');
        setIsScreenActive(false);
        setShowResultModal(false); // Hide modal when leaving battle screen
      };
    }, [])
  );

  // 2. On mount/focus: Handle match initialization based on route params
  // Only attempt to (re)join a match when this screen is currently focused.
  useEffect(() => {
    if (!isScreenActive) {
      return;
    }

    if (loggedIn && username && !isInGame && !isLoading && !currentMatch) {
      console.log('⚔️ Battle screen initialized with params:', {
        matchId,
        isAIMatch,
        playerPosition,
        matchData: matchData ? 'present' : 'none'
      });

      // 2a. If matchId exists, call joinExistingMatch instead of startMatch
      if (matchId) {
        console.log('⚔️ Joining existing match:', matchId);
        handleJoinExistingMatch(matchId);
      } else {
        console.log('⚔️ No matchId provided - user should navigate from match browser');
        // Don't auto-create a brand-new AI match when currentMatch is null
        // User should navigate from match browser or create match from main menu
      }
    }
  }, [loggedIn, username, isInGame, isLoading, currentMatch, matchId, isScreenActive]);

  // Check if match has ended and show result modal (only when screen is active)
  useEffect(() => {
    const isMatchCompleted = currentMatch && 
      (currentMatch.status === 'PLAYER1_WIN' || 
       currentMatch.status === 'PLAYER2_WIN' || 
       currentMatch.status === 'DRAW');

    console.log('⚔️ Match completion check:', {
      isScreenActive,
      matchId: currentMatch?.id || 'none',
      status: currentMatch?.status || 'none',
      isMatchCompleted,
      lastProcessedId: lastProcessedMatchId.current,
      showResultModal
    });

    // Only show modal if:
    // 1. Screen is active (user is on battle screen)
    // 2. Match is completed
    // 3. We haven't already processed this match completion
    if (isScreenActive && isMatchCompleted && currentMatch.id !== lastProcessedMatchId.current) {
      console.log('🎭 Showing result modal for completed match:', currentMatch.id);
      lastProcessedMatchId.current = currentMatch.id;
      setShowResultModal(true);
    } else if (!isMatchCompleted) {
      // Reset tracking when match is no longer completed (new match started)
      lastProcessedMatchId.current = null;
    }
  }, [currentMatch?.status, currentMatch?.id, isScreenActive]);

  // Handle joining an existing match
  const handleJoinExistingMatch = async (matchId: string) => {
    try {
      await joinExistingMatch(matchId);
    } catch (error) {
      console.error('Failed to join existing match:', error);
      Alert.alert('Error', 'Failed to join match. Please try again.');
    }
  };

  // Handle starting a new match (fallback for when no matchId is provided)
  const handleStartMatch = async () => {
    try {
      await startMatch(); // This will create a real AI match
    } catch (error) {
      console.error('Failed to start match:', error);
      Alert.alert('Error', 'Failed to start match. Please try again.');
    }
  };

  // Handle card selection from hand
  const handleCardSelected = (cardId: string) => {
    if (!canPlayCard) return;
    
    // If the same card is selected again, cancel selection
    if (selectedCard === cardId) {
      setSelectedCard(null);
      console.log('Card selection cancelled');
      return;
    }
    
    setSelectedCard(cardId);
    console.log(`Selected card: ${cardId}`);
  };

  // Handle card long press to show modal
  const handleCardLongPress = (card: CardDTO) => {
    setSelectedCardForModal(card);
    setIsModalVisible(true);
  };

  // Handle modal close
  const handleModalClose = () => {
    setIsModalVisible(false);
    setSelectedCardForModal(null);
  };

  // Handle card played on slot
  const handleCardPlayed = async (towerIndex: number, slotIndex: number, cardId?: string) => {
    const cardToPlay = cardId || selectedCard;
    if (!cardToPlay || !canPlayCard || isPlayingCard) return;
    
    setIsPlayingCard(true);
    try {
      await playCard(cardToPlay, towerIndex + 1, slotIndex); // Tower IDs are 1-based in backend
      setSelectedCard(null);
    } catch (error) {
      console.error('Failed to play card:', error);
      Alert.alert('Error', 'Failed to play card. Please try again.');
    } finally {
      setIsPlayingCard(false);
    }
  };

  // Handle end turn
  const handleEndTurn = async () => {
    if (!isPlayerTurn) return;
    
    try {
      await endTurn();
    } catch (error) {
      console.error('Failed to end turn:', error);
      Alert.alert('Error', 'Failed to end turn. Please try again.');
    }
  };

  const goToLogin = () => router.push("/login");

  if (!loggedIn) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>🛡️ Please log in to battle</Text>
          <Button title="🔓 Login" onPress={goToLogin} />
        </View>
      </SafeAreaView>
    );
  }

  // Show loading state while initializing match
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>🎮 Initializing match...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show message if no match is active
  if (!currentMatch) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>🎯 No active match</Text>
          <Text style={styles.loginText}>Please navigate from the match browser or create a new match.</Text>
          <Button title="🔄 Start New Match" onPress={handleStartMatch} />
        </View>
      </SafeAreaView>
    );
  }

  // 3. UI tweaks for HUMAN play: Show waiting overlay when not player's turn
  const isHumanMatch = currentMatch.matchType === 'HUMAN_VS_HUMAN';
  const showWaitingOverlay = isHumanMatch && (!currentMatch.player2 || currentMatch.status === 'WAITING');

  const handleResultModalClose = () => {
    setShowResultModal(false);
    // Clean up match state completely so stale matches are not restored
    leaveMatch();
  };

  return (
    
    <SafeAreaView style={styles.container}>
      <StatusBar hidden={true} />
      {/* Settings Icon - Top Right */}
      <View style={styles.topBar}>
        <TouchableOpacity 
          style={styles.settingsButton}
          onPress={() => setShowOptionsMenu(true)}
        >
          <Ionicons name="settings-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.gameContainer}>
        
        {/* Opponent Area */}
        <View style={styles.opponentArea}>
          <View style={styles.opponentControls}>
            <Deck cardCount={currentMatch.opponentDeckNumber} isPlayer={false} />
            <Text style={styles.opponentInfo}>
              {/* Display correct opponent name for HUMAN matches */}
              {isHumanMatch ? (currentMatch.player1 === username ? currentMatch.player2 : currentMatch.player1) : "AI_1"}{"\n"}
              Hand: {currentMatch.opponentHandNumber} cards{"\n"}
            </Text>
            <DiscardPile cardCount={currentMatch.opponentDiscard.length} isPlayer={false} cards={currentMatch.opponentDiscard.map(card => card.name)} />
          </View>
        </View>

        {/* Game Board - Three Towers */}
        <View style={styles.gameBoard}>
          <View style={styles.towersContainer}>
            {currentMatch.towers.map((tower, index) => (
              <Tower 
                key={tower.id}
                towerIndex={index}
                playerCards={tower.player1Slots}
                opponentCards={tower.player2Slots}
                onCardPlayed={handleCardPlayed}
                onCardLongPress={handleCardLongPress}
                isCardSelected={!!selectedCard && !isPlayingCard}
              />
            ))}
          </View>
        </View>

        <View style={styles.logContainer}>
          <BattleLog />
        </View>

        {/* Player Area */}
        <View style={styles.playerArea}>
          <View style={styles.playerControls}>
            <Deck cardCount={currentMatch.playerDeckSize} isPlayer={true} />
            <Text style={styles.playerInfo}>
              {isPlayerTurn ? `Your Turn: ${currentMatch.turn}` : `Opponents Turn: ${currentMatch.turn}`}
            </Text>
            <DiscardPile cardCount={currentMatch.playerDiscard.length} isPlayer={true} cards={currentMatch.playerDiscard.map(card => card.name)} />
            <TouchableOpacity 
              style={[styles.endTurnButton, !isPlayerTurn && styles.endTurnButtonDisabled]} 
              onPress={handleEndTurn}
              disabled={!isPlayerTurn}
            >
              <Text style={styles.endTurnText}>END</Text>
              <Text style={styles.endTurnText}>TURN</Text>
            </TouchableOpacity>
          </View>
        </View>

      {/* Player Hand */}
      <View style={styles.playerHandContainer}>
        <PlayerHandComponent 
          playerHand={currentMatch.playerHand}
          onCardPress={handleCardSelected}
          onCardLongPress={handleCardLongPress}
          canPlayCard={canPlayCard && !isPlayingCard}
          selectedCardId={selectedCard} // Pass selected card for visual feedback
        />
      </View>

      </View>
      {/* 3. Waiting overlay for HUMAN play */}
      {showWaitingOverlay && (
        <View style={styles.waitingOverlay}>
          <View style={styles.waitingContent}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.waitingText}>Waiting for opponent to join...</Text>
          </View>
        </View>
      )}

      {/* Options Menu */}
      <BattleOptionsMenu 
        visible={showOptionsMenu}
        onClose={() => setShowOptionsMenu(false)}
      />

      {/* Card Detail Modal */}
      <CardDetailModal
        visible={isModalVisible}
        card={selectedCardForModal}
        onClose={handleModalClose}
      />

      {/* Match Result Modal */}
      <MatchResultModal
        visible={showResultModal}
        match={currentMatch}
        username={username}
        onClose={handleResultModalClose}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b1220",
  },
  gameContainer: {
    flex: 1,
    flexDirection: "column",
  },
  opponentArea: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderBottomWidth: 1,
    borderBottomColor: "#1f2937",
  },
  opponentControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  gameBoard: {
    backgroundColor: "rgba(255,255,255,0.03)",
    flexShrink: 0,  // don’t shrink to share space
    flexGrow: 0,
  },
  towersContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  logContainer: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderTopWidth: 1,
    borderTopColor: "#1f2937",
  },
  playerArea: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderTopWidth: 1,
    borderTopColor: "#1f2937",
  },
  playerControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  playerInfo: {
    textAlign: "center",
    fontSize: 14,
    color: "#e5e7eb",
  },
  playerHandContainer: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderTopWidth: 1,
    borderTopColor: "#1f2937",
  },
  opponentInfo: {
    textAlign: "center",
    fontSize: 14,
    color: "#e5e7eb",
  },
  topBar: {
    position: "absolute",
    top: 50,
    right: 15,
    padding: 10,
    zIndex: 10,
  },
  settingsButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 20,
  },
  endTurnButton: {
    width: 60,
    height: 80,
    backgroundColor: "#ef4444",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#991b1b",
    justifyContent: "center",
    alignItems: "center",
    margin: 4,
  },
  loginContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loginText: {
    fontSize: 18,
    textAlign: "center",
  },
  endTurnButtonDisabled: {
    backgroundColor: "#374151",
    borderColor: "#4b5563",
  },
  endTurnText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  selectionHint: {
    backgroundColor: '#E3F2FD',
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  selectionText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  // 3. Waiting overlay styles for HUMAN play
  waitingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  waitingContent: {
    backgroundColor: '#0f172a',
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  waitingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e5e7eb',
    marginTop: 15,
    textAlign: 'center',
  },
});