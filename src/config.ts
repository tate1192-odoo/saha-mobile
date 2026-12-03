// Demo credentials are only prefilled in development or when explicitly enabled
// for a preview build: EXPO_PUBLIC_DEMO_MODE=true.
export const DEMO_MODE = __DEV__ || process.env.EXPO_PUBLIC_DEMO_MODE === 'true';
