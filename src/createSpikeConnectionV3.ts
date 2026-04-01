import Config from 'react-native-config';
import Spike, { type SpikeRNConnectionAPIv3 } from 'react-native-spike-sdk';

function parseApplicationId(raw: string | undefined): number {
  if (raw == null || String(raw).trim() === '') {
    throw new Error(
      'APP_ID is missing or empty at runtime. react-native-config bakes .env into the native app — ' +
        'set APP_ID in .env, then rebuild (e.g. `yarn ios` / `yarn android`), not only `yarn start`.',
    );
  }
  const s = String(raw).trim().replace(/^\uFEFF/, '');
  if (!/^\d+$/.test(s)) {
    throw new Error(
      'APP_ID must be a plain integer string (API v3 application id from the Spike admin console). ' +
        'Do not use a UUID, quotes, or extra characters. ' +
        'If you only have a string app id, use Spike.createConnectionAPIv3Legacy instead.',
    );
  }
  const n = Number(s);
  if (!Number.isSafeInteger(n)) {
    throw new Error('APP_ID is out of range for a safe integer.');
  }
  return n;
}

export async function createSpikeConnectionV3(): Promise<SpikeRNConnectionAPIv3> {
  return Spike.createConnectionAPIv3({
    applicationId: parseApplicationId(Config.APP_ID),
    signature: Config.APP_SECRET,
    endUserId: Config.APP_USER,
  });
}
