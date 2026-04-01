/* eslint-disable react-native/no-inline-styles */
import React, {useState} from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import StatisticsScreen from './src/StatisticsScreen';
import ActivitiesScreen from './src/ActivitiesScreen';
import SleepScreen from './src/SleepScreen';
import BackgrounScreen from './src/BackgroundScreen';
import NutritionScreen from './src/NutritionScreen';
import UserInfoScreen from './src/UserInfoScreen';
import SamsungHealthScreen from './src/SamsungHealthScreen';
import HuaweiScreen from './src/HuaweiScreen';

enum Tab {
  statistics = 'statistics',
  activities = 'activities',
  sleep = 'sleep',
  background = 'background',
  nutrition = 'nutrition',
  userInfo = 'userInfo',
  samsungHealth = 'samsungHealth',
  huawei = 'huawei',
}

// ------------------------------- READ ME -------------------------------
//
// For examples of using SpikeSDK see:
// - Statistics like steps, distance etc.:  src/StatisticsScreen.tsx
// - Workouts: src/ActivitiesScreen.tsx
// - Sleep: src/SleepScreen.tsx
// - Background delivery: src/BackgroundScreen.tsx
// - Nutrition AI: src/NutritionScreen.tsx
// - User info & integrations: src/UserInfoScreen.tsx
// - Samsung Health Data (Android): src/SamsungHealthScreen.tsx
// - Huawei Health (cloud OAuth via Spike): src/HuaweiScreen.tsx
//
// ------------------------------------------------------------------------

function App(): React.JSX.Element {
  const [selectedTab, setSelectedTab] = useState<Tab>(Tab.statistics);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {selectedTab === Tab.statistics && <StatisticsScreen />}
        {selectedTab === Tab.activities && <ActivitiesScreen />}
        {selectedTab === Tab.sleep && <SleepScreen />}
        {selectedTab === Tab.background && <BackgrounScreen />}
        {selectedTab === Tab.nutrition && <NutritionScreen />}
        {selectedTab === Tab.userInfo && <UserInfoScreen />}
        {selectedTab === Tab.samsungHealth && <SamsungHealthScreen />}
        {selectedTab === Tab.huawei && <HuaweiScreen />}
      </View>

      <View style={styles.tabBar}>
        <TabButton
          title="Stats"
          icon="📊"
          isSelected={selectedTab === Tab.statistics}
          onPress={() => setSelectedTab(Tab.statistics)}
        />
        <TabButton
          title="Activities"
          icon="🏃"
          isSelected={selectedTab === Tab.activities}
          onPress={() => setSelectedTab(Tab.activities)}
        />
        <TabButton
          title="Sleep"
          icon="😴"
          isSelected={selectedTab === Tab.sleep}
          onPress={() => setSelectedTab(Tab.sleep)}
        />
        <TabButton
          title="Background"
          icon="🔄"
          isSelected={selectedTab === Tab.background}
          onPress={() => setSelectedTab(Tab.background)}
        />
        <TabButton
          title="Nutrition"
          icon="🍽️"
          isSelected={selectedTab === Tab.nutrition}
          onPress={() => setSelectedTab(Tab.nutrition)}
        />
        <TabButton
          title="User"
          icon="👤"
          isSelected={selectedTab === Tab.userInfo}
          onPress={() => setSelectedTab(Tab.userInfo)}
        />
        <TabButton
          title="Samsung"
          icon="⌚"
          isSelected={selectedTab === Tab.samsungHealth}
          onPress={() => setSelectedTab(Tab.samsungHealth)}
        />
        <TabButton
          title="Huawei"
          icon="📱"
          isSelected={selectedTab === Tab.huawei}
          onPress={() => setSelectedTab(Tab.huawei)}
        />
      </View>
    </SafeAreaView>
  );
}

type TabButtonProps = {
  title: string;
  icon: string;
  isSelected: boolean;
  onPress: () => void;
};

function TabButton({
  title,
  icon,
  isSelected,
  onPress,
}: TabButtonProps): React.JSX.Element {
  return (
    <TouchableOpacity
      style={[styles.tabButton, isSelected && styles.tabButtonSelected]}
      onPress={onPress}>
      <Text style={styles.tabIcon}>{icon}</Text>
      <Text
        style={[styles.tabTitle, isSelected && styles.tabTitleSelected]}
        numberOfLines={1}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingBottom: 4,
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  tabButtonSelected: {
    // Selected state handled by text color
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  tabTitle: {
    fontSize: 10,
    color: '#888888',
  },
  tabTitleSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default App;
