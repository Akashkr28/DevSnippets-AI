import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Header } from '@/components/Header';
import { Pill } from '@/components/Pill';
import { radii, spacing } from '@/constants/theme';
import { useAuth } from '@/auth/AuthProvider';
import { listSnippets } from '@/services/db';
import { listAllManagedFiles } from '@/services/fileSystem';
import { useTheme } from '@/theme/ThemeProvider';
import { Snippet } from '@/types';

type Props = {
  refreshToken: number;
  onCreateSnippet: () => void;
  onOpenSnippet: (id: string) => void;
  onOpenFiles: () => void;
  onOpenLibrary: () => void;
};

export function DashboardScreen({
  refreshToken,
  onCreateSnippet,
  onOpenSnippet,
  onOpenFiles,
  onOpenLibrary
}: Props) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [fileCount, setFileCount] = useState(0);

  const load = useCallback(async () => {
    const [nextSnippets, files] = await Promise.all([listSnippets(), listAllManagedFiles()]);
    setSnippets(nextSnippets);
    setFileCount(files.length);
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshToken]);

  const favoriteCount = snippets.filter((snippet) => snippet.isFavorite).length;
  const languageCount = useMemo(
    () => new Set(snippets.map((snippet) => snippet.language.trim()).filter(Boolean)).size,
    [snippets]
  );
  const recentSnippets = snippets.slice(0, 4);

  return (
    <View style={styles.container}>
      <Header
        title="Workspace"
        subtitle={user ? `Signed in as ${user.name}` : 'Local developer vault'}
        right={<AppButton icon="add" label="New" onPress={onCreateSnippet} />}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <LinearGradient
          colors={[colors.primary, colors.blue]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroBadge}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#FFFFFF" />
              <Text style={styles.heroKicker}>Offline-first</Text>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="code-working" size={24} color="#FFFFFF" />
            </View>
          </View>
          <Text style={styles.heroTitle}>Your reusable code, ready before the network is.</Text>
          <Text style={styles.heroBody}>
            Save snippets, attach resources, export files, and keep AI explanations beside the source.
          </Text>
          <View style={styles.heroActions}>
            <AppButton icon="code-slash" label="Create Snippet" variant="secondary" onPress={onCreateSnippet} style={styles.heroButton} />
            <AppButton icon="folder-open-outline" label="Files" variant="ghost" onPress={onOpenFiles} style={[styles.heroButton, styles.heroGhost]} />
          </View>
        </LinearGradient>

        <View style={styles.statsGrid}>
          {[
            ['library-outline', snippets.length, 'Snippets'],
            ['star-outline', favoriteCount, 'Favorites'],
            ['folder-outline', fileCount, 'Files'],
            ['terminal-outline', languageCount, 'Languages']
          ].map(([icon, value, label]) => (
            <View key={label as string} style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={20} color={colors.primary} />
              <Text style={[styles.statValue, { color: colors.ink }]}>{value}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>Recent Snippets</Text>
          <AppButton icon="list-outline" label="Library" variant="ghost" onPress={onOpenLibrary} />
        </View>

        <View style={styles.recentList}>
          {recentSnippets.length ? (
            recentSnippets.map((snippet) => (
              <Pressable
                key={snippet.id}
                accessibilityRole="button"
                onPress={() => onOpenSnippet(snippet.id)}
                style={({ pressed }) => [
                  styles.recentRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && styles.pressed
                ]}
              >
                <View style={styles.recentText}>
                  <Text numberOfLines={1} style={[styles.recentTitle, { color: colors.ink }]}>
                    {snippet.title}
                  </Text>
                  <Text numberOfLines={1} style={[styles.recentPreview, { color: colors.muted }]}>
                    {snippet.code.replace(/\s+/g, ' ').trim() || 'No code content'}
                  </Text>
                </View>
                <Pill label={snippet.language} />
              </Pressable>
            ))
          ) : (
            <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="code-slash-outline" size={24} color={colors.primary} />
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>Start your snippet library</Text>
              <Text style={[styles.emptyBody, { color: colors.muted }]}>
                Create a snippet to unlock search, favorites, exports, and AI notes.
              </Text>
            </View>
          )}
        </View>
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
  hero: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 18,
    overflow: 'hidden'
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)'
  },
  heroIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)'
  },
  heroKicker: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    color: '#FFFFFF'
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    letterSpacing: 0,
    color: '#FFFFFF'
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
    color: 'rgba(255,255,255,0.84)'
  },
  heroActions: {
    flexDirection: 'row',
    gap: spacing.sm
  },
  heroButton: {
    flex: 1,
    paddingHorizontal: spacing.sm
  },
  heroGhost: {
    borderColor: 'rgba(255,255,255,0.34)',
    backgroundColor: 'rgba(255,255,255,0.1)'
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  stat: {
    width: '48%',
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1
  },
  statValue: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md
  },
  sectionTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0
  },
  recentList: {
    gap: spacing.md
  },
  recentRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1
  },
  pressed: {
    opacity: 0.72
  },
  recentText: {
    flex: 1,
    minWidth: 0,
    gap: 4
  },
  recentTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0
  },
  recentPreview: {
    fontSize: 12,
    letterSpacing: 0
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radii.md,
    borderWidth: 1
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0
  },
  emptyBody: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: 0
  }
});
