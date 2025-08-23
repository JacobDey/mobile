import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Background from '../../components/shared/Background';
import { useGame } from '../../src/hooks/useGame';
import { useAuth } from '../../src/context/AuthContext';

export default function LandingScreen() {
  const { currentMatch, leaveMatch } = useGame();
  const { isAuthenticated } = useAuth();

  // Determine if there's an active (non-completed) match
  const hasActiveMatch = currentMatch && 
    currentMatch.status !== 'PLAYER1_WIN' && 
    currentMatch.status !== 'PLAYER2_WIN' && 
    currentMatch.status !== 'DRAW';

  // Determine if there's a completed match
  const hasCompletedMatch = currentMatch && 
    (currentMatch.status === 'PLAYER1_WIN' || 
     currentMatch.status === 'PLAYER2_WIN' || 
     currentMatch.status === 'DRAW');

  // Play button should be enabled if user is authenticated and either:
  // 1. Has an active match (to resume), or 
  // 2. Has no match at all (to start new)
  const canPlay = isAuthenticated && (hasActiveMatch || (!currentMatch && !hasCompletedMatch));

  // Clear button should be enabled if there's any match (active or completed)
  const canClear = isAuthenticated && !!currentMatch;

  // Debug logging for play button state
  useEffect(() => {
    console.log('🏠 Home Screen State:', {
      isAuthenticated,
      hasMatch: !!currentMatch,
      matchId: currentMatch?.id || 'none',
      matchStatus: currentMatch?.status || 'none',
      hasActiveMatch,
      hasCompletedMatch,
      canPlay,
      canClear,
      buttonText: hasActiveMatch ? 'RESUME' : canPlay ? 'PLAY' : 'NO MATCH'
    });
  }, [isAuthenticated, currentMatch?.id, currentMatch?.status, hasActiveMatch, hasCompletedMatch, canPlay, canClear]);

  const handlePlay = () => {
    console.log('🎯 Play button pressed - canPlay:', canPlay);
    if (canPlay) {
      router.push('/battle');
    }
  };

  const handleClearGame = () => {
    console.log('🗑️ Clear game button pressed - canClear:', canClear);
    if (canClear) {
      leaveMatch();
    }
  };

  const handleHowToPlay = () => {
    router.push('/howto');
  };

  return (
    <Background>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0b1220" />
        
        {/* Main Content */}
        <View style={styles.content}>
          {/* Logo/Title Section */}
          <View style={styles.titleContainer}>
            <Text style={styles.gameIcon}>⚔️</Text>
            <Text style={styles.gameTitle}>Chromara</Text>
            <Text style={styles.tagline}>(Working Title)</Text>
          </View>
          
          {/* Tower Icons */}
          <View style={styles.towerContainer}>
            <View style={styles.tower}>
              <Text style={styles.towerIcon}>🏰</Text>
            </View>
            <View style={styles.tower}>
              <Text style={styles.towerIcon}>🏰</Text>
            </View>
            <View style={styles.tower}>
              <Text style={styles.towerIcon}>🏰</Text>
            </View>
          </View>
          
          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            {/* Main Action Buttons Row */}
            <View style={styles.mainButtonsRow}>
              <TouchableOpacity 
                style={[
                  styles.button, 
                  styles.mainButton,
                  styles.playButton,
                  !canPlay && styles.disabledButton
                ]} 
                onPress={handlePlay}
                disabled={!canPlay}
              >
                <LinearGradient
                  colors={canPlay ? ['#ff6b6b', '#ee5a24'] : ['#95a5a6', '#7f8c8d']}
                  style={styles.buttonGradient}
                >
                  <Text style={styles.buttonText}>
                    {hasActiveMatch ? '⚡ RESUME' : canPlay ? '⚡ PLAY' : '⚡ NO MATCH'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[
                  styles.button, 
                  styles.mainButton,
                  styles.clearButton,
                  !canClear && styles.disabledButton
                ]} 
                onPress={handleClearGame}
                disabled={!canClear}
              >
                <LinearGradient
                  colors={canClear ? ['#e74c3c', '#c0392b'] : ['#95a5a6', '#7f8c8d']}
                  style={styles.buttonGradient}
                >
                  <Text style={styles.buttonText}>
                    🗑️ CLEAR
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={handleHowToPlay}>
              <LinearGradient
                colors={['#30336b', '#535c68']}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonText}>❓ HOW TO PLAY</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Background>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 1,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  gameIcon: {
    fontSize: 56,
    marginBottom: 8,
  },
  gameTitle: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  tagline: {
    fontSize: 14,
    color: '#bdc3c7',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  towerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '70%',
    marginBottom: 36,
  },
  tower: {
    alignItems: 'center',
    opacity: 0.8,
  },
  towerIcon: {
    fontSize: 36,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 28,
  },
  button: {
    width: '85%',
    height: 52,
    marginVertical: 8,
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  buttonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    // marginBottom: 15, // Remove this since buttons are now in a row
  },
  secondaryButton: {
    marginVertical: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  colorLegend: {
    alignItems: 'center',
    marginTop: 20,
  },
  legendTitle: {
    color: '#ecf0f1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  colorRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  colorSample: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginHorizontal: 5,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  legendSubtitle: {
    color: '#95a5a6',
    fontSize: 12,
    fontStyle: 'italic',
  },
  mainButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  mainButton: {
    width: '45%',
  },
  clearButton: {
    // Specific styles for clear button if needed
  },
});