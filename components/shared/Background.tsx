import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';

const { width, height } = Dimensions.get('window');

interface BackgroundProps {
  children?: React.ReactNode;
  showOrbs?: boolean;
  gradientColors?: readonly [string, string, ...string[]];
}

export default function Background({ 
  children, 
  showOrbs = true, 
  gradientColors = ['#1a1a2e', '#16213e', '#0f3460'] 
}: BackgroundProps) {
  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={gradientColors}
        style={styles.backgroundGradient}
      />
      
      {/* Floating Color Orbs */}
      {showOrbs && (
        <View style={styles.orbContainer}>
          <View style={[styles.orb, styles.redOrb]} />
          <View style={[styles.orb, styles.blueOrb]} />
          <View style={[styles.orb, styles.yellowOrb]} />
          <View style={[styles.orb, styles.greenOrb]} />
          <View style={[styles.orb, styles.purpleOrb]} />
          <View style={[styles.orb, styles.orangeOrb]} />
        </View>
      )}
      
      {/* Content */}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: height,
  },
  orbContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  orb: {
    position: 'absolute',
    borderRadius: 50,
    opacity: 0.3,
  },
  redOrb: {
    width: 80,
    height: 80,
    backgroundColor: '#e74c3c',
    top: height * 0.15,
    right: width * 0.1,
  },
  blueOrb: {
    width: 60,
    height: 60,
    backgroundColor: '#3498db',
    top: height * 0.25,
    left: width * 0.05,
  },
  yellowOrb: {
    width: 70,
    height: 70,
    backgroundColor: '#f1c40f',
    top: height * 0.4,
    right: width * 0.15,
  },
  greenOrb: {
    width: 50,
    height: 50,
    backgroundColor: '#27ae60',
    top: height * 0.6,
    left: width * 0.1,
  },
  purpleOrb: {
    width: 65,
    height: 65,
    backgroundColor: '#8e44ad',
    top: height * 0.7,
    right: width * 0.2,
  },
  orangeOrb: {
    width: 55,
    height: 55,
    backgroundColor: '#e67e22',
    top: height * 0.35,
    left: width * 0.3,
  },
});