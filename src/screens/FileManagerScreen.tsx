import { Ionicons } from '@expo/vector-icons';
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
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { Pill } from '@/components/Pill';
import { SegmentedControl } from '@/components/SegmentedControl';
import { colors, radii, spacing } from '@/constants/theme';
import { deleteFileRecordByUri, upsertFileRecord } from '@/services/db';
import {
  copyManagedFile,
  deleteManagedFile,
  formatBytes,
  installTemplateResource,
  listManagedFiles,
  managedFolders,
  moveManagedFile,
  readManagedTextFile,
  shareFile,
  templateResources
} from '@/services/fileSystem';
import { AppFile, ManagedFolder } from '@/types';

type TransferState = {
  file: AppFile;
  mode: 'move' | 'copy';
} | null;

export function FileManagerScreen({ refreshToken }: { refreshToken: number }) {
  const [folder, setFolder] = useState<ManagedFolder>('exports');
  const [files, setFiles] = useState<AppFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<{ file: AppFile; content: string } | null>(null);
  const [transfer, setTransfer] = useState<TransferState>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setFiles(await listManagedFiles(folder));
    } finally {
      setLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    load();
  }, [load, refreshToken]);

  async function handleInstallResource(index: number) {
    const resource = templateResources[index];
    const file = await installTemplateResource(resource);
    await upsertFileRecord({ ...file, snippetId: null });
    setFolder(resource.folder);
    await load();
  }

  async function handlePreview(file: AppFile) {
    if (/\.(png|jpg|jpeg|gif|webp)$/i.test(file.name)) {
      setPreview({ file, content: '' });
      return;
    }

    try {
      const content = await readManagedTextFile(file);
      setPreview({ file, content });
    } catch {
      Alert.alert('Preview unavailable', 'This file cannot be displayed as text.');
    }
  }

  function handleDelete(file: AppFile) {
    Alert.alert('Delete file?', `Remove ${file.name} from local storage.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteManagedFile(file);
          await deleteFileRecordByUri(file.uri);
          setPreview((current) => (current?.file.uri === file.uri ? null : current));
          await load();
        }
      }
    ]);
  }

  async function handleTransfer(targetFolder: ManagedFolder) {
    if (!transfer) {
      return;
    }

    try {
      if (transfer.mode === 'move') {
        await moveManagedFile(transfer.file, targetFolder);
        await deleteFileRecordByUri(transfer.file.uri);
      } else {
        await copyManagedFile(transfer.file, targetFolder);
      }
      setTransfer(null);
      await load();
    } catch (error) {
      Alert.alert('File action failed', error instanceof Error ? error.message : 'Unable to complete file action.');
    }
  }

  async function handleShare(file: AppFile) {
    try {
      await shareFile(file.uri);
    } catch (error) {
      Alert.alert('Share failed', error instanceof Error ? error.message : 'Unable to share this file.');
    }
  }

  const resourceButtons = templateResources.map((resource, index) => (
    <AppButton
      key={resource.fileName}
      icon="download-outline"
      label={resource.name}
      variant="secondary"
      onPress={() => handleInstallResource(index)}
      style={styles.resourceButton}
    />
  ));

  return (
    <View style={styles.container}>
      <Header title="Files" subtitle={`${files.length} items in ${folder}`} />

      <ScrollView contentContainerStyle={styles.content}>
        <SegmentedControl
          value={folder}
          onChange={(value) => {
            setFolder(value);
            setPreview(null);
          }}
          options={[
            { label: 'Exports', value: 'exports' },
            { label: 'Attach', value: 'attachments' },
            { label: 'Resources', value: 'resources' },
            { label: 'Templates', value: 'templates' }
          ]}
        />

        <View style={styles.resourceGrid}>{resourceButtons}</View>

        {transfer ? (
          <View style={styles.transferBox}>
            <Text numberOfLines={1} style={styles.transferTitle}>
              {transfer.mode === 'move' ? 'Move' : 'Copy'} {transfer.file.name}
            </Text>
            <View style={styles.targetRow}>
              {managedFolders
                .filter((target) => target !== transfer.file.folder)
                .map((target, index) => (
                  <Pill key={target} label={target} index={index} onPress={() => handleTransfer(target)} />
                ))}
            </View>
            <AppButton icon="close" label="Cancel" variant="ghost" onPress={() => setTransfer(null)} />
          </View>
        ) : null}

        {files.length ? (
          <View style={styles.fileList}>
            {files.map((file) => (
              <View key={file.uri} style={styles.fileCard}>
                <View style={styles.fileIcon}>
                  <Ionicons
                    name={/\.(png|jpg|jpeg|gif|webp)$/i.test(file.name) ? 'image-outline' : 'document-text-outline'}
                    size={22}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.fileBody}>
                  <Text numberOfLines={1} style={styles.fileName}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileMeta}>{formatBytes(file.size)}</Text>
                </View>
                <View style={styles.actions}>
                  <IconButton icon="eye-outline" label="Preview" onPress={() => handlePreview(file)} />
                  <IconButton icon="share-outline" label="Share" onPress={() => handleShare(file)} />
                  <IconButton icon="copy-outline" label="Copy" onPress={() => setTransfer({ file, mode: 'copy' })} />
                  <IconButton icon="swap-horizontal-outline" label="Move" onPress={() => setTransfer({ file, mode: 'move' })} />
                  <IconButton icon="trash-outline" label="Delete" onPress={() => handleDelete(file)} />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            icon="folder-open-outline"
            title={loading ? 'Loading files' : 'Folder is empty'}
            body="Exports, screenshots, resources, and templates appear here once saved."
          />
        )}

        {preview ? (
          <View style={styles.previewBox}>
            <View style={styles.previewHeader}>
              <Text numberOfLines={1} style={styles.previewTitle}>
                {preview.file.name}
              </Text>
              <IconButton icon="close" label="Close preview" onPress={() => setPreview(null)} />
            </View>
            {/\.(png|jpg|jpeg|gif|webp)$/i.test(preview.file.name) ? (
              <Image source={{ uri: preview.file.uri }} style={styles.previewImage} resizeMode="contain" />
            ) : (
              <ScrollView horizontal style={styles.previewCode}>
                <Text selectable style={styles.previewText}>
                  {preview.content}
                </Text>
              </ScrollView>
            )}
          </View>
        ) : null}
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
  resourceGrid: {
    gap: spacing.sm
  },
  resourceButton: {
    alignSelf: 'stretch'
  },
  transferBox: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft
  },
  transferTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0
  },
  targetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  fileList: {
    gap: spacing.md
  },
  fileCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  fileIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft
  },
  fileBody: {
    minWidth: 0
  },
  fileName: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0
  },
  fileMeta: {
    marginTop: 3,
    color: colors.muted,
    fontSize: 12,
    letterSpacing: 0
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  previewBox: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md
  },
  previewTitle: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0
  },
  previewCode: {
    maxHeight: 280,
    borderRadius: radii.md,
    backgroundColor: colors.codeBg
  },
  previewText: {
    minWidth: '100%',
    padding: spacing.md,
    color: colors.codeInk,
    fontFamily: 'Courier',
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0
  },
  previewImage: {
    width: '100%',
    height: 260,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted
  }
});
