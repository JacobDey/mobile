import React, { useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useGame } from '../../src/hooks/useGame';
import { MatchDTO } from '../../src/types/game';

interface MatchResultModalProps {
  visible: boolean;
  match: MatchDTO | null;
  username: string | null;
  onClose: () => void;
}

export default function MatchResultModal({ visible, match, username, onClose }: MatchResultModalProps) {
  const { leaveMatch } = useGame();
  
  // Debug logging for modal visibility
  useEffect(() => {
    if (visible) {
      console.log('🎭 MatchResultModal shown:', {
        matchId: match?.id || 'none',
        status: match?.status || 'none',
        username: username || 'none',
        player1: match?.player1 || 'none',
        player2: match?.player2 || 'none'
      });
    }
  }, [visible, match?.id, match?.status]);

  if (!match || !username) return null;

  // Determine match outcome for the current user
  const getMatchOutcome = () => {
    const isPlayer1 = match.player1 === username;
    
    if (match.status === 'PLAYER1_WIN') {
      return isPlayer1 ? {
        title: 'Victory',
        message: 'You won the battle!',
        gems: 300
      } : {
        title: 'Defeat',
        message: 'You lost the battle.',
        gems: 3
      };
    } else if (match.status === 'PLAYER2_WIN') {
      return isPlayer1 ? {
        title: 'Defeat',
        message: 'You lost the battle.',
        gems: 3
      } : {
        title: 'Victory',
        message: 'You won the battle!',
        gems: 300
      };
    } else {
      return {
        title: 'Draw',
        message: 'The battle ended in a draw.',
        gems: 30
      };
    }
  };

  const outcome = getMatchOutcome();

  const handleBackHome = () => {
    console.log('🏠 Back Home pressed from modal');
    // Close the modal first
    onClose();

    // Clean up the current match and close any active WebSocket connection
    leaveMatch();

    // Navigate back to the Home screen. Using replace ensures the battle
    // screen is removed from the navigation stack so it can't resurface.
    router.replace('/');
  };

  const handleModalClose = () => {
    console.log('❌ Modal X button pressed - preserving match context');
    // Just close the modal without cleaning up match context
    // This allows players to still inspect cards and game state
    onClose();
  };

  const getOpponentName = () => {
    return match.player1 === username ? match.player2 : match.player1;
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header with X button */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleModalClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Title */}
          <Text style={styles.title}>{outcome.title}</Text>
          
          {/* Message */}
          <Text style={styles.message}>{outcome.message}</Text>

          {/* Battle Results */}
          <View style={styles.resultsContainer}>
            <View style={styles.playerContainer}>
              <Text style={styles.playerName}>{username}</Text>
              <Text style={styles.playerLabel}>You</Text>
            </View>
            
            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
            </View>
            
            <View style={styles.playerContainer}>
              <Text style={styles.playerName}>{getOpponentName()}</Text>
              <Text style={styles.playerLabel}>Opponent</Text>
            </View>
          </View>

          {/* Gems Reward */}
          <View style={styles.rewardContainer}>
            <Text style={styles.rewardLabel}>Gems Earned:</Text>
            <Text style={styles.rewardAmount}>{outcome.gems}</Text>
          </View>

          {/* Back Home Button */}
          <TouchableOpacity style={styles.backButton} onPress={handleBackHome}>
            <Text style={styles.backButtonText}>Back Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 24,
    margin: 20,
    minWidth: 300,
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 16,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#94a3b8',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#e2e8f0',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    color: '#cbd5e1',
  },
  resultsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  playerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: 4,
  },
  playerLabel: {
    fontSize: 12,
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  vsContainer: {
    paddingHorizontal: 16,
  },
  vsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#94a3b8',
  },
  rewardContainer: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 16,
    backgroundColor: '#0b1220',
    borderRadius: 8,
  },
  rewardLabel: {
    fontSize: 14,
    color: '#cbd5e1',
    marginBottom: 4,
  },
  rewardAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#28a745',
  },
  backButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 