import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { SnippetCard } from '@/components/SnippetCard';
import { colors, radii, spacing } from '@/constants/theme';
import { listSnippets, toggleFavorite } from '@/services/db';
import { useTheme } from '@/theme/ThemeProvider';
import { Snippet } from '@/types';

type Props = {
  refreshToken: number;
  onOpenSnippet: (id: string) => void;
  onCreateSnippet: () => void;
  onDataChanged: () => void;
};

export function HomeScreen({ refreshToken, onOpenSnippet, onCreateSnippet, onDataChanged }: Props) {
  const { colors: c } = useTheme();
  const [query, setQuery] = useState('');
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSnippets(await listSnippets(query));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load, refreshToken]);

  async function handleFavorite(snippet: Snippet) {
    await toggleFavorite(snippet.id, !snippet.isFavorite);
    onDataChanged();
  }

  const favorites = snippets.filter((snippet) => snippet.isFavorite).length;

  return (
    <View style={styles.container}>
      <Header
        title="DevSnippets AI"
        subtitle={`${snippets.length} snippets · ${favorites} favorites`}
        right={<AppButton icon="add" label="New" onPress={onCreateSnippet} />}
      />

      <View style={[styles.searchWrap, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, code, language, or tag"
          placeholderTextColor={c.muted}
          selectionColor={c.primary}
          style={[styles.searchInput, { color: c.ink }]}
        />
      </View>

      <FlatList
        data={snippets}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.primary} />}
        contentContainerStyle={snippets.length ? styles.list : styles.emptyList}
        renderItem={({ item }) => (
          <SnippetCard
            snippet={item}
            onPress={() => onOpenSnippet(item.id)}
            onFavoritePress={() => handleFavorite(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="code-slash"
            title={query ? 'No matching snippets' : 'No snippets yet'}
            body={query ? 'Try a different search term.' : 'Create your first reusable code note.'}
          />
        }
        ListFooterComponent={
          snippets.length ? (
            <Text style={[styles.footer, { color: c.muted }]}>
              {loading ? 'Refreshing local database...' : 'Stored locally with SQLite'}
            </Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  searchWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    letterSpacing: 0
  },
  list: {
    paddingBottom: spacing.xxl
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center'
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    letterSpacing: 0
  }
});
