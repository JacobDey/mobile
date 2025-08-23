import { LinearGradient } from 'expo-linear-gradient';
import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import Background from '../../components/shared/Background';
import { gameAPI } from '../../src/services/api';
import { MatchType } from '../../src/types/game';
import { useGameContext } from '../../src/context/GameContext';

interface Match {
  id: string;
  player1: string;
  player2?: string;
  playerName: string;
  status: 'Waiting' | 'In Progress';
  towers: string;
  matchType: MatchType;
  hasPassword?: boolean;
  currentTurnPlayer?: string;
  createdAt?: string;
}

interface VSScreenProps {
  navigation: any; // You can replace with proper navigation type from @react-navigation/native
}

export default function VSScreen({ navigation }: VSScreenProps) {
  const [isCreatingAIMatch, setIsCreatingAIMatch] = useState<boolean>(false);
  const [isCreatingHumanMatch, setIsCreatingHumanMatch] = useState<boolean>(false);
  const [showCreateMatchModal, setShowCreateMatchModal] = useState<boolean>(false);
  const [isPrivateMatch, setIsPrivateMatch] = useState<boolean>(false);
  const [matchPassword, setMatchPassword] = useState<string>('');
  
  // Filter states
  const [showSearchInput, setShowSearchInput] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filters, setFilters] = useState({
    vsHuman: true,
    vsAI: true,
    waiting: true,
    ongoing: true
  });
  
  // Private match join states
  const [joiningPrivateMatch, setJoiningPrivateMatch] = useState<string | null>(null);
  const [privateMatchPassword, setPrivateMatchPassword] = useState<string>('');
  
  const [matchBrowser, setMatchBrowser] = useState<Match[]>([]);
  const [isLoadingMatches, setIsLoadingMatches] = useState<boolean>(true);

  const { joinExistingMatch } = useGameContext();

  // Load matches from backend
  const { username } = useAuth();
  // Fetch matches whenever this screen is focused
  const loadMatches = useCallback(async () => {
    try {
      setIsLoadingMatches(true);

      // Fetch waiting matches (matches waiting for player2) - use browser-specific endpoint
      const waitingResponse = await gameAPI.getBrowserMatches();
      let waitingMatches = waitingResponse.data || [];
      // Exclude matches where I am already a player to avoid self-join
      if (username) {
        waitingMatches = waitingMatches.filter((m: any) => m.player1 !== username && m.player2 !== username);
      }

      // Fetch matches the current user is involved in - browser-specific endpoint
      const myMatchesResponse = await gameAPI.getMyBrowserMatches();
      const myMatches = myMatchesResponse.data || [];

      // Combine matches and remove duplicates
      const allMatches = [...waitingMatches, ...myMatches];
      const uniqueMatches = allMatches.filter((match, index, self) =>
        index === self.findIndex(m => m.id === match.id)
      );

      // Format matches for display
      const formattedMatches = uniqueMatches.map((match: any) => ({
        id: match.id,
        player1: match.player1,
        player2: match.player2,
        playerName: match.player1, // Show player1 as the opponent THIS IS WRONG HOSTS JOIN GAMES SOMETIMES
        status: (match.status === 'WAITING' ? 'Waiting' : 'In Progress') as 'Waiting' | 'In Progress',
        towers: `${match.player1TowersControlled ?? 0}-${match.player2TowersControlled ?? 0}`,
        matchType: match.matchType as MatchType,
        hasPassword: !!match.hasPassword,
        currentTurnPlayer: (match.currentTurnPlayer === username ? 'Your Turn' : 'Opponents Turn'),
        createdAt: new Date(match.createdAt).toLocaleString(undefined, {
          dateStyle: 'short',
          timeStyle: 'short'
        })
      }));

      setMatchBrowser(formattedMatches);
    } catch (error) {
      console.error('Failed to load matches:', error);
      // Keep mock data as fallback
      setMatchBrowser([
        { id: '1', player1: 'DragonSlayer', playerName: 'DragonSlayer', status: 'Waiting', towers: '2-1', matchType: 'HUMAN_VS_HUMAN' as MatchType },
        { id: '2', player1: 'ColorMaster', player2: 'Player2', playerName: 'ColorMaster', status: 'In Progress', towers: '1-2', matchType: 'HUMAN_VS_HUMAN' as MatchType },
        { id: '3', player1: 'SpectrumKing', playerName: 'SpectrumKing', status: 'Waiting', towers: '0-0', matchType: 'HUMAN_VS_HUMAN' as MatchType, hasPassword: true },
      ]);
    } finally {
      setIsLoadingMatches(false);
    }
  }, [username]);

  useFocusEffect(
    useCallback(() => {
      loadMatches();
    }, [loadMatches])
  );

  const handleCreateMatch = (): void => {
    setShowCreateMatchModal(true);
  };

  // Filter matches based on current filters and search query
  const filteredMatches = matchBrowser.filter(match => {
    // Apply search filter
    if (searchQuery.trim() && !match.playerName.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    
    // Apply type filters
    const isHumanMatch = match.matchType === 'HUMAN_VS_HUMAN';
    const isAIMatch = match.matchType === 'HUMAN_VS_AI';
    
    if (!filters.vsHuman && isHumanMatch) return false;
    if (!filters.vsAI && isAIMatch) return false;
    
    // Apply status filters
    const isWaiting = match.status === 'Waiting';
    const isOngoing = match.status === 'In Progress';
    
    if (!filters.waiting && isWaiting) return false;
    if (!filters.ongoing && isOngoing) return false;
    
    return true;
  });

  // Toggle filter
  const toggleFilter = (filterKey: keyof typeof filters) => {
    setFilters(prev => ({
      ...prev,
      [filterKey]: !prev[filterKey]
    }));
  };

  // Handle private match join
  const handleJoinPrivateMatch = async (matchId: string) => {
    if (!privateMatchPassword.trim()) {
      Alert.alert('Error', 'Please enter the match password');
      return;
    }

    try {
      // Use the GameContext's smart joining logic with password
      await joinExistingMatch(matchId, privateMatchPassword);
      
      // Reset states
      setJoiningPrivateMatch(null);
      setPrivateMatchPassword('');
      
      // Navigate to the battle screen so the player can start playing
      router.push({
        pathname: '/battle',
        params: { matchId }
      });
      
    } catch (error: any) {
      console.error('Failed to join private match:', error);
      Alert.alert('Join Error', 'Invalid password or match not found');
    }
  };



  /**
   * Handles the Create Human Match button press
   * Creates a human vs human match through the backend API
   */
  const handleCreateHumanMatch = async (): Promise<void> => {
    // Prevent multiple simultaneous match creation requests
    if (isCreatingHumanMatch) {
      return;
    }

    try {
      // Set loading state to show user feedback
      setIsCreatingHumanMatch(true);
      console.log('Starting human match creation...');

      // Validate password if private match
      if (isPrivateMatch && !matchPassword.trim()) {
        Alert.alert('Error', 'Please enter a password for private match');
        return;
      }

      // Call the backend API to create a human match
      const response = await gameAPI.createMatch('HUMAN_VS_HUMAN' as MatchType, isPrivateMatch ? matchPassword : undefined);
      
      // Extract the match data from the response
      const matchData = response.data;
      console.log('Human match created successfully!');

      // Close the modal
      setShowCreateMatchModal(false);
      setMatchPassword('');
      setIsPrivateMatch(false);

      // Navigate to the battle screen and pass the match data
      router.push({
        pathname: '/battle',
        params: {
          matchId: matchData.id,
          matchData: JSON.stringify(matchData),
          isAIMatch: 'false',
          playerPosition: '1' // Creator is always player 1
        }
      });

    } catch (error: any) {
      console.error('Failed to create human match:', error);
      
      let errorMessage = 'Failed to create match. Please try again.';
      
      if (error?.response?.status === 401) {
        errorMessage = 'Authentication required. Please log in again.';
      } else if (error?.response?.status === 400) {
        errorMessage = 'Invalid request. Please check your deck selection.';
      } else if (error?.response?.status === 500) {
        errorMessage = 'Server error. Please try again later.';
      }
      
      Alert.alert('Create Match Error', errorMessage);
    } finally {
      setIsCreatingHumanMatch(false);
    }
  };

  /**
   * Handles the Battle AI button press
   * Creates an AI match through the backend API and navigates to the battle screen
   */
  const handleBattleAI = async (): Promise<void> => {
    // Prevent multiple simultaneous AI match creation requests
    if (isCreatingAIMatch) {
      return;
    }

    try {
      // Set loading state to show user feedback
      setIsCreatingAIMatch(true);
      console.log('Starting AI battle creation...');

      // Call the backend API to create an AI match
      // This will:
      // 1. Create a new match with the authenticated user as player1
      // 2. Add AI_1 as player2 
      // 3. Initialize both players' decks and hands
      // 4. Set the match status to PLAYING
      const response = await gameAPI.createAIMatch('hard');
      
      // Extract the match data from the response
      const matchData = response.data;
      console.log('AI match created successfully!');
      //console.log('AI match created successfully!', matchData );

      // Navigate to the battle screen and pass the match data
      // The battle screen will receive this data through route params
      // and can use it to initialize the game state
      router.push({
        pathname: '/battle',
        params: {
          // Pass the match ID so battle.tsx can fetch latest match state
          matchId: matchData.id,
          // Pass match data as JSON string for immediate use
          matchData: JSON.stringify(matchData),
          // Flag to indicate this is an AI match for any special handling
          isAIMatch: 'true',
          // Current user's player position (1 or 2)
          playerPosition: matchData.player1 === matchData.currentTurnPlayer ? '1' : '2'
        }
      });

    } catch (error: any) {
      // Handle different types of errors that might occur
      console.error('Failed to create AI match:', error);
      
      // Show user-friendly error message
      let errorMessage = 'Failed to create AI match. Please try again.';
      
      if (error?.response?.status === 401) {
        errorMessage = 'Authentication required. Please log in again.';
      } else if (error?.response?.status === 400) {
        errorMessage = 'Invalid request. Please check your deck selection.';
      } else if (error?.response?.status === 500) {
        errorMessage = 'Server error. Please try again later.';
      }
      
      Alert.alert('AI Battle Error', errorMessage);
    } finally {
      // Reset loading state regardless of success or failure
      setIsCreatingAIMatch(false);
    }
  };

  const handleJoinOngoingMatch = async (matchId: string, playerName: string, isPrivate: boolean = false): Promise<void> => {
    if (isPrivate) {
      setJoiningPrivateMatch(matchId);
      return;
    }

    try {
      // Use the GameContext's smart joining logic
      await joinExistingMatch(matchId);
      
      // Navigate to the battle screen so the player can start playing
      router.push({
        pathname: '/battle',
        params: { matchId }
      });
      
    } catch (error: any) {
      console.error('Failed to join match:', error);
      Alert.alert('Join Error', 'Failed to join match. Please try again.');
    }
  };

  const renderOngoingMatch = (match: Match) => {
    const isPrivate = !!match.hasPassword;
    const isJoiningPrivate = joiningPrivateMatch === match.id;
    
    return (
      <View key={match.id} style={styles.matchItem}>
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']}
          style={styles.matchGradient}
        >
          <View style={styles.matchInfo}>
            <Text style={styles.playerName}>{match.playerName}</Text>
            <Text style={styles.matchStatus}>
              {match.status} • Towers: {match.towers} • Created: {match.createdAt}
              {isPrivate && ' • 🔒 Private'} • {match.currentTurnPlayer}
            </Text>
          </View>
          
          {isJoiningPrivate ? (
            <View style={styles.privateJoinContainer}>
              <TextInput
                style={styles.privatePasswordInput}
                placeholder="Enter password"
                placeholderTextColor="#95a5a6"
                value={privateMatchPassword}
                onChangeText={setPrivateMatchPassword}
                secureTextEntry={true}
              />
              <View style={styles.privateJoinActions}>
                <TouchableOpacity
                  style={styles.cancelPrivateButton}
                  onPress={() => {
                    setJoiningPrivateMatch(null);
                    setPrivateMatchPassword('');
                  }}
                >
                  <Text style={styles.cancelPrivateButtonText}>✕</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.joinPrivateButton,
                    !privateMatchPassword.trim() && styles.disabledButton
                  ]}
                  onPress={() => handleJoinPrivateMatch(match.id)}
                  disabled={!privateMatchPassword.trim()}
                >
                  <Text style={styles.joinPrivateButtonText}>JOIN</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.matchAction}
              onPress={() => handleJoinOngoingMatch(match.id, match.playerName, isPrivate)}
            >
              {isPrivate ? (
                <Text style={styles.lockIcon}>🔒</Text>
              ) : (
                <>
                  <Text style={styles.joinText}>JOIN</Text>
                  <Text style={styles.arrowIcon}>⚔️</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>
    );
  };

  return (
    <Background>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />


        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>⚔️ BATTLE MODE</Text>
            <Text style={styles.headerSubtitle}>Choose your opponent</Text>
          </View>

          {/* Quick Battle Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Battle</Text>

            <TouchableOpacity 
              style={[styles.primaryButton, isCreatingAIMatch && styles.disabledButton]} 
              onPress={handleBattleAI}
              disabled={isCreatingAIMatch}
            >
              <LinearGradient
                colors={isCreatingAIMatch ? ['#95a5a6', '#7f8c8d'] : ['#e74c3c', '#c0392b']}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonIcon}>
                  {isCreatingAIMatch ? '⏳' : '🤖'}
                </Text>
                <Text style={styles.buttonText}>
                  {isCreatingAIMatch ? 'CREATING MATCH...' : 'BATTLE AI'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Multiplayer Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Multiplayer</Text>

            <TouchableOpacity style={styles.secondaryButton} onPress={handleCreateMatch}>
              <LinearGradient
                colors={['#3498db', '#2980b9']}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonIcon}>🎯</Text>
                <Text style={styles.buttonText}>CREATE MATCH</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Match Browser Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Match Browser</Text>
              <Text style={styles.matchCount}>{filteredMatches.length} available</Text>
            </View>

            {/* Filter Bar */}
            <View style={styles.filterBar}>
              {showSearchInput ? (
                <View style={styles.searchContainer}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search by opponent name..."
                    placeholderTextColor="#95a5a6"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoFocus={true}
                  />
                  <TouchableOpacity
                    style={styles.searchCloseButton}
                    onPress={() => {
                      setShowSearchInput(false);
                      setSearchQuery('');
                    }}
                  >
                    <Text style={styles.searchCloseButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.filterIcons}>
                  <TouchableOpacity
                    style={[styles.filterIcon, filters.vsHuman && styles.filterIconActive]}
                    onPress={() => toggleFilter('vsHuman')}
                  >
                    <Text style={styles.filterIconText}>👥</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.filterIcon, filters.vsAI && styles.filterIconActive]}
                    onPress={() => toggleFilter('vsAI')}
                  >
                    <Text style={styles.filterIconText}>🤖</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.filterIcon, filters.waiting && styles.filterIconActive]}
                    onPress={() => toggleFilter('waiting')}
                  >
                    <Text style={styles.filterIconText}>⏳</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.filterIcon, filters.ongoing && styles.filterIconActive]}
                    onPress={() => toggleFilter('ongoing')}
                  >
                    <Text style={styles.filterIconText}>⚔️</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.searchIcon}
                    onPress={() => setShowSearchInput(true)}
                  >
                    <Text style={styles.searchIconText}>🔍</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {isLoadingMatches ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>⏳</Text>
                <Text style={styles.emptyText}>Loading matches...</Text>
              </View>
            ) : filteredMatches.length > 0 ? (
              <View style={styles.matchList}>
                {/* MISNOMER: THESE MATCHES ARE "EXISTING" BUT NOT "ONGOING" NESSECARILY */}
                {filteredMatches.map(renderOngoingMatch)}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🔍</Text>
                <Text style={styles.emptyText}>No ongoing matches found</Text>
                <Text style={styles.emptySubtext}>Create a match or try again later</Text>
              </View>
            )}
          </View>

          {/* Bottom Spacing */}
          <View style={styles.bottomSpacing} />
        </ScrollView>
      </SafeAreaView>

      {/* Create Match Modal */}
      <Modal
        visible={showCreateMatchModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCreateMatchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={['#2c3e50', '#34495e']}
              style={styles.modalGradient}
            >
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Create Match</Text>
                <TouchableOpacity
                  onPress={() => setShowCreateMatchModal(false)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Match Type Selection */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Match Type</Text>
                <View style={styles.matchTypeContainer}>
                  <View style={styles.matchTypeOption}>
                    <Text style={styles.matchTypeIcon}>👥</Text>
                    <Text style={styles.matchTypeText}>Public Match</Text>
                    <Text style={styles.matchTypeDescription}>Anyone can join</Text>
                  </View>
                </View>
              </View>

              {/* Privacy Toggle */}
              <View style={styles.modalSection}>
                <View style={styles.toggleContainer}>
                  <Text style={styles.toggleLabel}>Private Match</Text>
                  <Switch
                    value={isPrivateMatch}
                    onValueChange={setIsPrivateMatch}
                    trackColor={{ false: '#7f8c8d', true: '#3498db' }}
                    thumbColor={isPrivateMatch ? '#ffffff' : '#f4f3f4'}
                  />
                </View>
              </View>

              {/* Password Input (only shown for private matches) */}
              {isPrivateMatch && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Password</Text>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter match password"
                    placeholderTextColor="#95a5a6"
                    value={matchPassword}
                    onChangeText={setMatchPassword}
                    secureTextEntry={true}
                  />
                </View>
              )}

              {/* Action Buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={() => setShowCreateMatchModal(false)}
                >
                  <Text style={styles.modalCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalCreateButton, isCreatingHumanMatch && styles.disabledButton]}
                  onPress={handleCreateHumanMatch}
                  disabled={isCreatingHumanMatch}
                >
                  <LinearGradient
                    colors={isCreatingHumanMatch ? ['#95a5a6', '#7f8c8d'] : ['#27ae60', '#229954']}
                    style={styles.modalCreateButtonGradient}
                  >
                    <Text style={styles.modalCreateButtonText}>
                      {isCreatingHumanMatch ? 'Creating...' : 'Create Match'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
        </View>
      </Modal>
    </Background>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#bdc3c7',
    marginTop: 5,
    fontStyle: 'italic',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ecf0f1',
    marginBottom: 15,
    letterSpacing: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  matchCount: {
    fontSize: 14,
    color: '#95a5a6',
  },
  primaryButton: {
    height: 80,
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 15,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  disabledButton: {
    opacity: 0.6,
    elevation: 2,
    shadowOpacity: 0.1,
  },
  secondaryButton: {
    height: 80,
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  buttonIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 1,
    flex: 1,
  },
  buttonSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    position: 'absolute',
    right: 20,
    bottom: 15,
  },
  joinContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  joinLabel: {
    fontSize: 16,
    color: '#ecf0f1',
    marginBottom: 10,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    height: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 15,
    color: '#ffffff',
    fontSize: 16,
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  joinButton: {
    width: 80,
    height: 45,
    borderRadius: 10,
    overflow: 'hidden',
  },
  joinButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  matchList: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 15,
    padding: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  matchItem: {
    marginVertical: 5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  matchGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    justifyContent: 'space-between',
  },
  matchInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  matchStatus: {
    fontSize: 12,
    color: '#95a5a6',
  },
  matchAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  joinText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3498db',
    marginRight: 5,
  },
  arrowIcon: {
    fontSize: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 16,
    color: '#95a5a6',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  bottomSpacing: {
    height: 30,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  modalGradient: {
    padding: 25,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  modalSection: {
    marginBottom: 20,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ecf0f1',
    marginBottom: 10,
  },
  matchTypeContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  matchTypeOption: {
    alignItems: 'center',
  },
  matchTypeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  matchTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  matchTypeDescription: {
    fontSize: 12,
    color: '#95a5a6',
    textAlign: 'center',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ecf0f1',
  },
  passwordInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: '#ffffff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalCancelButton: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ecf0f1',
  },
  modalCreateButton: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalCreateButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCreateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  // Private Match Styles
  privateJoinContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  privatePasswordInput: {
    flex: 1,
    height: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    color: '#ffffff',
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  privateJoinActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cancelPrivateButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelPrivateButtonText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  joinPrivateButton: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#27ae60',
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinPrivateButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  lockIcon: {
    fontSize: 20,
    color: '#f39c12',
  },
  // Filter Bar Styles
  filterBar: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    color: '#ffffff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  searchCloseButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchCloseButtonText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  filterIcons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  filterIconActive: {
    backgroundColor: 'rgba(52, 152, 219, 0.3)',
    borderColor: '#3498db',
  },
  filterIconText: {
    fontSize: 18,
  },
  searchIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIconText: {
    fontSize: 18,
  },
});