import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/constants/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
};

export function EmptyState({ icon, title, body }: Props) {
  const { colors: c } = useTheme();

  return (
    <View style={[styles.empty, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Ionicons name={icon} size={30} color={c.primary} />
      <Text style={[styles.title, { color: c.ink }]}>{title}</Text>
      <Text style={[styles.body, { color: c.muted }]}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  title: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0,
    textAlign: 'center'
  },
  body: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    textAlign: 'center'
  }
});
