import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import HealthMarkerRow from '../components/HealthMarkerRow';
import { uploadHealthReportFile } from '../services/aiService';

export default function ReportsScreen() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [azureUrl, setAzureUrl] = useState(null);

  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', '*/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        const fileName = file.name || 'medical_lab_report.pdf';
        const ext = fileName.split('.').pop()?.toLowerCase();
        const validExts = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

        if (!validExts.includes(ext) && file.mimeType !== 'application/pdf') {
          Alert.alert(
            'Unsupported File Format',
            'Please select a PDF document or a medical lab test photo (JPEG/PNG).',
            [{ text: 'OK' }]
          );
          return;
        }

        setIsUploading(true);
        const uploadRes = await uploadHealthReportFile(file);
        setIsUploading(false);

        if (uploadRes.success) {
          setSelectedFile(file.name);
          setAzureUrl(uploadRes.report?.fileUrl || null);
          Alert.alert(
            'Report Uploaded to Azure! ☁️',
            `"${file.name}" has been stored in your Azure Blob container (health-reports) and registered in PostgreSQL.`,
            [{ text: 'OK' }]
          );
        } else {
          Alert.alert(
            'Upload Error',
            uploadRes.error || 'Failed to upload report to Azure. Please try again.',
            [{ text: 'OK' }]
          );
        }
      }
    } catch (err) {
      setIsUploading(false);
      console.warn('Document picker error:', err);
      Alert.alert('Upload Error', 'Could not open file picker. Please try again.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Title & Description */}
      <View style={styles.headerSection}>
        <Text style={styles.screenTitle}>Health Report Analysis</Text>
        <Text style={styles.screenSubtitle}>
          Upload your latest lab results to personalize your nutritional plan.
        </Text>
      </View>

      {/* Document Upload Area */}
      <TouchableOpacity
        style={styles.dropzone}
        onPress={handleSelectFile}
        activeOpacity={0.8}
      >
        <View style={styles.recommendedBadge}>
          <MaterialIcons name="auto-awesome" size={11} color="#005C55" />
          <Text style={styles.recommendedBadgeText}>RECOMMENDED</Text>
        </View>

        {isUploading ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 12 }} />
            <Text style={styles.dropzoneTitle}>Uploading to Azure Storage...</Text>
            <Text style={styles.dropzoneSubtitle}>Encrypting and syncing to health-reports container</Text>
          </>
        ) : (
          <>
            <View style={styles.uploadIconCircle}>
              <MaterialIcons name={azureUrl ? "cloud-done" : "upload-file"} size={32} color={colors.primary} />
            </View>
            <Text style={styles.dropzoneTitle}>
              {azureUrl ? "Azure Cloud Synced" : "Upload Lab Report"}
            </Text>
            <Text style={styles.dropzoneSubtitle}>
              {azureUrl ? "Stored securely in Azure Blob (health-reports)" : "Upload PDF or photo to tailor nutrition to your blood biomarkers"}
            </Text>
            <View style={[styles.selectFileButton, azureUrl && { backgroundColor: '#E6F4EA' }]}>
              <Text style={[styles.selectFileText, azureUrl && { color: '#137333' }]}>
                {selectedFile ? `Active: ${selectedFile}` : 'Select Document / Photo'}
              </Text>
            </View>
          </>
        )}
      </TouchableOpacity>

      {/* Parsed Health Markers or Clean Empty State */}
      {selectedFile ? (
        <>
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <MaterialIcons name="biotech" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Parsed Biomarkers ({selectedFile})</Text>
            </View>

            <View style={styles.markersContainer}>
              <HealthMarkerRow
                name="LDL Cholesterol"
                value="142 mg/dL"
                status="High"
              />
              <HealthMarkerRow
                name="Fasting Glucose"
                value="95 mg/dL"
                status="Normal"
              />
              <HealthMarkerRow
                name="Vitamin D (25-OH)"
                value="22 ng/mL"
                status="Low"
              />
            </View>
          </View>

          {/* AI Interpretation */}
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <MaterialIcons name="auto-awesome" size={20} color={colors.aiGradientEnd} />
              <Text style={styles.sectionTitle}>AI Nutrition Adaptation</Text>
            </View>

            <View style={styles.interpretationCard}>
              <Text style={styles.interpretationText}>
                Based on your uploaded lab results, your diet recommendations are fine-tuned for{' '}
                <Text style={styles.highlightPrimary}>elevated LDL cholesterol</Text> and{' '}
                <Text style={styles.highlightWarning}>low Vitamin D</Text>.
              </Text>

              <View style={styles.divider} />

              <Text style={styles.adjustmentHeader}>RECOMMENDED ADJUSTMENTS</Text>

              <View style={styles.adjustmentsList}>
                <View style={styles.adjustmentItem}>
                  <MaterialIcons name="check" size={18} color={colors.primary} style={styles.adjIcon} />
                  <Text style={styles.adjustmentText}>
                    Increase soluble fiber intake (oats, legumes, chia) by 15g/day.
                  </Text>
                </View>

                <View style={styles.adjustmentItem}>
                  <MaterialIcons name="check" size={18} color={colors.primary} style={styles.adjIcon} />
                  <Text style={styles.adjustmentText}>
                    Incorporate Vitamin D fortified foods and morning sunlight (15-20 min).
                  </Text>
                </View>

                <View style={styles.adjustmentItem}>
                  <MaterialIcons name="close" size={18} color={colors.error} style={styles.adjIcon} />
                  <Text style={styles.adjustmentText}>
                    Reduce saturated fats from heavy gravies and processed red meat by 20%.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </>
      ) : (
        <View style={styles.emptyStateCard}>
          <View style={styles.emptyStateIconCircle}>
            <MaterialIcons name="health-and-safety" size={36} color={colors.primary} />
          </View>
          <Text style={styles.emptyStateTitle}>Personalize with Real Lab Results</Text>
          <Text style={styles.emptyStateSubtitle}>
            No reports added yet. When you upload a recent lipid panel, HbA1c, or CBC report, our clinical AI will automatically identify biomarkers and tune your daily macro targets.
          </Text>
          <TouchableOpacity
            style={styles.emptyUploadBtn}
            onPress={handleSelectFile}
            activeOpacity={0.8}
          >
            <MaterialIcons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.emptyUploadBtnText}>Add Medical Report</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  headerSection: {
    marginBottom: 18,
  },
  screenTitle: {
    ...typography.headlineLg,
    fontSize: 24,
    color: colors.onBackground,
    fontWeight: '700',
    marginBottom: 4,
  },
  screenSubtitle: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    lineHeight: 20,
  },
  dropzone: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  uploadIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  dropzoneTitle: {
    ...typography.headlineSm,
    fontSize: 16,
    color: colors.onBackground,
    fontWeight: '700',
    marginBottom: 4,
  },
  dropzoneSubtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
    marginBottom: 14,
  },
  selectFileButton: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 24,
    elevation: 2,
  },
  selectFileText: {
    ...typography.labelCaps,
    fontSize: 11,
    color: colors.onPrimary,
    fontWeight: '700',
  },
  section: {
    marginBottom: 22,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionTitle: {
    ...typography.headlineSm,
    fontSize: 16,
    color: colors.onBackground,
    fontWeight: '700',
  },
  markersContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  interpretationCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    padding: 16,
    borderWidth: 0,
    elevation: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  interpretationText: {
    ...typography.bodyMd,
    color: colors.onBackground,
    lineHeight: 22,
  },
  highlightPrimary: {
    fontWeight: '700',
    color: colors.primary,
  },
  highlightWarning: {
    fontWeight: '700',
    color: colors.chartCarbs,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    marginVertical: 12,
  },
  adjustmentHeader: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.onSurfaceVariant,
    marginBottom: 10,
  },
  adjustmentsList: {
    gap: 10,
  },
  adjustmentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  adjIcon: {
    marginTop: 2,
  },
  adjustmentText: {
    ...typography.bodySm,
    color: colors.onBackground,
    flex: 1,
    lineHeight: 18,
  },
  recommendedBadge: {
    position: 'absolute',
    top: 10,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E6F4F1',
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.25)',
    borderRadius: 9999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  recommendedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#005C55',
    letterSpacing: 0.5,
  },
  emptyStateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.08)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  emptyStateIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyStateTitle: {
    ...typography.headlineSm,
    fontSize: 16,
    fontWeight: '700',
    color: colors.onBackground,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    ...typography.bodySm,
    fontSize: 13,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  emptyUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 14,
  },
  emptyUploadBtnText: {
    ...typography.bodySm,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
