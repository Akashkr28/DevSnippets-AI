import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { colors, radii, spacing } from '@/constants/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Props = TextInputProps & {
  label: string;
};

export function TextField({ label, style, multiline, ...props }: Props) {
  const { colors: c } = useTheme();

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: c.ink }]}>{label}</Text>
      <TextInput
        multiline={multiline}
        placeholderTextColor={c.muted}
        selectionColor={c.primary}
        style={[
          styles.input,
          { backgroundColor: c.surface, borderColor: c.border, color: c.ink },
          multiline && styles.multiline,
          style
        ]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm
  },
  label: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0
  },
  input: {
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  multiline: {
    minHeight: 132,
    textAlignVertical: 'top'
  }
});
