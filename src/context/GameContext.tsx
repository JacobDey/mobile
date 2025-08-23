import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { MatchDTO, CardDTO, Tower, MatchStatus, GamePhase, MatchType } from '../types/game';
import { gameService } from '../services/gameService';
import { websocketService, WebSocketState, GAME_MESSAGE_TYPES } from '../services/websocketService';
import { useAuth } from './AuthContext';
import { deleteItem } from '../utils/secureStore';
import { GAME_CONSTANTS } from '../constants/gameConstants';
import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';

// 1. Define the context interface
interface GameContextData {
  // Current match state
  currentMatch: MatchDTO | null;
  isInGame: boolean;
  isLoading: boolean;
  isOpponentDisconnected: boolean;
  // Battle log
  battleLog: string[];
  
  // WebSocket state
  wsState: WebSocketState;
  
  // Game actions
  startMatch: (opponentId?: string, matchType?: MatchType, password?: string) => Promise<void>;
  joinExistingMatch: (matchId: string, password?: string) => Promise<void>;
  startTurn: () => Promise<void>;
  playCard: (cardId: string, towerId: number, slotIndex: number) => Promise<void>;
  endTurn: () => Promise<void>;
  leaveMatch: () => void;
  
  // WebSocket actions
  connectToGame: (matchId: string) => Promise<void>;
  disconnectFromGame: () => void;
  clearBattleLog: () => void;
  
  // State updates (for when we add WebSocket later)
  updateGameState: (newState: Partial<MatchDTO>) => void;
  updatePlayerHand: (newHand: CardDTO[]) => void;
  updateTowers: (newTowers: Tower[]) => void;
  
  // Helper getters
  isPlayerTurn: boolean;
  canPlayCard: boolean;
  playerScore: number;
  opponentScore: number;
}

// 2. Create the context
export const GameContext = createContext<GameContextData>(null!);

// 3. Create the GameProvider component
export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { username, isAuthenticated, isLoading: authLoading } = useAuth();

  const [currentMatch, setCurrentMatch] = useState<MatchDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [wsState, setWsState] = useState<WebSocketState>(websocketService.getState());
  const [isOpponentDisconnected, setIsOpponentDisconnected] = useState(false);
  const [opponentTimeoutId, setOpponentTimeoutId] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [turnStartTime, setTurnStartTime] = useState<number | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  
  // Use ref to track current username and avoid stale closures
  const currentUsernameRef = useRef<string | null>(username);
  
  // Keep the ref in sync with the current username
  useEffect(() => {
    currentUsernameRef.current = username;
  }, [username]);

  // 4. WebSocket connection management
  useEffect(() => {
    // Subscribe to WebSocket state changes
    const unsubscribe = websocketService.onStateChange((newState) => {
      setWsState(newState);
    });

    // Set up message handlers for game events
    const unsubscribeHandlers = setupMessageHandlers();

    return () => {
      unsubscribe();
      unsubscribeHandlers();
    };
  }, []);

  // 4.5. Match rejoin disabled – deliberately skip restoring previous match.
  // (We no longer persist currentMatchId, so nothing to restore.)

  // 5. Set up WebSocket message handlers
  const setupMessageHandlers = useCallback(() => {
    const unsubscribers: (() => void)[] = [];

    // Use the shared helper that orients data from the perspective of the logged-in user

    // Match updates (main game state updates from server)
    unsubscribers.push(
      websocketService.subscribe(GAME_MESSAGE_TYPES.MATCH_UPDATE, (message) => {
        console.log('🔄 WebSocket Match Update:', {
          matchId: message.data?.id,
          status: message.data?.status,
          currentTurnPlayer: message.data?.currentTurnPlayer,
          currentPhase: message.data?.currentPhase,
          turn: message.data?.turn,
          isMyTurn: message.data?.currentTurnPlayer === currentUsernameRef.current
        });
        
        if (message.data) {
          // Map server data to mobile format
          const matchData = mapServerDataToMobileFormat(message.data);
          console.log('🎮 Setting match data:', {
            id: matchData.id,
            status: matchData.status,
            currentTurnPlayer: matchData.currentTurnPlayer,
            handSize: matchData.playerHand.length,
            deckSize: matchData.playerDeckSize
          });
          setCurrentMatch(matchData);
          
          // Automatically start turn if it's BEGIN phase and player's turn
          // Use the ref to get the current username value
          if (
            matchData.currentTurnPlayer === currentUsernameRef.current &&
            matchData.currentPhase === 'BEGIN'
          ) {
            console.log('🚀 Auto-starting turn for:', currentUsernameRef.current);
            startTurnById(matchData.id);
          }
          

        }
      })
    );

    // Match messages (ability messages and notifications)
    unsubscribers.push(
      websocketService.subscribe(GAME_MESSAGE_TYPES.MATCH_MESSAGES, (message) => {
        // Normalize perspective so messages read from the current player's POV
        const text = typeof message.data === 'string' ? message.data : JSON.stringify(message.data);
        const player1Username = (currentMatch?.player1) || '';
        const player2Username = (currentMatch?.player2) || '';
        const me = currentUsernameRef.current || '';

        const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const amP1 = player1Username && me ? player1Username === me : false;
        let normalized = text
          .replace(/\b[Pp]layer\s*1\b/g, amP1 ? 'You' : 'Opponent')
          .replace(/\b[Pp]layer\s*2\b/g, amP1 ? 'Opponent' : 'You');
        if (player1Username) {
          normalized = normalized.replace(new RegExp(`\\b${escapeRegExp(player1Username)}\\b`, 'g'), amP1 ? 'You' : 'Opponent');
        }
        if (player2Username) {
          normalized = normalized.replace(new RegExp(`\\b${escapeRegExp(player2Username)}\\b`, 'g'), amP1 ? 'Opponent' : 'You');
        }

        setBattleLog(prev => {
          const next = [...prev, normalized];
          return next.slice(-200);
        });
        console.log('Received match message:', normalized);
      })
    );

    // Opponent disconnect/reconnect handling
    unsubscribers.push(
      websocketService.subscribe(GAME_MESSAGE_TYPES.OPPONENT_DISCONNECTED, (message) => {
        console.log('Opponent disconnected:', message.data);
        setIsOpponentDisconnected(true);
        Alert.alert('Opponent Disconnected', 'Your opponent has disconnected from the game.');
      })
    );

    unsubscribers.push(
      websocketService.subscribe(GAME_MESSAGE_TYPES.OPPONENT_RECONNECTED, (message) => {
        console.log('Opponent reconnected:', message.data);
        setIsOpponentDisconnected(false);
        Alert.alert('Opponent Reconnected', 'Your opponent has reconnected to the game.');
      })
    );

    // Error handling
    unsubscribers.push(
      websocketService.subscribe(GAME_MESSAGE_TYPES.ERROR, (message) => {
        console.error('Game error received:', message.data);
        // Handle game errors (could show toast notification, etc.)
      })
    );

    // Return cleanup function
    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, []);

  // 6. WebSocket connection methods
  const connectToGame = async (matchId: string) => {
    try {
      await websocketService.connect(matchId);
      console.log('Connected to game WebSocket');
    } catch (error) {
      console.error('Failed to connect to game WebSocket:', error);
      throw error;
    }
  };

  const disconnectFromGame = () => {
    websocketService.disconnect(true);
    console.log('Disconnected from game WebSocket');
  };

  // Removed createDummyMatch - now using real API data

  // 7. Data mapping function to transform server data to mobile app format
  const mapServerDataToMobileFormat = (serverData: any): MatchDTO => {
    // Prefer explicit usernames from DTO; fall back to empty strings
    const player1Username: string = serverData.player1 || '';
    const player2Username: string = serverData.player2 || '';
    const isPlayer1 = player1Username === currentUsernameRef.current;

    // Ensure towers have the correct structure and orient them from the current player’s perspective
    const normalizeSlots = (slots: any): (CardDTO | null)[] => {
      const result: (CardDTO | null)[] = [null, null, null, null];
      if (Array.isArray(slots)) {
        for (let i = 0; i < Math.min(slots.length, 4); i += 1) {
          result[i] = slots[i] ?? null;
        }
      }
      return result;
    };

    const towers = (serverData.towers || []).map((tower: any) => {
      const rawP1 = tower.player1Slots ?? tower.player1Cards;
      const rawP2 = tower.player2Slots ?? tower.player2Cards;
      return {
        id: tower.id,
        player1Slots: isPlayer1 ? normalizeSlots(rawP1) : normalizeSlots(rawP2),
        player2Slots: isPlayer1 ? normalizeSlots(rawP2) : normalizeSlots(rawP1)
      };
    });

    const matchType: MatchType = serverData.matchType || (player2Username === 'AI_1' ? 'HUMAN_VS_AI' : 'HUMAN_VS_HUMAN');
    const opponentName = isPlayer1 ? (player2Username || '') : (player1Username || '');

    // New server sends username directly; keep legacy mapping as fallback
    const currentTurnPlayerUsername =
      serverData.currentTurnPlayer === 'player1' ? player1Username :
      serverData.currentTurnPlayer === 'player2' ? player2Username :
      (serverData.currentTurnPlayer || '');

    // Handle both new (playerX/opponentX) and legacy (player1X/player2X) shapes
    const playerScore = typeof serverData.playerScore === 'number'
      ? serverData.playerScore
      : (isPlayer1 ? (serverData.player1Score || 0) : (serverData.player2Score || 0));

    const playerHand = Array.isArray(serverData.playerHand)
      ? serverData.playerHand
      : (isPlayer1 ? (Array.isArray(serverData.player1Hand) ? serverData.player1Hand : [])
                   : (Array.isArray(serverData.player2Hand) ? serverData.player2Hand : []));

    const playerDeckSize = typeof serverData.playerDeckSize === 'number'
      ? serverData.playerDeckSize
      : (isPlayer1
          ? ((serverData.player1Deck && Array.isArray(serverData.player1Deck)) ? serverData.player1Deck.length : 0)
          : ((serverData.player2Deck && Array.isArray(serverData.player2Deck)) ? serverData.player2Deck.length : 0));

    const playerDiscard = Array.isArray(serverData.playerDiscard)
      ? serverData.playerDiscard
      : (isPlayer1 ? (Array.isArray(serverData.player1Discard) ? serverData.player1Discard : [])
                   : (Array.isArray(serverData.player2Discard) ? serverData.player2Discard : []));

    const opponentScore = typeof serverData.opponentScore === 'number'
      ? serverData.opponentScore
      : (isPlayer1 ? (serverData.player2Score || 0) : (serverData.player1Score || 0));

    const opponentHandNumber = typeof serverData.opponentHandNumber === 'number'
      ? serverData.opponentHandNumber
      : (isPlayer1
          ? ((serverData.player2Hand && Array.isArray(serverData.player2Hand)) ? serverData.player2Hand.length : 0)
          : ((serverData.player1Hand && Array.isArray(serverData.player1Hand)) ? serverData.player1Hand.length : 0));

    const opponentDeckNumber = typeof serverData.opponentDeckNumber === 'number'
      ? serverData.opponentDeckNumber
      : (isPlayer1
          ? ((serverData.player2Deck && Array.isArray(serverData.player2Deck)) ? serverData.player2Deck.length : 0)
          : ((serverData.player1Deck && Array.isArray(serverData.player1Deck)) ? serverData.player1Deck.length : 0));

    const opponentDiscard = Array.isArray(serverData.opponentDiscard)
      ? serverData.opponentDiscard
      : (isPlayer1 ? (Array.isArray(serverData.player2Discard) ? serverData.player2Discard : [])
                   : (Array.isArray(serverData.player1Discard) ? serverData.player1Discard : []));

    return {
      id: serverData.id,
      turn: serverData.turn || 0,
      currentTurnPlayer: currentTurnPlayerUsername,
      status: serverData.status || 'PLAYING',
      currentPhase: serverData.currentPhase || 'MAIN',
      cardPlayedThisTurn: serverData.cardPlayedThisTurn || 0,
      towers,
      player1: player1Username,
      player2: player2Username,
      matchType,
      playerScore,
      playerHand,
      playerDeckSize,
      playerDiscard,
      opponentScore,
      opponentHandNumber,
      opponentDeckNumber,
      opponentDiscard,
    };
  };

  // 8. Game actions
  const startMatch = async (opponentId?: string, matchType: MatchType = 'HUMAN_VS_AI', password?: string) => {
    if (!username) {
      console.error('Cannot start match: username is null');
      throw new Error('User not properly authenticated');
    }
    
    console.log('Starting match for user:', username, 'type:', matchType);
    setIsLoading(true);
    try {
      let response;
      
      if (matchType === 'HUMAN_VS_AI') {
        // Create an AI match using the real API
        response = await gameService.createAIMatch('hard');
      } else {
        // Create a HUMAN match using the real API
        response = await gameService.createMatch('HUMAN_VS_HUMAN', password);
      }
      
      if (!response.success) {
        throw new Error(response.message || `Failed to create ${matchType} match`);
      }
      
      const serverData = response.data;
      console.log(`${matchType} match created:`, serverData);
      
      // Map server data to mobile app format
      const matchData = mapServerDataToMobileFormat(serverData);
      
      // Set the match data from the server
      setCurrentMatch(matchData);
      
      // Connect to WebSocket for this match
      await connectToGame(matchData.id);
      
      // Rejoin feature disabled – do not persist matchId
    } catch (error) {
      console.error('Failed to start match:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // This is what gets hit every time you join a match from the match browser
  const joinExistingMatch = async (matchId: string, password?: string) => {
    if (!username) {
      console.error('Cannot join match: username is null');
      throw new Error('User not properly authenticated');
    }
    
    console.log('Joining existing match:', matchId);
    setIsLoading(true);
    try {
      // ------------------------------------------------------------
      // 1. Fetch current match state first to see if we are already
      //    one of the players. This avoids the creator duplicating
      //    himself when the match is still WAITING and also removes
      //    the extra round-trip for AI matches.
      // ------------------------------------------------------------
      const preview = await gameService.getMatchState(matchId);
      if (preview.success) {
        const serverData = preview.data;
        if (serverData.player1 === username || serverData.player2 === username) {
          console.log('🔄 Re-joining match I am already part of – skipping /join');
          const matchData = mapServerDataToMobileFormat(serverData);
          setCurrentMatch(matchData);
          await connectToGame(matchData.id);
          return; // done
        }
      }
      // ------------------------------------------------------------
      // 2. Not already in match – try to join as player2 (WAITING)
      // ------------------------------------------------------------
      let response = await gameService.joinMatch(matchId, password);
      // If that fails because the match already started, attempt to
      // join as an ongoing player (only possible if server allows).
      if (!response.success && response.message?.includes('Match is already started')) {
        console.log('Match already started, attempting /joinOngoing …');
        // this hits the /joinOngoing endpoint, which calls joinMatch in MatchService.java
        response = await gameService.joinOngoingMatch(matchId);
      }
      if (!response.success) {
        throw new Error(response.message || 'Failed to join match');
      }
      const serverData = response.data;
      console.log('Joined match:', serverData);
      const matchData = mapServerDataToMobileFormat(serverData);
      setCurrentMatch(matchData);
      if (matchData.currentPhase === 'BEGIN') {
        startTurnById(matchData.id);
      }
      await connectToGame(matchData.id);
      // Re-join persistence intentionally disabled
    } catch (error) {
      console.error('Failed to join match:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // NEW helper to start turn by match ID (bypasses stale state issue)
  const startTurnById = async (matchId: string) => {
    setIsLoading(true);
    try {
      // We only need to hit the endpoint; the STOMP update will bring the fresh match state back
      await gameService.startTurn(matchId);
    } catch (err) {
      console.error('Failed to start turn:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Real card playing function that calls the server
  const playCard = async (cardId: string, towerId: number, slotIndex: number) => {
    if (!currentMatch || !canPlayCard) return;
    
    setIsLoading(true);
    try {
      // Call the real API to play the card
      const response = await gameService.playCard(currentMatch.id, cardId, towerId, slotIndex);
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to play card');
      }
      
      // Map server data to mobile app format
      const updatedMatch = mapServerDataToMobileFormat(response.data);
      setCurrentMatch(updatedMatch);

      // Note: STOMP/SockJS handles real-time updates automatically
      // No need to manually send card played events
    } catch (error) {
      console.error('Failed to play card:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const startTurn = async () => {
    if (!currentMatch) return;
    
    setIsLoading(true);
    try {
      // Call the real API to start the turn
      const response = await gameService.startTurn(currentMatch.id);
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to start turn');
      }
      
      // Map server data to mobile app format
      const updatedMatch = mapServerDataToMobileFormat(response.data);
      setCurrentMatch(updatedMatch);

      // Note: STOMP/SockJS handles real-time updates automatically
      // No need to manually send start turn events
    } catch (error) {
      console.error('Failed to start turn:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const endTurn = async () => {
    if (!currentMatch) return;
    
    setIsLoading(true);
    try {
      // Call the real API to end the turn
      const response = await gameService.endTurn(currentMatch.id);
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to end turn');
      }
      
      // Map server data to mobile app format
      const updatedMatch = mapServerDataToMobileFormat(response.data);
      setCurrentMatch(updatedMatch);

      // Note: STOMP/SockJS handles real-time updates automatically
      // No need to manually send end turn events
    } catch (error) {
      console.error('Failed to end turn:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };
  // THE ABOVE IS JUST FOR TESTING
  const leaveMatch = () => {
    console.log('🚪 Leaving match:', currentMatch?.id);
    // Disconnect from WebSocket
    disconnectFromGame();
    setCurrentMatch(null);
    setBattleLog([]);
    
    // Clear matchId from local storage
    deleteItem('currentMatchId').catch(error => {
      console.error('Failed to clear matchId from storage:', error);
    });
    
    // Clear timeout if active
    if (opponentTimeoutId) {
      clearTimeout(opponentTimeoutId);
      setOpponentTimeoutId(null);
    }
    
    // Reset opponent disconnect state
    setIsOpponentDisconnected(false);
    setTurnStartTime(null);
    
    console.log('✅ Match cleanup complete - currentMatch set to null');
  };


  // 9. State update functions (for WebSocket integration later)
  const updateGameState = (newState: Partial<MatchDTO>) => {
    if (!currentMatch) return;
    setCurrentMatch({ ...currentMatch, ...newState });
  };

  const updatePlayerHand = (newHand: CardDTO[]) => {
    if (!currentMatch) return;
    setCurrentMatch({ ...currentMatch, playerHand: newHand });
  };

  const updateTowers = (newTowers: Tower[]) => {
    if (!currentMatch) return;
    setCurrentMatch({ ...currentMatch, towers: newTowers });
  };

  // 10. Helper getters
  const isPlayerTurn = currentMatch?.currentTurnPlayer === username;
  const canPlayCard = isPlayerTurn && currentMatch?.currentPhase === GamePhase.MAIN;
  const playerScore = currentMatch?.playerScore || 0;
  const opponentScore = currentMatch?.opponentScore || 0;

  // Timeout checker for opponent taking too long
  useEffect(() => {
    if (currentMatch?.currentPhase === 'MAIN' && !isPlayerTurn && turnStartTime) {
      const checkTimeout = () => {
        const elapsed = (Date.now() - turnStartTime) / 1000;
        if (elapsed > GAME_CONSTANTS.OPPONENT_TIMEOUT) {
          Alert.alert('Opponent Taking Too Long', 'Your opponent is taking longer than expected to make their move.');
        }
      };

      const timeoutId = setTimeout(checkTimeout, GAME_CONSTANTS.OPPONENT_TIMEOUT * 1000);
      setOpponentTimeoutId(timeoutId);

      return () => {
        if (timeoutId) clearTimeout(timeoutId);
      };
    } else {
      if (opponentTimeoutId) {
        clearTimeout(opponentTimeoutId);
        setOpponentTimeoutId(null);
      }
    }
  }, [currentMatch?.currentPhase, isPlayerTurn, turnStartTime]);

  // Update turn start time when it becomes opponent's turn
  useEffect(() => {
    if (currentMatch && !isPlayerTurn && currentMatch.currentPhase === 'MAIN') {
      setTurnStartTime(Date.now());
    } else {
      setTurnStartTime(null);
    }
  }, [currentMatch?.currentTurnPlayer, currentMatch?.currentPhase, isPlayerTurn]);

  // Enhanced debug logging
  // Debug logging for state changes only
  useEffect(() => {
    console.log('🔍 GameContext State Change:', {
      username,
      isAuthenticated,
      matchExists: !!currentMatch,
      matchId: currentMatch?.id || 'none',
      matchStatus: currentMatch?.status || 'none',
      isPlayerTurn,
      canPlayCard,
      currentPhase: currentMatch?.currentPhase,
      wsConnected: wsState.isConnected,
      isLoading
    });
  }, [currentMatch?.id, currentMatch?.status, isPlayerTurn, canPlayCard, wsState.isConnected, isLoading]);

  // 11. Context value
  const value: GameContextData = {
    currentMatch,
    isInGame: !!currentMatch,
    isLoading,
    isOpponentDisconnected,
    battleLog,
    wsState,
    startMatch,
    joinExistingMatch,
    startTurn,
    playCard,
    endTurn,
    leaveMatch,
    connectToGame,
    disconnectFromGame,
    clearBattleLog: () => setBattleLog([]),
    updateGameState,
    updatePlayerHand,
    updateTowers,
    isPlayerTurn,
    canPlayCard,
    playerScore,
    opponentScore
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
};

// Hook to use the game context
export const useGameContext = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGameContext must be used within a GameProvider');
  }
  return context;
};
