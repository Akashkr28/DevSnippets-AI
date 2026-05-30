import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Pill } from '@/components/Pill';
import { colors, radii, shadows, spacing } from '@/constants/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { Snippet } from '@/types';

type Props = {
  snippet: Snippet;
  onPress: () => void;
  onFavoritePress: () => void;
};

export function SnippetCard({ snippet, onPress, onFavoritePress }: Props) {
  const { colors: c } = useTheme();
  const preview = snippet.code.replace(/\s+/g, ' ').trim();

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.touchArea, pressed && styles.pressed]}
      >
        <View style={styles.top}>
          <View style={styles.titleGroup}>
            <Text numberOfLines={1} style={[styles.title, { color: c.ink }]}>
              {snippet.title}
            </Text>
            <View style={styles.metaRow}>
              <Pill label={snippet.language} index={0} />
              <Text numberOfLines={1} style={[styles.date, { color: c.muted }]}>
                {new Date(snippet.updatedAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
        </View>

        <Text numberOfLines={2} style={[styles.preview, { backgroundColor: c.codeBg, color: c.codeInk }]}>
          {preview || 'No code content'}
        </Text>

        {snippet.tags.length ? (
          <View style={styles.tags}>
            {snippet.tags.slice(0, 4).map((tag, index) => (
              <Pill key={`${snippet.id}-${tag}`} label={tag} index={index + 1} />
            ))}
          </View>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityLabel={snippet.isFavorite ? 'Remove favorite' : 'Mark favorite'}
        accessibilityRole="button"
        onPress={onFavoritePress}
        style={styles.favoriteButton}
      >
        <Ionicons
          name={snippet.isFavorite ? 'star' : 'star-outline'}
          size={20}
          color={snippet.isFavorite ? c.favorite : c.muted}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card
  },
  touchArea: {
    padding: spacing.lg,
    paddingRight: 56
  },
  pressed: {
    opacity: 0.78
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md
  },
  titleGroup: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm
  },
  title: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minWidth: 0
  },
  date: {
    color: colors.muted,
    fontSize: 12,
    flex: 1,
    letterSpacing: 0
  },
  favoriteButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  preview: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.codeBg,
    color: colors.codeInk,
    fontFamily: 'Courier',
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md
  }
});
