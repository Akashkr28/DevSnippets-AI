import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, languagePalette, radii, spacing } from '@/constants/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  label: string;
  index?: number;
  active?: boolean;
  onPress?: () => void;
};

export function Pill({ label, index = 0, active, onPress }: Props) {
  const theme = useTheme();
  const palette = theme.languagePalette[index % theme.languagePalette.length];
  const c = theme.colors;
  const Component = onPress ? Pressable : Text;

  if (onPress) {
    return (
      <Component
        onPress={onPress}
        style={({ pressed }) => [
          styles.pill,
          { backgroundColor: active ? c.ink : palette.bg, borderColor: active ? c.ink : palette.bg },
          pressed && styles.pressed
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.text, { color: active ? c.surface : palette.fg }]}
        >
          {label}
        </Text>
      </Component>
    );
  }

  return (
    <Text
      numberOfLines={1}
      style={[styles.pill, styles.text, { backgroundColor: palette.bg, borderColor: palette.bg, color: palette.fg }]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  pill: {
    maxWidth: 156,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0
  },
  pressed: {
    opacity: 0.72
  }
});
