import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { Pill } from '@/components/Pill';
import { colors, radii, spacing } from '@/constants/theme';
import {
  deleteSnippet,
  getSnippet,
  listFilesForSnippet,
  saveAiResponse,
  toggleFavorite,
  upsertFileRecord
} from '@/services/db';
import { generateCodeExplanation } from '@/services/ai';
import {
  copyIntoAttachments,
  exportSnippet,
  formatBytes,
  saveCodeFile,
  shareFile
} from '@/services/fileSystem';
import { ExportFormat, Snippet, SnippetFile } from '@/types';

type Props = {
  snippetId: string;
  onBack: () => void;
  onEdit: (id: string) => void;
  onDeleted: () => void;
  onDataChanged: () => void;
};

export function SnippetDetailsScreen({
  snippetId,
  onBack,
  onEdit,
  onDeleted,
  onDataChanged
}: Props) {
  const [snippet, setSnippet] = useState<Snippet | null>(null);
  const [files, setFiles] = useState<SnippetFile[]>([]);
  const [loadingAi, setLoadingAi] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const load = useCallback(async () => {
    const nextSnippet = await getSnippet(snippetId);
    setSnippet(nextSnippet);
    setFiles(await listFilesForSnippet(snippetId));
  }, [snippetId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleFavorite() {
    if (!snippet) {
      return;
    }

    await toggleFavorite(snippet.id, !snippet.isFavorite);
    await load();
    onDataChanged();
  }

  function handleDelete() {
    Alert.alert('Delete snippet?', 'This removes the snippet from the local database.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteSnippet(snippetId);
          onDataChanged();
          onDeleted();
        }
      }
    ]);
  }

  async function handleAttachScreenshot() {
    if (!snippet) {
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to attach a screenshot.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    setBusyAction('attachment');
    try {
      const asset = result.assets[0];
      const file = await copyIntoAttachments(asset.uri, snippet.id, asset.fileName ?? 'screenshot.jpg');
      await upsertFileRecord({ ...file, snippetId: snippet.id });
      await load();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveCodeFile() {
    if (!snippet) {
      return;
    }

    setBusyAction('code');
    try {
      const file = await saveCodeFile(snippet);
      await upsertFileRecord({ ...file, snippetId: snippet.id });
      await load();
      Alert.alert('Saved', `${file.name} saved to local exports.`);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleExport(format: ExportFormat, shouldShare = false) {
    if (!snippet) {
      return;
    }

    setBusyAction(format);
    try {
      const file = await exportSnippet(snippet, format);
      await upsertFileRecord({ ...file, snippetId: snippet.id });
      await load();
      if (shouldShare) {
        await shareFile(file.uri);
      } else {
        Alert.alert('Exported', `${file.name} saved to local exports.`);
      }
    } catch (error) {
      Alert.alert('Export failed', error instanceof Error ? error.message : 'Unable to export this snippet.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleGenerateAi() {
    if (!snippet) {
      return;
    }

    setLoadingAi(true);
    try {
      const explanation = await generateCodeExplanation(snippet);
      await saveAiResponse(snippet.id, explanation);
      await load();
      onDataChanged();
    } catch (error) {
      Alert.alert('AI request failed', error instanceof Error ? error.message : 'Unable to generate explanation.');
    } finally {
      setLoadingAi(false);
    }
  }

  if (!snippet) {
    return (
      <View style={styles.container}>
        <Header title="Snippet" subtitle="Loading local record" onBack={onBack} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title={snippet.title}
        subtitle={`${snippet.language} · updated ${new Date(snippet.updatedAt).toLocaleDateString()}`}
        onBack={onBack}
        right={
          <>
            <IconButton icon="create-outline" label="Edit" onPress={() => onEdit(snippet.id)} />
            <IconButton
              icon={snippet.isFavorite ? 'star' : 'star-outline'}
              label={snippet.isFavorite ? 'Remove favorite' : 'Mark favorite'}
              active={snippet.isFavorite}
              onPress={handleFavorite}
            />
          </>
        }
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tags}>
          <Pill label={snippet.language} index={0} />
          {snippet.tags.map((tag, index) => (
            <Pill key={tag} label={tag} index={index + 1} />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Code</Text>
          <ScrollView horizontal style={styles.codeBox} contentContainerStyle={styles.codeContent}>
            <Text selectable style={styles.codeText}>
              {snippet.code}
            </Text>
          </ScrollView>
        </View>

        <View style={styles.actionGrid}>
          <AppButton
            icon="image-outline"
            label="Attach"
            variant="secondary"
            loading={busyAction === 'attachment'}
            onPress={handleAttachScreenshot}
            style={styles.gridButton}
          />
          <AppButton
            icon="document-text-outline"
            label="Code file"
            variant="secondary"
            loading={busyAction === 'code'}
            onPress={handleSaveCodeFile}
            style={styles.gridButton}
          />
          <AppButton
            icon="share-outline"
            label="Share TXT"
            variant="secondary"
            loading={busyAction === 'txt'}
            onPress={() => handleExport('txt', true)}
            style={styles.gridButton}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Export</Text>
          <View style={styles.exportRow}>
            <AppButton
              icon="download-outline"
              label=".txt"
              variant="secondary"
              loading={busyAction === 'txt'}
              onPress={() => handleExport('txt')}
              style={styles.exportButton}
            />
            <AppButton
              icon="logo-javascript"
              label=".js"
              variant="secondary"
              loading={busyAction === 'js'}
              onPress={() => handleExport('js')}
              style={styles.exportButton}
            />
            <AppButton
              icon="code-download-outline"
              label=".json"
              variant="secondary"
              loading={busyAction === 'json'}
              onPress={() => handleExport('json')}
              style={styles.exportButton}
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>AI Notes</Text>
            <AppButton
              icon="sparkles-outline"
              label="Generate"
              loading={loadingAi}
              onPress={handleGenerateAi}
              style={styles.generateButton}
            />
          </View>
          <Text selectable style={styles.aiText}>
            {snippet.aiResponse || 'No explanation saved yet.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Files</Text>
          {files.length ? (
            files.map((file) => (
              <View key={file.uri} style={styles.fileRow}>
                {file.mimeType?.startsWith('image/') ? (
                  <Image source={{ uri: file.uri }} style={styles.thumb} />
                ) : null}
                <View style={styles.fileTextGroup}>
                  <Text numberOfLines={1} style={styles.fileName}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {file.folder} · {formatBytes(file.size)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No local files saved for this snippet.</Text>
          )}
        </View>

        <AppButton icon="trash-outline" label="Delete Snippet" variant="danger" onPress={handleDelete} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  section: {
    gap: spacing.md
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md
  },
  sectionTitle: {
    flex: 1,
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0
  },
  codeBox: {
    borderRadius: radii.md,
    backgroundColor: colors.codeBg
  },
  codeContent: {
    padding: spacing.md,
    minWidth: '100%'
  },
  codeText: {
    color: colors.codeInk,
    fontFamily: 'Courier',
    fontSize: 13,
    lineHeight: 20,
    letterSpacing: 0
  },
  actionGrid: {
    flexDirection: 'row',
    gap: spacing.sm
  },
  gridButton: {
    flex: 1,
    paddingHorizontal: spacing.sm
  },
  exportRow: {
    flexDirection: 'row',
    gap: spacing.sm
  },
  exportButton: {
    flex: 1,
    paddingHorizontal: spacing.sm
  },
  generateButton: {
    minWidth: 132
  },
  aiText: {
    minHeight: 120,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0
  },
  fileRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted
  },
  fileTextGroup: {
    flex: 1,
    minWidth: 0
  },
  fileName: {
    color: colors.ink,
    fontWeight: '800',
    letterSpacing: 0
  },
  fileMeta: {
    color: colors.muted,
    marginTop: 3,
    fontSize: 12,
    letterSpacing: 0
  },
  muted: {
    color: colors.muted,
    fontSize: 14,
    letterSpacing: 0
  }
});
