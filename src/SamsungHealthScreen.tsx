/* eslint-disable react-native/no-inline-styles */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Config from 'react-native-config';
import {
  MetricType,
  Provider,
  type SamsungHealthDataAvailability,
  SamsungHealthDataAvailabilityStatus,
  SpikeRNConnectionAPIv3,
  StatisticsFilter,
  StatisticsInterval,
  StatisticsType,
  type SpikeRecord,
} from 'react-native-spike-sdk';
import type { Statistic } from 'react-native-spike-sdk/lib/typescript/v3/DataModels/Statistic';
import { createSpikeConnectionV3 } from './createSpikeConnectionV3';

const SAMSUNG_ONLY = new StatisticsFilter({
  providers: [Provider.samsungHealthData],
});

const STAT_TYPES = [
  StatisticsType.steps,
  StatisticsType.caloriesBurnedTotal,
  StatisticsType.sleepDurationTotal,
];
const HEART_RATE_STAT_TYPES = [
  StatisticsType.heartrate,
  StatisticsType.heartrateMin,
  StatisticsType.heartrateMax,
];
/** Include HR stats here so Samsung can grant `heart_rate_READ` (not only metricTypes). */
const PERMISSION_STATISTIC_TYPES: StatisticsType[] = Array.from(
  new Set<StatisticsType>([...STAT_TYPES, ...HEART_RATE_STAT_TYPES]),
);
/** Types valid for `getRecords`. Breathing rate must use getActivities / getSleep / getUserProperties. */
const RECORD_METRIC_TYPES = [
  MetricType.heartrate,
  MetricType.spo2,
  MetricType.skinTemperature,
];

const STAT_LABELS: Record<string, string> = {
  [StatisticsType.steps]: 'Steps',
  [StatisticsType.caloriesBurnedTotal]: 'Calories burned',
  [StatisticsType.sleepDurationTotal]: 'Sleep duration',
  [StatisticsType.heartrate]: 'Heart rate (avg)',
  [StatisticsType.heartrateMin]: 'Heart rate (min)',
  [StatisticsType.heartrateMax]: 'Heart rate (max)',
};

const STAT_ICONS: Record<string, string> = {
  [StatisticsType.steps]: '👟',
  [StatisticsType.caloriesBurnedTotal]: '🔥',
  [StatisticsType.sleepDurationTotal]: '😴',
  [StatisticsType.heartrate]: '❤️',
  [StatisticsType.heartrateMin]: '💙',
  [StatisticsType.heartrateMax]: '💗',
};

function isHeartRateReadGranted(granted: string[]): boolean {
  return granted.some(g => {
    const u = g.toUpperCase();
    return (
      u.includes('HEART') &&
      u.includes('RATE') &&
      u.includes('READ')
    );
  });
}

function isBloodOxygenReadGranted(granted: string[]): boolean {
  return granted.some(g => {
    const u = g.toUpperCase();
    if (!u.includes('READ')) {
      return false;
    }
    return (
      u.includes('BLOOD_OXYGEN') ||
      u.includes('BLOOD OXYGEN') ||
      u.includes('SPO2')
    );
  });
}

function formatDayLabel(intervalStartIso: string): string {
  const d = new Date(intervalStartIso);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatShortInterval(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  return `${start.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} → ${end.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
}

type StatisticCardGroupProps = {
  type: StatisticsType;
  rows: Statistic[];
  dayGranularity: boolean;
};

function StatisticCardGroup({
  type,
  rows,
  dayGranularity,
}: StatisticCardGroupProps): React.JSX.Element {
  const label = STAT_LABELS[type] ?? type;
  const icon = STAT_ICONS[type] ?? '📊';
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricCardHeader}>
        <Text style={styles.metricIconWrap} accessibilityLabel={label}>
          {icon}
        </Text>
        <View style={styles.metricCardHeaderText}>
          <Text style={styles.metricCardTitle}>{label}</Text>
          <Text style={styles.metricCardSubtitle}>
            {dayGranularity
              ? 'One value per calendar day (newest first). Different days explain different numbers.'
              : 'One bucket per interval (newest first).'}
          </Text>
        </View>
      </View>
      {rows.map((item, idx) => (
        <View
          key={`${item.intervalStart}-${idx}`}
          style={styles.dayRow}>
          <Text style={styles.dayRowDate}>
            {dayGranularity
              ? formatDayLabel(item.intervalStart)
              : formatShortInterval(item.intervalStart, item.intervalEnd)}
          </Text>
          <Text style={styles.dayRowValue}>
            {Number.isFinite(item.statisticValue)
              ? Math.round(item.statisticValue * 100) / 100
              : item.statisticValue}{' '}
            <Text style={styles.dayRowUnit}>{item.statisticUnit}</Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

function emptyStatisticMessage(type: StatisticsType): { main: string; sub?: string } {
  if (type === StatisticsType.steps) {
    return { main: '0', sub: 'steps — no data in range' };
  }
  if (type === StatisticsType.caloriesBurnedTotal) {
    return { main: '0', sub: 'kcal — no data in range' };
  }
  return { main: 'No data found' };
}

function EmptyStatisticCard({ type, dayGranularity }: { type: StatisticsType; dayGranularity: boolean }): React.JSX.Element {
  const label = STAT_LABELS[type] ?? type;
  const icon = STAT_ICONS[type] ?? '📊';
  const { main, sub } = emptyStatisticMessage(type);
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricCardHeader}>
        <Text style={styles.metricIconWrap} accessibilityLabel={label}>
          {icon}
        </Text>
        <View style={styles.metricCardHeaderText}>
          <Text style={styles.metricCardTitle}>{label}</Text>
          <Text style={styles.metricCardSubtitle}>
            {dayGranularity
              ? 'One value per calendar day (newest first).'
              : 'One bucket per interval (newest first).'}
          </Text>
        </View>
      </View>
      <View style={styles.emptyRow}>
        <Text style={styles.emptyMain}>{main}</Text>
        {sub ? <Text style={styles.emptySub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

function statisticsRowsByType(
  items: Statistic[],
): Map<string, Statistic[]> {
  const map = new Map<string, Statistic[]>();
  for (const s of items) {
    const k = s.statisticType as string;
    const arr = map.get(k) ?? [];
    arr.push(s);
    map.set(k, arr);
  }
  for (const arr of map.values()) {
    arr.sort(
      (a, b) =>
        new Date(b.intervalStart).getTime() -
        new Date(a.intervalStart).getTime(),
    );
  }
  return map;
}

function formatRecordMetrics(metrics: Record<string, number> | null): string {
  if (!metrics || Object.keys(metrics).length === 0) {
    return 'No data found';
  }
  return Object.entries(metrics)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');
}

function VitalRecordCard({
  record,
  index,
}: {
  record: SpikeRecord;
  index: number;
}): React.JSX.Element {
  const keys = record.metrics ? Object.keys(record.metrics).map(k => k.toLowerCase()) : [];
  const icon = keys.some(k => k.includes('spo2'))
    ? '🫁'
    : keys.some(k => k.includes('heart'))
      ? '❤️'
      : keys.some(k => k.includes('skin') || k.includes('temp'))
        ? '🌡️'
        : '📋';
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricCardHeader}>
        <Text style={styles.metricIconWrap}>{icon}</Text>
        <View style={styles.metricCardHeaderText}>
          <Text style={styles.metricCardTitle}>Record {index + 1}</Text>
          <Text style={styles.metricCardSubtitle}>
            {new Date(record.startAt).toLocaleString()}
            {record.endAt ? ` → ${new Date(record.endAt).toLocaleString()}` : ''}
          </Text>
        </View>
      </View>
      <Text style={styles.recordMetrics}>{formatRecordMetrics(record.metrics)}</Text>
    </View>
  );
}

function SamsungHealthScreen(): React.JSX.Element {
  const [connection, setConnection] = useState<SpikeRNConnectionAPIv3>();
  const [availability, setAvailability] =
    useState<SamsungHealthDataAvailability>();
  const [integrationEnabled, setIntegrationEnabled] = useState(false);
  const [permissionsDone, setPermissionsDone] = useState(false);
  const [errorMessage, setError] = useState<string | undefined>();
  const [statistics, setStatistics] = useState<Statistic[]>();
  const [heartRateStatistics, setHeartRateStatistics] = useState<Statistic[]>();
  const [records, setRecords] = useState<SpikeRecord[]>();
  const [loadingStatistics, setLoadingStatistics] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [grantedSamsungPermissions, setGrantedSamsungPermissions] = useState<
    string[]
  >([]);

  const onConnect = async () => {
    setError(undefined);
    console.log(`Samsung Health flow: connect as ${Config.APP_USER}`);
    try {
      const conn = await createSpikeConnectionV3();
      setConnection(conn);
      setAvailability(undefined);
      setIntegrationEnabled(false);
      setPermissionsDone(false);
      setStatistics(undefined);
      setHeartRateStatistics(undefined);
      setRecords(undefined);
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    }
  };

  const onCheckAvailability = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    try {
      const a = await connection.checkSamsungHealthDataAvailability();
      setAvailability(a);
      if (a.status !== SamsungHealthDataAvailabilityStatus.installed) {
        setError(
          `Samsung Health Data not ready: ${a.status}` +
            (a.message ? ` — ${a.message}` : '') +
            (a.errorCode ? ` (code ${a.errorCode})` : ''),
        );
      }
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    }
  };

  const onEnableIntegration = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    try {
      await connection.enableSamsungHealthDataIntegration();
      setIntegrationEnabled(true);
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    }
  };

  const onRequestPermissions = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    try {
      const grantedNow = await connection.requestPermissionsFromSamsungHealthData({
        statisticTypes: PERMISSION_STATISTIC_TYPES,
        metricTypes: RECORD_METRIC_TYPES,
      });
      const grantedAll = await connection.getGrantedSamsungHealthDataPermissions();
      setGrantedSamsungPermissions(grantedAll);
      console.log('[SamsungHealth] granted now:', grantedNow);
      console.log('[SamsungHealth] granted all:', grantedAll);
      setPermissionsDone(true);
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    }
  };

  const onGetStatistics = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    setLoadingStatistics(true);
    setStatistics(undefined);
    try {
      const end = new Date();
      const start = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate() - 14,
      );
      const stats = await connection.getStatistics({
        ofTypes: STAT_TYPES,
        from: start,
        to: end,
        interval: StatisticsInterval.day,
        filter: SAMSUNG_ONLY,
      });
      setStatistics(stats);
      console.log(
        '[SamsungHealth] getStatistics count:',
        Array.isArray(stats) ? stats.length : 'n/a',
      );
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    } finally {
      setLoadingStatistics(false);
    }
  };

  const onGetHeartRateStatistics = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    setLoadingStatistics(true);
    setHeartRateStatistics(undefined);
    try {
      const end = new Date();
      const start = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate() - 14,
      );
      const stats = await connection.getStatistics({
        ofTypes: HEART_RATE_STAT_TYPES,
        from: start,
        to: end,
        interval: StatisticsInterval.hour,
        filter: SAMSUNG_ONLY,
      });
      setHeartRateStatistics(stats);
      console.log(
        '[SamsungHealth] getHeartRateStatistics count:',
        Array.isArray(stats) ? stats.length : 'n/a',
      );
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    } finally {
      setLoadingStatistics(false);
    }
  };

  const onGetRecords = async () => {
    if (!connection) {
      return;
    }
    setError(undefined);
    setLoadingRecords(true);
    setRecords(undefined);
    try {
      const end = new Date();
      const start = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate() - 7,
      );
      const recsSamsungOnly = await connection.getRecords({
        ofTypes: RECORD_METRIC_TYPES,
        from: start,
        to: end,
        filter: SAMSUNG_ONLY,
      });
      console.log(
        '[SamsungHealth] getRecords samsung-only count:',
        Array.isArray(recsSamsungOnly) ? recsSamsungOnly.length : 'n/a',
      );

      // Some Samsung-backed heart rate points can come through without
      // samsungHealthData provider tagging. If samsung-only is empty,
      // run one fallback query so user still sees samples.
      if (Array.isArray(recsSamsungOnly) && recsSamsungOnly.length === 0) {
        const recsAnyProvider = await connection.getRecords({
          ofTypes: RECORD_METRIC_TYPES,
          from: start,
          to: end,
          filter: null,
        });
        setRecords(recsAnyProvider);
        console.log(
          '[SamsungHealth] getRecords any-provider count:',
          Array.isArray(recsAnyProvider) ? recsAnyProvider.length : 'n/a',
        );
      } else {
        setRecords(recsSamsungOnly);
      }
      console.log(
        '[SamsungHealth] getRecords count:',
        Array.isArray(recsSamsungOnly) ? recsSamsungOnly.length : 'n/a',
      );
    } catch (e) {
      setError(`${e}`);
      console.log(`${e}`);
    } finally {
      setLoadingRecords(false);
    }
  };

  if (Platform.OS !== 'android') {
    return (
      <SafeAreaView>
        <ScrollView contentInsetAdjustmentBehavior="automatic">
          <Text style={{padding: 16}}>
            Samsung Health Data is only available on Android. Use a physical
            Samsung or Android phone with Samsung Health 6.30.2+.
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View style={{padding: 12, gap: 8}}>
          <Text style={{fontSize: 13, color: '#444', marginBottom: 4}}>
            After your watch syncs to Samsung Health: connect → check
            availability → enable integration → request permissions → fetch
            data. For dev testing, enable Samsung Health developer mode (see
            Spike Samsung Health docs). Breathing rate is not available via
            getRecords — use Spike getActivities / getSleep / getUserProperties.
          </Text>

          {errorMessage ? (
            <Text style={{color: '#c00', marginBottom: 8}}>{errorMessage}</Text>
          ) : null}

          {availability?.errorCode === 2003 ||
          errorMessage?.includes('2003') ? (
            <Text style={{fontSize: 12, color: '#333', marginBottom: 12}}>
              Error 2003 means Samsung Health has no access policy for this app
              package (e.g. com.spikernv3). For local testing, enable developer
              mode in Samsung Health: ⋮ → Settings → About Samsung Health → tap
              the version line 10+ times → Developer mode (Samsung Health Data
              SDK) → turn on developer data read. Fully quit Samsung Health and
              your app, then try step 2 again. For production builds you need
              Samsung Health Data registration / partnership so your package
              name and signing certificate match what Samsung allows.
            </Text>
          ) : null}

          {!connection ? (
            <Button title="1. Connect to Spike" onPress={onConnect} />
          ) : (
            <View style={{gap: 10}}>
              <Text style={{color: '#080'}}>Connected to Spike.</Text>

              <Button title="2. Check Samsung Health availability" onPress={onCheckAvailability} />

              {availability ? (
                <Text style={{fontSize: 12, color: '#333'}}>
                  Status: {availability.status}
                  {availability.message ? ` — ${availability.message}` : ''}
                </Text>
              ) : null}

              {availability?.status ===
              SamsungHealthDataAvailabilityStatus.installed ? (
                <>
                  {!integrationEnabled ? (
                    <Button
                      title="3. Enable Samsung Health integration"
                      onPress={onEnableIntegration}
                    />
                  ) : (
                    <Text style={{color: '#080'}}>
                      Samsung Health integration enabled.
                    </Text>
                  )}

                  {integrationEnabled && !permissionsDone ? (
                    <Button
                      title="4. Request Samsung Health permissions"
                      onPress={onRequestPermissions}
                    />
                  ) : null}

                  {permissionsDone ? (
                    <View>
                      <Text style={{color: '#080'}}>
                        Permission step completed (user may have granted a
                        subset).
                      </Text>
                      <Text style={styles.permissionKeyLine}>
                        <Text style={styles.permissionKeyLabel}>
                          heart_rate_READ:{' '}
                        </Text>
                        {isHeartRateReadGranted(grantedSamsungPermissions) ? (
                          <Text style={styles.permissionGranted}>Granted</Text>
                        ) : (
                          <Text style={styles.permissionMissing}>
                            Not granted — tap 4 again; HR stats are included in
                            the permission request.
                          </Text>
                        )}
                      </Text>
                      <Text style={styles.permissionKeyLine}>
                        <Text style={styles.permissionKeyLabel}>
                          blood_oxygen_READ:{' '}
                        </Text>
                        {isBloodOxygenReadGranted(grantedSamsungPermissions) ? (
                          <Text style={styles.permissionGranted}>Granted</Text>
                        ) : (
                          <Text style={styles.permissionMissing}>
                            Not granted — tap 4 again (SpO2 requested via
                            metrics).
                          </Text>
                        )}
                      </Text>
                      <Text style={{fontSize: 12, color: '#333'}}>
                        All granted:{' '}
                        {grantedSamsungPermissions.length > 0
                          ? grantedSamsungPermissions.join(', ')
                          : '0 — none returned'}
                      </Text>
                    </View>
                  ) : null}

                  {integrationEnabled && permissionsDone ? (
                    <>
                      <Button
                        title="5. Get daily statistics (Samsung Health only)"
                        onPress={onGetStatistics}
                        disabled={loadingStatistics}
                      />
                      <Button
                        title="5b. Get heart rate statistics (Samsung Health only)"
                        onPress={onGetHeartRateStatistics}
                        disabled={loadingStatistics}
                      />
                      {loadingStatistics ? (
                        <View style={styles.loadingRow}>
                          <ActivityIndicator color="#007AFF" />
                          <Text style={styles.loadingLabel}>
                            Loading statistics…
                          </Text>
                        </View>
                      ) : null}
                      <Button
                        title="6. Get vital records (HR / SpO2 / skin temp)"
                        onPress={onGetRecords}
                        disabled={loadingRecords}
                      />
                      {loadingRecords ? (
                        <View style={styles.loadingRow}>
                          <ActivityIndicator color="#007AFF" />
                          <Text style={styles.loadingLabel}>
                            Loading records…
                          </Text>
                        </View>
                      ) : null}
                    </>
                  ) : null}
                </>
              ) : null}
            </View>
          )}

          {statistics !== undefined ? (
            <View style={styles.resultBox}>
              <Text style={styles.resultHeading}>
                Daily statistics (Samsung Health){' '}
                <Text style={styles.resultCount}>({statistics.length})</Text>
              </Text>
              <View style={styles.cardsColumn}>
                {STAT_TYPES.map(type => {
                  const rows =
                    statisticsRowsByType(statistics).get(type as string) ?? [];
                  return rows.length > 0 ? (
                    <StatisticCardGroup
                      key={type as string}
                      type={type}
                      rows={rows}
                      dayGranularity
                    />
                  ) : (
                    <EmptyStatisticCard
                      key={type as string}
                      type={type}
                      dayGranularity
                    />
                  );
                })}
              </View>
              {statistics.length === 0 ? (
                <Text style={styles.resultBody}>
                  No API rows in range — cards above show 0 / no data. Sync
                  Samsung Health and confirm permissions.
                </Text>
              ) : null}
            </View>
          ) : null}
          {heartRateStatistics !== undefined ? (
            <View style={styles.resultBox}>
              <Text style={styles.resultHeading}>
                Heart rate statistics (Samsung Health){' '}
                <Text style={styles.resultCount}>
                  ({heartRateStatistics.length})
                </Text>
              </Text>
              <View style={styles.cardsColumn}>
                {HEART_RATE_STAT_TYPES.map(type => {
                  const rows =
                    statisticsRowsByType(heartRateStatistics).get(
                      type as string,
                    ) ?? [];
                  return rows.length > 0 ? (
                    <StatisticCardGroup
                      key={type as string}
                      type={type}
                      rows={rows}
                      dayGranularity={false}
                    />
                  ) : (
                    <EmptyStatisticCard
                      key={type as string}
                      type={type}
                      dayGranularity={false}
                    />
                  );
                })}
              </View>
              {heartRateStatistics.length === 0 ? (
                <Text style={styles.resultBody}>
                  No heart rate statistics rows — cards show no data. Ensure
                  heart_rate_READ is granted and data exists in Samsung Health.
                </Text>
              ) : null}
            </View>
          ) : null}
          {records !== undefined ? (
            <View style={styles.resultBox}>
              <Text style={styles.resultHeading}>
                Vital records (Samsung Health){' '}
                <Text style={styles.resultCount}>({records.length})</Text>
              </Text>
              {records.length === 0 ? (
                <Text style={styles.resultBody}>
                  0 records — no data found in this range. If Samsung Health
                  shows values, confirm blood_oxygen_READ / heart_rate_READ and
                  try again (step 4). Fallback to any provider is already used
                  when Samsung-only is empty.
                </Text>
              ) : (
                <View style={styles.cardsColumn}>
                  {records.slice(0, 40).map((r, i) => (
                    <VitalRecordCard key={r.recordId} record={r} index={i} />
                  ))}
                  {records.length > 40 ? (
                    <Text style={styles.resultBody}>
                      Showing first 40 of {records.length} records.
                    </Text>
                  ) : null}
                </View>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 6,
  },
  loadingLabel: {
    fontSize: 14,
    color: '#333',
  },
  resultBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#e8e8e8',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#999',
  },
  resultHeading: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
    marginBottom: 8,
  },
  resultCount: {
    fontWeight: '400',
    color: '#333',
  },
  resultBody: {
    fontSize: 13,
    color: '#222',
    lineHeight: 20,
  },
  cardsColumn: {
    gap: 12,
  },
  metricCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#d8d8d8',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  metricCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 12,
  },
  metricIconWrap: {
    fontSize: 28,
    lineHeight: 34,
    width: 40,
    textAlign: 'center',
  },
  metricCardHeaderText: {
    flex: 1,
  },
  metricCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  metricCardSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    lineHeight: 16,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e8e8e8',
  },
  dayRowDate: {
    flex: 1,
    fontSize: 13,
    color: '#444',
    marginRight: 8,
  },
  dayRowValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111',
  },
  dayRowUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: '#555',
  },
  recordMetrics: {
    fontSize: 13,
    color: '#333',
    lineHeight: 18,
  },
  permissionKeyLine: {
    fontSize: 12,
    color: '#333',
    marginTop: 4,
    lineHeight: 18,
  },
  permissionKeyLabel: {
    fontWeight: '600',
    color: '#222',
  },
  permissionGranted: {
    color: '#0a7a0a',
    fontWeight: '600',
  },
  permissionMissing: {
    color: '#8a4b00',
  },
  emptyRow: {
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e8e8e8',
  },
  emptyMain: {
    fontSize: 20,
    fontWeight: '700',
    color: '#666',
  },
  emptySub: {
    fontSize: 13,
    color: '#888',
    marginTop: 4,
  },
});

export default SamsungHealthScreen;
