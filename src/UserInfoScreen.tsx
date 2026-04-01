/* eslint-disable react-native/no-inline-styles */
import React, {useState} from 'react';
import {
  Button,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Config from 'react-native-config';
import { SpikeRNConnectionAPIv3, UserInfoResponse } from 'react-native-spike-sdk';
import { createSpikeConnectionV3 } from './createSpikeConnectionV3';

function UserInfoScreen(): React.JSX.Element {
  const [connectionV3, setConnectionV3] = useState<SpikeRNConnectionAPIv3>();
  const [errorMessage, setError] = useState<string | undefined>();

  const onConnect = async () => {
    console.log(`Start connection for ${Config.APP_USER}`);

    try {
      const connection = await createSpikeConnectionV3();

      setConnectionV3(connection);
    } catch (error) {
      console.log(`${error}`);
      setError(`${error}`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View style={styles.content}>
          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          {connectionV3 ? (
            <UserInfoView
              spikeConnection={connectionV3}
              onError={error => {
                setError(error);
                console.log(error);
              }}
            />
          ) : (
            <Button title="Connect" onPress={onConnect} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type UserInfoViewProps = {
  spikeConnection: SpikeRNConnectionAPIv3;
  onError: (error: string | undefined) => void;
};

function UserInfoView({
  spikeConnection,
  onError,
}: UserInfoViewProps): React.JSX.Element {
  const [userInfo, setUserInfo] = useState<UserInfoResponse>();
  const [loading, setLoading] = useState(false);

  const onGetUserInfo = async () => {
    try {
      setLoading(true);
      setUserInfo(undefined);

      const info = await spikeConnection.getUserInfo();
      setUserInfo(info);
    } catch (error) {
      onError(`${error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Button
        title={loading ? 'Loading...' : 'Get User Info'}
        onPress={onGetUserInfo}
        disabled={loading}
      />

      {userInfo ? (
        <View style={styles.infoContainer}>
          <Text style={styles.sectionTitle}>User Information</Text>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Application ID:</Text>
            <Text style={styles.value}>{userInfo.applicationId}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>User ID:</Text>
            <Text style={styles.value}>{userInfo.applicationUserId}</Text>
          </View>

          <Text style={styles.sectionTitle}>Integrated Providers</Text>

          {userInfo.integratedProviders &&
          userInfo.integratedProviders.length > 0 ? (
            userInfo.integratedProviders.map((provider, index) => (
              <View key={index} style={styles.providerCard}>
                <View style={styles.infoRow}>
                  <Text style={styles.label}>Provider:</Text>
                  <Text style={styles.value}>{provider.providerSlug}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.label}>Integration ID:</Text>
                  <Text style={styles.value}>
                    {provider.providerIntegrationId}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.label}>Status:</Text>
                  <Text
                    style={[
                      styles.value,
                      provider.isIntegrationBroken
                        ? styles.statusBroken
                        : styles.statusOk,
                    ]}>
                    {provider.isIntegrationBroken ? '❌ Broken' : '✅ Active'}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.noProviders}>No integrated providers</Text>
          )}

          <Text style={styles.sectionTitle}>Raw Response</Text>
          <Text style={styles.rawJson}>
            {JSON.stringify(userInfo, null, 2)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  errorText: {
    color: '#ff0000',
    marginBottom: 16,
  },
  infoContainer: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    color: '#333',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  label: {
    fontWeight: '600',
    marginRight: 8,
    color: '#666',
  },
  value: {
    flex: 1,
    color: '#333',
  },
  providerCard: {
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  statusOk: {
    color: '#28a745',
  },
  statusBroken: {
    color: '#dc3545',
  },
  noProviders: {
    color: '#888',
    fontStyle: 'italic',
  },
  rawJson: {
    fontFamily: 'monospace',
    fontSize: 12,
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    color: '#333',
  },
});

export default UserInfoScreen;
