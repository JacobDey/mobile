import { Platform } from 'react-native';

let PostHogClass: any = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    PostHogClass = require('posthog-react-native').default;
  } catch {
    PostHogClass = null;
  }
}

const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY as string | undefined;
const HOST = (process.env.EXPO_PUBLIC_POSTHOG_HOST as string) || 'https://app.posthog.com';

const client = PostHogClass && KEY
  ? new PostHogClass(KEY, {
      host: HOST,
      captureAppLifecycleEvents: false,
      // Enable crash/error capture and optional session recording if desired later
      captureJSExceptions: true,
      enable: !__DEV__,
    })
  : null;

export const analytics = {
  identify: (id?: string | null, props?: Record<string, any>) => {
    if (!client || !id) return;
    client.identify(String(id), props);
  },
  track: (event: string, props?: Record<string, any>) => {
    if (!client) return;
    client.capture(event, props);
  },
};

export default analytics;


