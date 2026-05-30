import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle
} from 'react-native';

import { colors, radii, spacing } from '@/constants/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function AppButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
  children
}: Props) {
  const theme = useTheme();
  const c = theme.colors;
  const lightText = variant === 'primary' || variant === 'danger';

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variantStyles(variant, c),
        (disabled || loading) && styles.disabled,
        pressed && !disabled && styles.pressed,
        style
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={lightText ? c.surface : c.ink}
          />
        ) : icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={lightText ? c.surface : c.ink}
          />
        ) : null}
        {label ? (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.label, { color: lightText ? c.surface : c.ink }]}
          >
            {label}
          </Text>
        ) : (
          children
        )}
      </View>
    </Pressable>
  );
}

function variantStyles(variant: NonNullable<Props['variant']>, c: typeof colors) {
  switch (variant) {
    case 'primary':
      return { backgroundColor: c.primary, borderColor: c.primary };
    case 'secondary':
      return { backgroundColor: c.surface, borderColor: c.border };
    case 'ghost':
      return { backgroundColor: 'transparent', borderColor: 'transparent' };
    case 'danger':
      return { backgroundColor: c.danger, borderColor: c.danger };
    default:
      return { backgroundColor: c.primary, borderColor: c.primary };
  }
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    minWidth: 0
  },
  disabled: {
    opacity: 0.5
  },
  pressed: {
    opacity: 0.78
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0
  }
});
