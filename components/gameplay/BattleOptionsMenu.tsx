import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { WebSocketStatus } from '../shared/WebSocketStatus';
import { useGame } from '../../src/hooks/useGame';

interface OptionsMenuProps {
  visible: boolean;
  onClose: () => void;
  onSurrender?: () => void;
}

export default function OptionsMenu({ visible, onClose, onSurrender }: OptionsMenuProps) {
  const [showWebSocketStatus, setShowWebSocketStatus] = useState(false);
  const { currentMatch, leaveMatch } = useGame();

  const handleSurrender = () => {
    if (onSurrender) {
      onSurrender();
    } else {
      // Default surrender behavior
      onClose();
      router.push('/vs');
    }
  };

  const handleSettings = () => {
    // TODO: Navigate to settings screen or show settings modal
    onClose();
  };

  const handleHowToPlay = () => {
    onClose();
    router.push('/howto');
  };

  const handleExitMatch = () => {
    console.log('🚪 Exit Match pressed');
    console.log('📊 Current match state:', {
      matchExists: !!currentMatch,
      matchId: currentMatch?.id || 'none',
      status: currentMatch?.status || 'none',
      isCompleted: currentMatch && 
        (currentMatch.status === 'PLAYER1_WIN' || 
         currentMatch.status === 'PLAYER2_WIN' || 
         currentMatch.status === 'DRAW')
    });

    onClose();

    // Check if match is completed
    const isMatchCompleted = currentMatch && 
      (currentMatch.status === 'PLAYER1_WIN' || 
       currentMatch.status === 'PLAYER2_WIN' || 
       currentMatch.status === 'DRAW');

    if (isMatchCompleted) {
      // For completed matches, clean up and go to home
      console.log('🧹 Completed match detected - cleaning up and going home');
      leaveMatch();
      router.replace('/');
    } else {
      // For active matches, preserve match state and go to vs screen
      console.log('⚡ Active match detected - preserving state and going to VS');
      router.push('/vs');
    }
  };

  const toggleWebSocketStatus = () => {
    setShowWebSocketStatus(!showWebSocketStatus);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.overlay} 
        onPress={onClose}
        activeOpacity={1}
      >
        <View style={styles.menuContainer}>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleHowToPlay}
          >
            <Ionicons name="help-circle-outline" size={24} color="#333" />
            <Text style={styles.menuItemText}>How to Play</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleSettings}
          >
            <Ionicons name="settings-outline" size={24} color="#333" />
            <Text style={styles.menuItemText}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={toggleWebSocketStatus}
          >
            <Ionicons 
              name={showWebSocketStatus ? "wifi" : "wifi-outline"} 
              size={24} 
              color="#333" 
            />
            <Text style={styles.menuItemText}>
              {showWebSocketStatus ? 'Hide' : 'Show'} Debug Info
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.menuItem, styles.warningItem]}
            onPress={handleSurrender}
          >
            <Ionicons name="flag-outline" size={24} color="#d32f2f" />
            <Text style={[styles.menuItemText, styles.warningText]}>Surrender</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.menuItem, styles.exitItem]}
            onPress={handleExitMatch}
          >
            <Ionicons name="close-outline" size={24} color="#d32f2f" />
            <Text style={[styles.menuItemText, styles.exitText]}>Exit Match</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Debug Info Overlay */}
      {showWebSocketStatus && (
        <View style={styles.debugOverlay}>
          <WebSocketStatus showDetails={true} />
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 20,
  },
  menuContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 8,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  menuItemText: {
    fontSize: 16,
    marginLeft: 12,
    color: '#333',
  },
  warningItem: {
    backgroundColor: '#ffebee',
  },
  warningText: {
    color: '#d32f2f',
  },
  exitItem: {
    backgroundColor: '#ffebee',
  },
  exitText: {
    color: '#d32f2f',
  },
  debugOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingTop: 100,
    paddingLeft: 20,
    zIndex: 9999,
    opacity: 0.5,
  },
}); 