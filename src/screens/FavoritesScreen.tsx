import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { SnippetCard } from '@/components/SnippetCard';
import { colors, radii, spacing } from '@/constants/theme';
import { listFavoriteSnippets, toggleFavorite } from '@/services/db';
import { useTheme } from '@/theme/ThemeProvider';
import { Snippet } from '@/types';

type Props = {
  refreshToken: number;
  onOpenSnippet: (id: string) => void;
  onDataChanged: () => void;
};

export function FavoritesScreen({ refreshToken, onOpenSnippet, onDataChanged }: Props) {
  const { colors: c } = useTheme();
  const [query, setQuery] = useState('');
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSnippets(await listFavoriteSnippets(query));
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

  return (
    <View style={styles.container}>
      <Header title="Favorites" subtitle={`${snippets.length} saved for fast access`} />

      <View style={[styles.searchWrap, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search favorites"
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
            icon="star-outline"
            title="No favorites found"
            body="Mark snippets you reuse often to keep them one tap away."
          />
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
  }
});
