/* eslint-disable react-native/no-inline-styles */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  Linking,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Config from 'react-native-config';
import {
  Provider,
  SpikeRNConnectionAPIv3,
  StatisticsFilter,
  StatisticsInterval,
  StatisticsType,
  type UserInfoResponse,
} from 'react-native-spike-sdk';
import type { Statistic } from 'react-native-spike-sdk/lib/typescript/v3/DataModels/Statistic';
import { createSpikeConnectionV3 } from './createSpikeConnectionV3';

const HUAWEI_ONLY = new StatisticsFilter({
  providers: [Provider.huawei],
});

const SAMPLE_STAT_TYPES = [StatisticsType.steps, StatisticsType.heartrate];

/**
 * Huawei is handled differently from Samsung in Spike:
 * - There is no separate “Huawei Health native SDK” bridge in this RN package like Samsung Health Data.
 * - You connect the user’s Huawei Health account via Spike’s cloud integration (OAuth URL), then read data
 *   with StatisticsFilter(providers: [Provider.huawei]) once the integration appears under user info.
 * - This matches Spike docs: “Integration URL” / GET …/integration/init_url — the SDK’s
 *   getIntegrationInitUrl({ provider: huawei }) asks Spike for the same kind of link (scoped to your
 *   connection user). Admin-console links often expire in minutes; generate a fresh one if needed.
 * - Set INTEGRATION_REDIRECT_URI in .env if your redirect must match a fixed URL (e.g. KareVault portal).
 * - On some Huawei devices you may also use Health Connect (Stats tab) if the phone has it; that path is
 *   separate from Provider.huawei.
 */
function HuaweiScreen(): React.JSX.Element {
  const [connection, setConnection] = useState<SpikeRNConnectionAPIv3>();
  const [errorMessage, setError] = useState<string | undefined>();
  const [userInfo, setUserInfo] = useState<UserInfoResponse>();
  const [statistics, setStatistics] = useState<Statistic[]>();
  const [loading, setLoading] = useState(false);

  const onConnect = async () => {
    setError(undefined);
    setUserInfo(undefined);
    setStatistics(undefined);
    console.log(`Huawei flow: connect as ${Config.APP_USER}`);
    try {
      setConnection(await createSpikeConnectionV3());
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    }
  };

  const onOpenHuaweiLink = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const redirect = Config.INTEGRATION_REDIRECT_URI?.trim();
      const url = await connection.getIntegrationInitUrl({
        provider: Provider.huawei,
        config:
          redirect && redirect.length > 0
            ? { redirectUri: redirect }
            : null,
      });
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        setError('Cannot open integration URL on this device.');
        return;
      }
      await Linking.openURL(url);
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    } finally {
      setLoading(false);
    }
  };

  const onGetUserInfo = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      setUserInfo(await connection.getUserInfo());
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    } finally {
      setLoading(false);
    }
  };

  const onGetHuaweiStats = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    setLoading(true);
    setStatistics(undefined);
    try {
      const end = new Date();
      const start = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate() - 14,
      );
      const stats = await connection.getStatistics({
        ofTypes: SAMPLE_STAT_TYPES,
        from: start,
        to: end,
        interval: StatisticsInterval.day,
        filter: HUAWEI_ONLY,
      });
      setStatistics(stats);
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    } finally {
      setLoading(false);
    }
  };

  const huaweiLinked =
    userInfo?.integratedProviders?.some(
      p => p.providerSlug === Provider.huawei,
    ) ?? false;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View style={styles.pad}>
          <Text style={styles.lead}>
            Same flow as Spike admin “Integration URL” and the REST
            init_url endpoint: open the link, finish Huawei authorization, get
            redirected to your configured app URL (e.g. KareVault portal).
            URLs from the console can expire quickly — use “Open Huawei
            integration” here for a fresh link tied to this app user. Optional:
            set INTEGRATION_REDIRECT_URI in .env to match your Spike integration
            settings.
          </Text>
          {Platform.OS === 'android' ? (
            <Text style={styles.note}>
              Huawei phones without Google services may not offer Health
              Connect; this tab is for Spike’s Huawei cloud provider, not
              HMS-only local APIs.
            </Text>
          ) : null}

          {errorMessage ? (
            <Text style={styles.err}>{errorMessage}</Text>
          ) : null}

          {!connection ? (
            <Button title="1. Connect to Spike" onPress={onConnect} />
          ) : (
            <View style={styles.gap}>
              <Text style={styles.ok}>Connected to Spike.</Text>
              <Button
                title="2. Open Huawei integration (browser)"
                onPress={onOpenHuaweiLink}
                disabled={loading}
              />
              <Button
                title="3. Refresh user info"
                onPress={onGetUserInfo}
                disabled={loading}
              />
              {userInfo ? (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Integration status</Text>
                  <Text
                    style={
                      huaweiLinked ? styles.statusOk : styles.statusWarn
                    }>
                    Huawei Health:{' '}
                    {huaweiLinked ? 'linked' : 'not linked yet — finish step 2'}
                  </Text>
                  <Text style={styles.monoSmall}>
                    Providers:{' '}
                    {userInfo.integratedProviders
                      ?.map(p => p.providerSlug)
                      .join(', ') || 'none'}
                  </Text>
                </View>
              ) : null}
              <Button
                title="4. Daily steps & HR stats (Huawei only)"
                onPress={onGetHuaweiStats}
                disabled={loading}
              />
              {loading ? (
                <View style={styles.row}>
                  <ActivityIndicator color="#007AFF" />
                  <Text style={styles.muted}>Working…</Text>
                </View>
              ) : null}
            </View>
          )}

          {statistics !== undefined ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Huawei-only statistics ({statistics.length})
              </Text>
              {statistics.length === 0 ? (
                <Text style={styles.muted}>No rows — link Huawei or widen range.</Text>
              ) : (
                statistics.map((s, i) => (
                  <View key={`${s.intervalStart}-${i}`} style={styles.statRow}>
                    <Text style={styles.statType}>{s.statisticType}</Text>
                    <Text style={styles.statVal}>
                      {s.statisticValue} {s.statisticUnit}
                    </Text>
                    <Text style={styles.muted}>
                      {new Date(s.intervalStart).toLocaleDateString()}
                    </Text>
                  </View>
                ))
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  pad: { padding: 12, gap: 10 },
  lead: { fontSize: 13, color: '#444', lineHeight: 20 },
  note: { fontSize: 12, color: '#666', lineHeight: 18 },
  err: { color: '#c00', marginBottom: 4 },
  ok: { color: '#080', fontWeight: '600' },
  gap: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muted: { fontSize: 12, color: '#666' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#ccc',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: { elevation: 2 },
    }),
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 6 },
  statusOk: { fontSize: 13, color: '#0a7a0a', fontWeight: '600' },
  statusWarn: { fontSize: 13, color: '#8a4b00' },
  monoSmall: { fontSize: 11, color: '#555', marginTop: 6 },
  statRow: {
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
  },
  statType: { fontSize: 12, color: '#333', fontWeight: '600' },
  statVal: { fontSize: 16, fontWeight: '700', color: '#111' },
});

export default HuaweiScreen;
