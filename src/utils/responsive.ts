import { Dimensions, PixelRatio } from 'react-native';

// Basic responsive helpers inspired by react-native-size-matters
const { width, height } = Dimensions.get('window');
const guidelineBaseWidth = 390; // iPhone 14 width-ish
const guidelineBaseHeight = 844; // iPhone 14 height-ish

export function scale(size: number): number {
  return (width / guidelineBaseWidth) * size;
}

export function verticalScale(size: number): number {
  return (height / guidelineBaseHeight) * size;
}

export function moderateScale(size: number, factor = 0.5): number {
  return size + (scale(size) - size) * factor;
}

// Card slot sizing for towers sizing used across board components
export function getCardSlotSize(): { width: number; height: number } {
  const w = Math.min(88, Math.max(10, Math.floor(width / 6.9)));
  const h = Math.floor(w * 1.35);
  return { width: PixelRatio.roundToNearestPixel(w), height: PixelRatio.roundToNearestPixel(h) };
}

export function getHandCardSize(): { width: number; height: number } {
  const w = Math.min(88, Math.max(60, Math.floor(width / 6.2)));
  const h = Math.floor(w * 1.35);
  return { width: PixelRatio.roundToNearestPixel(w), height: PixelRatio.roundToNearestPixel(h) };
}

export function getDeckTileSize(): { width: number; height: number } {
  const w = Math.min(90, Math.max(64, Math.floor(width / 6)));
  const h = Math.floor(w * 1.25);
  return { width: PixelRatio.roundToNearestPixel(w), height: PixelRatio.roundToNearestPixel(h) };
}


