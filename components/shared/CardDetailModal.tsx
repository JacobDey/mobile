import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CardDTO, Colour } from '../../src/types/game';

interface CardDetailModalProps {
  visible: boolean;
  card: CardDTO | null;
  onClose: () => void;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function CardDetailModal({ visible, card, onClose }: CardDetailModalProps) {
  if (!card) return null;



  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.modalContainer}>
              {/* Close Button */}
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>

              {/* Card Content */}
              <ScrollView style={styles.cardContent} showsVerticalScrollIndicator={false}>
                {/* Card Header */}
                <View style={[styles.cardHeader, { backgroundColor: getCardColor(card.colour) }]}>
                  <Text style={styles.cardName}>{card.name}</Text>
                  <View style={styles.cardMeta}>
                    <View style={styles.powerContainer}>
                      <Text style={styles.powerLabel}>Power</Text>
                      <Text style={styles.powerValue}>{card.power}</Text>
                    </View>
                    <View style={styles.tierContainer}>
                      <Text style={styles.tierLabel}>Tier</Text>
                      <Text style={styles.tierValue}>{card.tier}</Text>
                    </View>
                  </View>
                </View>

                {/* Card Color */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Color</Text>
                  {card.colour ? (
                    <>
                      <View style={styles.colorInfo}>
                        <View 
                          style={[
                            styles.colorSwatch, 
                            { backgroundColor: getCardColor(card.colour) }
                          ]} 
                        />
                        <Text style={styles.colorName}>
                          {typeof card.colour === 'string' ? card.colour : card.colour.name || 'Unknown'}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <Text style={styles.noColorText}>No color information available</Text>
                  )}
                </View>

                {/* Card Abilities */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Abilities</Text>
                  {card.abilities && card.abilities.length > 0 ? (
                    <Text style={styles.abilityText}>{card.abilityText}</Text>
                  ) : (
                    <Text style={styles.noAbilities}>No special abilities</Text>
                  )}
                </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// Helper function to get card color based on colour property
function getCardColor(colour?: Colour | string): string {
  // Handle both string format (from server) and object format (from types)
  const colorName = typeof colour === 'string' ? colour.toLowerCase() : colour?.name?.toLowerCase();
  
  switch (colorName) {
    case 'red':
      return '#ffcccc';
    case 'green':
      return '#ccffcc';
    case 'blue':
      return '#ccccff';
    case 'yellow':
      return '#ffffcc';
    case 'purple':
      return '#e6ccff';
    case 'orange':
      return '#ffddaa';
    default:
      return '#f0f0f0';
  }
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: screenWidth * 0.9,
    maxHeight: screenHeight * 0.8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 1,
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  cardContent: {
    padding: 20,
  },
  cardHeader: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cardName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  powerContainer: {
    alignItems: 'center',
  },
  powerLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  powerValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  tierContainer: {
    alignItems: 'center',
  },
  tierLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  tierValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  colorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 8,
  },
  colorName: {
    fontSize: 16,
    color: '#333',
    marginRight: 8,
    textTransform: 'capitalize',
  },
  baseColorBadge: {
    fontSize: 12,
    color: '#007AFF',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  baseColorsText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  noColorText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
  abilityItem: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  abilityType: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  abilityParam: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  noAbilities: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
  abilityText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  cardId: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  cardUid: {
    fontSize: 12,
    color: '#999',
  },
}); 