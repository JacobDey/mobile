import { useEffect, useRef } from 'react';
import { usePathname } from 'expo-router';
import { AppState, AppStateStatus } from 'react-native';
import { analytics } from '../utils/analytics';

export function useScreenTiming() {
  const pathname = usePathname();
  const startRef = useRef<number>(Date.now());
  const screenRef = useRef<string>(pathname);
  const sessionStartRef = useRef<number>(Date.now());

  // On route change
  useEffect(() => {
    const now = Date.now();
    if (screenRef.current !== pathname) {
      analytics.track('Screen Hidden', {
        screen: screenRef.current,
        duration_ms: now - startRef.current,
        platform: 'mobile',
      });
      screenRef.current = pathname;
      startRef.current = now;
      analytics.track('Screen Viewed', { screen: pathname, platform: 'mobile' });
    }
  }, [pathname]);

  // App lifecycle → start/end sessions and flush screen durations
  useEffect(() => {
    analytics.track('Session Started', { platform: 'mobile' });

    const onChange = (state: AppStateStatus) => {
      const now = Date.now();
      if (state !== 'active') {
        analytics.track('Screen Hidden', {
          screen: screenRef.current,
          duration_ms: now - startRef.current,
          platform: 'mobile',
          app_state: state,
        });
        analytics.track('Session Ended', {
          total_ms: now - sessionStartRef.current,
          platform: 'mobile',
          app_state: state,
        });
      } else {
        // new foreground session
        sessionStartRef.current = Date.now();
        startRef.current = Date.now();
        analytics.track('Screen Viewed', { screen: screenRef.current, platform: 'mobile' });
        analytics.track('Session Started', { platform: 'mobile' });
      }
    };

    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, []);
}


