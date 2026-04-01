/* eslint-disable react-native/no-inline-styles */
import React, {useState} from 'react';
import {
  ActivityIndicator,
  Button,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Config from 'react-native-config';
import {
  SpikeRNConnectionAPIv3,
  NutritionRecordAnalysisMode,
  NutritionalField,
} from 'react-native-spike-sdk';
import { createSpikeConnectionV3 } from './createSpikeConnectionV3';
import type {
  NutritionRecord,
  NutritionalAnalysisConfig,
} from 'react-native-spike-sdk';
import {
  launchCamera,
  launchImageLibrary,
  ImagePickerResponse,
} from 'react-native-image-picker';
import NutritionRecordsList from './NutritionRecordsList';
import NutritionRecordDetail from './NutritionRecordDetail';

// --------------------------------- MAIN SCREEN ---------------------------------
function NutritionScreen(): React.JSX.Element {
  const [connectionV3, setConnectionV3] = useState<SpikeRNConnectionAPIv3>();
  const [errorMessage, setError] = useState<string | undefined>();
  const [selectedImage, setSelectedImage] = useState<string | undefined>();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [nutritionRecord, setNutritionRecord] = useState<
    NutritionRecord | undefined
  >();
  const [showRecordsList, setShowRecordsList] = useState(false);

  // ---------------------------- STEP 1: Connect ----------------------------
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

  // ---------------------------- STEP 2: Select Image ----------------------------
  const handleImageResponse = async (response: ImagePickerResponse) => {
    if (response.didCancel) {
      return;
    }

    if (response.errorCode) {
      setError(`Image picker error: ${response.errorMessage}`);
      return;
    }

    if (response.assets && response.assets.length > 0) {
      const asset = response.assets[0];
      if (asset.base64) {
        setSelectedImage(asset.uri);
        await analyzeImage(asset.base64);
      } else {
        setError('Failed to get image data');
      }
    }
  };

  const onSelectFromCamera = () => {
    launchCamera(
      {
        mediaType: 'photo',
        includeBase64: true,
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 0.8,
      },
      handleImageResponse,
    );
  };

  const onSelectFromGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        includeBase64: true,
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 0.8,
      },
      handleImageResponse,
    );
  };

  // ---------------------------- STEP 3: Analyze ----------------------------
  const analyzeImage = async (imageBase64: string) => {
    if (!connectionV3) {
      return;
    }

    setIsAnalyzing(true);
    setError(undefined);
    setNutritionRecord(undefined);

    try {
      // Build configuration
      const config: NutritionalAnalysisConfig = {
        analysisMode: NutritionRecordAnalysisMode.precise,
        countryCode: null,
        languageCode: null,
        includeNutriScore: true,
        includeDishDescription: true,
        includeIngredients: false,
        includeNutritionFields: [NutritionalField.energyKcal],
      };

      // Call API. For simplicity sake we use sync version.
      // For production apps we recommend using `submitNutritionForAnalysis`.
      const record = await connectionV3.analyzeNutrition({
        imageBase64: imageBase64,
        config: config,
      });

      setNutritionRecord(record);
    } catch (error) {
      setError(`Analysis failed: ${error}`);
    }

    setIsAnalyzing(false);
  };

  // ---------------------------- Delete Record ----------------------------
  const onDeleteRecord = async (id: string) => {
    if (!connectionV3) {
      return;
    }

    try {
      await connectionV3.deleteNutritionRecord({id});
      if (nutritionRecord?.recordId === id) {
        setNutritionRecord(undefined);
        setSelectedImage(undefined);
      }
    } catch (error) {
      setError(`Delete failed: ${error}`);
    }
  };

  // ---------------------------- Update Serving Size ----------------------------
  const onUpdateServingSize = async (
    id: string,
    servingSize: number,
  ): Promise<NutritionRecord> => {
    if (!connectionV3) {
      throw new Error('Not connected');
    }

    const updatedRecord = await connectionV3.updateNutritionRecordServingSize({
      id,
      servingSize,
    });

    // Update local state if this is the currently displayed record
    if (nutritionRecord?.recordId === id) {
      setNutritionRecord(updatedRecord);
    }

    return updatedRecord;
  };

  // ---------------------------- Reload Record ----------------------------
  const onReloadRecord = async (id: string): Promise<NutritionRecord | null> => {
    if (!connectionV3) {
      throw new Error('Not connected');
    }

    const updatedRecord = await connectionV3.getNutritionRecord({id});

    // Update local state if this is the currently displayed record
    if (updatedRecord && nutritionRecord?.recordId === id) {
      setNutritionRecord(updatedRecord);
    }

    return updatedRecord;
  };

  // ---------------------------- Load Records List ----------------------------
  const onLoadRecords = async (): Promise<NutritionRecord[]> => {
    if (!connectionV3) {
      throw new Error('Not connected');
    }

    // Load records from the last 7 days
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 7);

    const records = await connectionV3.getNutritionRecords({from, to});

    // Sort by uploadedAt descending
    return records.sort((a, b) => {
      return (
        new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      );
    });
  };

  // If showing a nutrition record detail
  if (nutritionRecord && connectionV3) {
    return (
      <NutritionRecordDetail
        nutritionRecord={nutritionRecord}
        onBack={() => {
          setNutritionRecord(undefined);
          setSelectedImage(undefined);
        }}
        onDelete={onDeleteRecord}
        onUpdateServingSize={onUpdateServingSize}
        onReloadRecord={onReloadRecord}
      />
    );
  }

  // If showing the records list
  if (showRecordsList && connectionV3) {
    return (
      <NutritionRecordsList
        onBack={() => setShowRecordsList(false)}
        onSelectRecord={record => {
          setNutritionRecord(record);
          setShowRecordsList(false);
        }}
        onDelete={onDeleteRecord}
        onLoadRecords={onLoadRecords}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View style={styles.content}>
          <Text style={styles.title}>Nutrition AI</Text>

          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          {!connectionV3 ? (
            <Button title="Connect" onPress={onConnect} />
          ) : (
            <View>
              {/* Photo selection buttons */}
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.photoButton, {backgroundColor: '#007AFF'}]}
                  onPress={onSelectFromCamera}
                  disabled={isAnalyzing}>
                  <Text style={styles.photoButtonIcon}>📷</Text>
                  <Text style={styles.photoButtonText}>Camera</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.photoButton, {backgroundColor: '#34C759'}]}
                  onPress={onSelectFromGallery}
                  disabled={isAnalyzing}>
                  <Text style={styles.photoButtonIcon}>🖼️</Text>
                  <Text style={styles.photoButtonText}>Gallery</Text>
                </TouchableOpacity>
              </View>

              {/* Previous records button */}
              <TouchableOpacity
                style={styles.recordsButton}
                onPress={() => setShowRecordsList(true)}>
                <Text style={styles.recordsButtonIcon}>📋</Text>
                <Text style={styles.recordsButtonText}>
                  Previous Nutrition Reads
                </Text>
              </TouchableOpacity>

              {/* Loading state with image preview */}
              {isAnalyzing && (
                <View style={styles.analyzingContainer}>
                  {selectedImage && (
                    <Image
                      source={{uri: selectedImage}}
                      style={styles.previewImage}
                      resizeMode="contain"
                    />
                  )}
                  <ActivityIndicator size="large" color="#007AFF" />
                  <Text style={styles.analyzingText}>Analyzing...</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorText: {
    color: '#ff0000',
    marginBottom: 16,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  photoButton: {
    flex: 1,
    marginHorizontal: 4,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  photoButtonIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  photoButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  recordsButton: {
    backgroundColor: '#FF9500',
    padding: 16,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  recordsButtonIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  recordsButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  analyzingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  previewImage: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginBottom: 16,
  },
  analyzingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666666',
  },
});

export default NutritionScreen;

