/* eslint-disable react-native/no-inline-styles */
import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {NutritionRecordStatus} from 'react-native-spike-sdk';
import type {NutritionRecord} from 'react-native-spike-sdk';

type NutritionRecordDetailProps = {
  nutritionRecord: NutritionRecord;
  onBack: () => void;
  onDelete: (id: string) => void;
  onUpdateServingSize: (id: string, servingSize: number) => Promise<NutritionRecord>;
  onReloadRecord: (id: string) => Promise<NutritionRecord | null>;
};

function NutritionRecordDetail({
  nutritionRecord: initialRecord,
  onBack,
  onDelete,
  onUpdateServingSize,
  onReloadRecord,
}: NutritionRecordDetailProps): React.JSX.Element {
  const [nutritionRecord, setNutritionRecord] =
    useState<NutritionRecord>(initialRecord);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorText, setErrorText] = useState<string | undefined>();
  const [isEditingServingSize, setIsEditingServingSize] = useState(false);
  const [editedServingSize, setEditedServingSize] = useState('');
  const [isSavingServingSize, setIsSavingServingSize] = useState(false);

  const reloadNutritionRecord = async (isRefresh = false) => {
    if (isLoading) {
      return;
    }

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorText(undefined);

    try {
      const updatedRecord = await onReloadRecord(nutritionRecord.recordId);
      if (updatedRecord) {
        setNutritionRecord(updatedRecord);
      } else {
        setErrorText('Record not found');
      }
    } catch (error) {
      setErrorText(`Failed to reload: ${error}`);
    }

    setIsLoading(false);
    setIsRefreshing(false);
  };

  const startEditingServingSize = () => {
    setEditedServingSize(
      nutritionRecord.servingSize
        ? String(nutritionRecord.servingSize)
        : '',
    );
    setIsEditingServingSize(true);
  };

  const cancelEditingServingSize = () => {
    setIsEditingServingSize(false);
    setEditedServingSize('');
    setErrorText(undefined);
  };

  const saveServingSize = async () => {
    const servingSizeValue = parseFloat(editedServingSize);
    if (isNaN(servingSizeValue) || servingSizeValue <= 0) {
      setErrorText('Please enter a valid serving size');
      return;
    }

    setIsSavingServingSize(true);
    setErrorText(undefined);

    try {
      const updatedRecord = await onUpdateServingSize(
        nutritionRecord.recordId,
        servingSizeValue,
      );
      setNutritionRecord(updatedRecord);
      setIsEditingServingSize(false);
    } catch (error) {
      setErrorText(`Failed to update serving size: ${error}`);
    }

    setIsSavingServingSize(false);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Record',
      'Are you sure you want to delete this nutrition record?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete(nutritionRecord.recordId);
            onBack();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Nutrition Details</Text>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteHeaderButton}>
          <Text style={styles.deleteHeaderButtonText}>🗑️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => reloadNutritionRecord(true)}
            tintColor="#007AFF"
          />
        }>
        {/* Dish Information Section */}
        <SectionView header="Dish Information">
          {nutritionRecord.dishName && (
            <DetailRow label="Dish Name" value={nutritionRecord.dishName} />
          )}
          {nutritionRecord.dishDescription && (
            <DetailRow
              label="Description"
              value={nutritionRecord.dishDescription}
            />
          )}
          {nutritionRecord.dishNameTranslated && (
            <DetailRow
              label="Dish Name (Translated)"
              value={nutritionRecord.dishNameTranslated}
            />
          )}
          {nutritionRecord.dishDescriptionTranslated && (
            <DetailRow
              label="Description (Translated)"
              value={nutritionRecord.dishDescriptionTranslated}
            />
          )}
          {nutritionRecord.nutriScore && (
            <DetailRow label="Nutri-Score" value={nutritionRecord.nutriScore} />
          )}

          {/* Serving Size with Edit */}
          {nutritionRecord.unit && (
            <View style={styles.servingSizeContainer}>
              {isEditingServingSize ? (
                <View style={styles.editServingContainer}>
                  <Text style={styles.detailLabel}>Serving Size</Text>
                  <View style={styles.editServingRow}>
                    <TextInput
                      style={styles.servingSizeInput}
                      value={editedServingSize}
                      onChangeText={setEditedServingSize}
                      keyboardType="decimal-pad"
                      placeholder="Enter serving size"
                    />
                    <Text style={styles.unitText}>{nutritionRecord.unit}</Text>
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={saveServingSize}
                      disabled={isSavingServingSize || !editedServingSize}>
                      {isSavingServingSize ? (
                        <ActivityIndicator size="small" color="#007AFF" />
                      ) : (
                        <Text style={styles.saveButtonText}>Save</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={cancelEditingServingSize}
                      disabled={isSavingServingSize}>
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.servingSizeRow}>
                  <View style={styles.servingSizeInfo}>
                    <Text style={styles.detailLabel}>Serving Size</Text>
                    <Text style={styles.detailValue}>
                      {nutritionRecord.servingSize
                        ? `${nutritionRecord.servingSize} ${nutritionRecord.unit}`
                        : 'Not set'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={startEditingServingSize}>
                    <Text style={styles.editButtonText}>✏️</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </SectionView>

        {/* Nutritional Information Section */}
        {nutritionRecord.nutritionalFields &&
          Object.keys(nutritionRecord.nutritionalFields).length > 0 && (
            <SectionView header="Nutritional Information">
              {Object.entries(nutritionRecord.nutritionalFields)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, value]) => (
                  <View key={key} style={styles.nutritionalRow}>
                    <Text style={styles.nutritionalKey}>
                      {formatNutritionalKey(key)}
                    </Text>
                    <Text style={styles.nutritionalValue}>
                      {value?.toFixed(2)}
                    </Text>
                  </View>
                ))}
            </SectionView>
          )}

        {/* Ingredients Section */}
        {nutritionRecord.ingredients &&
          nutritionRecord.ingredients.length > 0 && (
            <SectionView
              header={`Ingredients (${nutritionRecord.ingredients.length})`}>
              {nutritionRecord.ingredients.map((ingredient, index) => (
                <View key={index} style={styles.ingredientRow}>
                  <Text style={styles.ingredientName}>
                    {ingredient.nameTranslated || ingredient.name}
                  </Text>
                  <Text style={styles.ingredientServing}>
                    {ingredient.servingSize.toFixed(1)} {ingredient.unit}
                  </Text>
                </View>
              ))}
            </SectionView>
          )}

        {/* Metadata Section */}
        <SectionView header="Metadata">
          <View style={styles.statusRow}>
            <Text style={styles.detailLabel}>Status</Text>
            <StatusBadge status={nutritionRecord.status} />
          </View>
          <DetailRow label="Record ID" value={nutritionRecord.recordId} />
          <DetailRow
            label="Uploaded"
            value={formatDateTime(nutritionRecord.uploadedAt)}
          />
          <DetailRow
            label="Modified"
            value={formatDateTime(nutritionRecord.modifiedAt)}
          />
          {nutritionRecord.consumedAt && (
            <DetailRow
              label="Consumed"
              value={formatDateTime(nutritionRecord.consumedAt)}
            />
          )}
          {nutritionRecord.failureReason && (
            <DetailRow
              label="Failure Reason"
              value={nutritionRecord.failureReason}
            />
          )}
        </SectionView>

        {/* Error Section */}
        {errorText && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{errorText}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// --------------------------------- Section Component ---------------------------------

type SectionViewProps = {
  header: string;
  children: React.ReactNode;
};

function SectionView({header, children}: SectionViewProps): React.JSX.Element {
  return (
    <View style={styles.sectionContainer}>
      {header && <Text style={styles.sectionHeader}>{header}</Text>}
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

// --------------------------------- Detail Row Component ---------------------------------

type DetailRowProps = {
  label: string;
  value: string;
};

function DetailRow({label, value}: DetailRowProps): React.JSX.Element {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} selectable>
        {value}
      </Text>
    </View>
  );
}

// --------------------------------- Status Badge Component ---------------------------------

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

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatNutritionalKey(key: string): string {
  // Convert snake_case to Title Case
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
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
  deleteHeaderButton: {
    padding: 4,
  },
  deleteHeaderButtonText: {
    fontSize: 20,
  },
  scrollContent: {
    padding: 16,
  },
  sectionContainer: {
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666666',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionContent: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    overflow: 'hidden',
  },
  detailRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  detailLabel: {
    fontSize: 12,
    color: '#888888',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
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
  nutritionalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  nutritionalKey: {
    fontSize: 15,
    flex: 1,
  },
  nutritionalValue: {
    fontSize: 15,
    color: '#666666',
  },
  ingredientRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  ingredientName: {
    fontSize: 15,
    fontWeight: '500',
  },
  ingredientServing: {
    fontSize: 13,
    color: '#888888',
    marginTop: 4,
  },
  servingSizeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  servingSizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  servingSizeInfo: {
    flex: 1,
  },
  editButton: {
    padding: 8,
  },
  editButtonText: {
    fontSize: 16,
  },
  editServingContainer: {
    width: '100%',
  },
  editServingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    flexWrap: 'wrap',
    gap: 8,
  },
  servingSizeInput: {
    flex: 1,
    minWidth: 80,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
  },
  unitText: {
    fontSize: 15,
    color: '#666666',
  },
  saveButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 6,
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cancelButtonText: {
    color: '#666666',
    fontSize: 14,
  },
  errorContainer: {
    backgroundColor: '#FFE5E5',
    padding: 16,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
  },
});

export default NutritionRecordDetail;

