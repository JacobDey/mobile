import { Slot, useRouter, useSegments } from "expo-router";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { GameProvider } from "../src/context/GameContext";
import { useEffect } from "react";
import { useScreenTiming } from '../src/hooks/useScreenTiming';
import Toast from 'react-native-toast-message';

// Component to handle authentication routing
function AuthGuard() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // Don't redirect while loading

    const currentRoute = segments.join('/');
    
    // If user is not authenticated and not on login/register/splash pages
    if (!isAuthenticated && !currentRoute.includes('login') && !currentRoute.includes('register') && !currentRoute.includes('splash')) {
      router.replace("/splash" as any);
    }
    // If user is authenticated and on login/register/splash pages, redirect to main app
    else if (isAuthenticated && (currentRoute.includes('login') || currentRoute.includes('register') || currentRoute.includes('splash'))) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, segments, isLoading, router]);

  return <Slot />;
}

export default function RootLayout() {
  useScreenTiming();

  return (
    <AuthProvider>
      <GameProvider>
        <AuthGuard />
        <Toast />
      </GameProvider>
    </AuthProvider>
  );
}