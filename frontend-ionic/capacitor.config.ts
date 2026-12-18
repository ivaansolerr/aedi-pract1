import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aedi.debatesficcion',
  appName: 'Debates de Ficción',
  webDir: 'dist',
  plugins: {
    CapacitorHttp: { enabled: true },
    SystemBars: { initialViewportFitValueHint: 'cover' },
  },
};

export default config;
