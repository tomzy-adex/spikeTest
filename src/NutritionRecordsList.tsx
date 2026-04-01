/* eslint-disable react-native/no-inline-styles */
import React, {useState, useEffect, useCallback} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NutritionRecordStatus} from 'react-native-spike-sdk';
import type {NutritionRecord} from 'react-native-spike-sdk';

type NutritionRecordsListProps = {
  onBack: () => void;
  onSelectRecord: (record: NutritionRecord) => void;
  onDelete: (id: string) => Promise<void>;
  onLoadRecords: () => Promise<NutritionRecord[]>;
};

function NutritionRecordsList({
  onBack,
  onSelectRecord,
  onDelete,
  onLoadRecords,
}: NutritionRecordsListProps): React.JSX.Element {
  const [nutritionRecords, setNutritionRecords] = useState<NutritionRecord[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorText, setErrorText] = useState<string | undefined>();

  const loadNutritionRecords = useCallback(
    async (isRefresh = false) => {
      if (isLoading && !isRefresh) {
        return;
      }

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorText(undefined);

      try {
        const records = await onLoadRecords();
        setNutritionRecords(records);
      } catch (error) {
        setErrorText(`Failed to load records: ${error}`);
      }

      setIsLoading(false);
      setIsRefreshing(false);
    },
    [onLoadRecords, isLoading],
  );

  useEffect(() => {
    loadNutritionRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deleteNutritionRecord = async (id: string) => {
    Alert.alert('Delete Record', 'Are you sure you want to delete this record?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await onDelete(id);
            // Remove from local array
            setNutritionRecords(prev =>
              prev.filter(record => record.recordId !== id),
            );
          } catch (error) {
            setErrorText(`Failed to delete record: ${error}`);
          }
        },
      },
    ]);
  };

  const renderItem = ({item}: {item: NutritionRecord}) => (
    <NutritionRecordRow
      record={item}
      onPress={() => onSelectRecord(item)}
      onDelete={() => deleteNutritionRecord(item.recordId)}
    />
  );

  const renderEmptyComponent = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No nutrition records found</Text>
        <Text style={styles.emptySubtext}>
          Records from the last 7 days will appear here
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Nutrition Records</Text>
        <View style={styles.placeholder} />
      </View>

      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

      <FlatList
        data={nutritionRecords}
        renderItem={renderItem}
        keyExtractor={item => item.recordId}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyComponent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadNutritionRecords(true)}
            tintColor="#007AFF"
          />
        }
      />
    </SafeAreaView>
  );
}

// --------------------------------- Row Component ---------------------------------

type NutritionRecordRowProps = {
  record: NutritionRecord;
  onPress: () => void;
  onDelete: () => void;
};

function NutritionRecordRow({
  record,
  onPress,
  onDelete,
}: NutritionRecordRowProps): React.JSX.Element {
  return (
    <TouchableOpacity style={styles.rowContainer} onPress={onPress}>
      <View style={styles.rowContent}>
        <View style={styles.rowHeader}>
          <Text style={styles.dishName} numberOfLines={1}>
            {record.dishName || 'Unknown Dish'}
          </Text>
          <StatusBadge status={record.status} />
        </View>

        <View style={styles.rowDetails}>
          {record.nutriScore && (
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>⭐</Text>
              <Text style={styles.detailText}>{record.nutriScore}</Text>
            </View>
          )}

          {record.consumedAt && (
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>🕐</Text>
              <Text style={styles.detailText}>
                {formatDate(record.consumedAt)}
              </Text>
            </View>
          )}
        </View>
      </View>

      <TouchableOpacity style={styles.deleteButton} onPress={onDelete}>
        <Text style={styles.deleteButtonText}>🗑️</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// --------------------------------- Status Badge ---------------------------------

function StatusBadge({
  status,
}: {
  status: NutritionRecordStatus;
}): React.JSX.Element {
  const getStatusInfo = () => {
    switch (status) {
      case NutritionRecordStatus.completed:
        return {text: '✓ Done', color: '#34C759', bgColor: '#E8F8ED'};
      case NutritionRecordStatus.processing:
        return {text: '⏳ Processing', color: '#FF9500', bgColor: '#FFF4E5'};
      case NutritionRecordStatus.pending:
        return {text: '⏸ Pending', color: '#007AFF', bgColor: '#E5F0FF'};
      case NutritionRecordStatus.failed:
        return {text: '✗ Failed', color: '#FF3B30', bgColor: '#FFE5E5'};
      default:
        return {text: '❓ Unknown', color: '#8E8E93', bgColor: '#F2F2F7'};
    }
  };

  const info = getStatusInfo();

  return (
    <View style={[styles.statusBadge, {backgroundColor: info.bgColor}]}>
      <Text style={[styles.statusText, {color: info.color}]}>{info.text}</Text>
    </View>
  );
}

// --------------------------------- Helpers ---------------------------------

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// --------------------------------- Styles ---------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 4,
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  placeholder: {
    width: 60,
  },
  errorText: {
    color: '#ff0000',
    padding: 16,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#666666',
    fontStyle: 'italic',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999999',
    marginTop: 8,
  },
  rowContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  rowContent: {
    flex: 1,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dishName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  rowDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#666666',
  },
  deleteButton: {
    justifyContent: 'center',
    paddingLeft: 12,
  },
  deleteButtonText: {
    fontSize: 20,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
});

export default NutritionRecordsList;

