declare module 'react-native-config' {
    export interface NativeConfig {
        APP_ID: string;
        APP_SECRET: string;
        APP_USER: string;
        /** Optional: must match Spike Huawei integration redirect (e.g. KareVault portal). */
        INTEGRATION_REDIRECT_URI?: string;
    }

    export const Config: NativeConfig;
    export default Config;
  }
