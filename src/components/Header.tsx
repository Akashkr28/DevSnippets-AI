import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';
import { IconButton } from '@/components/IconButton';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
};

export function Header({ title, subtitle, onBack, right }: Props) {
  const { colors: c } = useTheme();

  return (
    <View style={styles.header}>
      {onBack ? <IconButton icon="chevron-back" label="Back" onPress={onBack} /> : null}
      <View style={styles.textGroup}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { color: c.ink }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[styles.subtitle, { color: c.muted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 64,
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md
  },
  textGroup: {
    flex: 1,
    minWidth: 0
  },
  title: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
    letterSpacing: 0
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm
  }
});
