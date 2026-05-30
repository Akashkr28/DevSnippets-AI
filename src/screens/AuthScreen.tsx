import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { AppButton } from '@/components/AppButton';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TextField } from '@/components/TextField';
import { radii, spacing } from '@/constants/theme';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { AuthMode } from '@/types';

export function AuthScreen() {
  const { colors } = useTheme();
  const { hasAccount, loading, signIn, signUp, signInWithProvider } = useAuth();
  const [mode, setMode] = useState<AuthMode>(hasAccount ? 'signin' : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busyAction, setBusyAction] = useState<'email' | 'google' | 'apple' | null>(null);
  const busy = busyAction !== null;

  function validate() {
    if (mode === 'signup' && name.trim().length < 2) {
      return 'Enter your name.';
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return 'Enter a valid email address.';
    }
    if (password.length < 8) {
      return 'Use at least 8 characters for the password.';
    }
    if (mode === 'signup' && password !== confirmPassword) {
      return 'Passwords do not match.';
    }
    return null;
  }

  async function handleSubmit() {
    const error = validate();
    if (error) {
      Alert.alert('Check details', error);
      return;
    }

    setBusyAction('email');
    try {
      if (mode === 'signup') {
        await signUp(name, email, password);
      } else {
        await signIn(email, password);
      }
    } catch (authError) {
      Alert.alert('Authentication failed', authError instanceof Error ? authError.message : 'Unable to continue.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleProvider(provider: 'google' | 'apple') {
    setBusyAction(provider);
    try {
      await signInWithProvider(provider);
    } catch (authError) {
      Alert.alert('Authentication failed', authError instanceof Error ? authError.message : 'Unable to continue.');
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.kicker, { color: colors.primary }]}>Secure workspace</Text>
          <Text style={[styles.screenTitle, { color: colors.ink }]}>
            {mode === 'signup' ? 'Create your developer vault' : 'Welcome back'}
          </Text>
          <Text style={[styles.screenBody, { color: colors.muted }]}>
            Continue with email, Google, or Apple. Your snippets stay local-first.
          </Text>
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinearGradient
            colors={[colors.primarySoft, colors.surface]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.panelAccent}
          />

          <SegmentedControl
            value={mode}
            onChange={setMode}
            options={[
              { label: 'Sign in', value: 'signin' },
              { label: 'Sign up', value: 'signup' }
            ]}
          />

          <View style={styles.socialRow}>
            {(['google', 'apple'] as const).map((provider) => (
              <Pressable
                accessibilityLabel={`${mode === 'signup' ? 'Sign up' : 'Sign in'} with ${
                  provider === 'google' ? 'Google' : 'Apple'
                }`}
                accessibilityRole="button"
                disabled={busy}
                key={provider}
                onPress={() => handleProvider(provider)}
                style={({ pressed }) => [
                  styles.socialIconButton,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && !busy && styles.pressed,
                  busy && styles.disabled
                ]}
              >
                {busyAction === provider ? (
                  <ActivityIndicator color={colors.ink} />
                ) : (
                  <Ionicons
                    color={colors.ink}
                    name={provider === 'google' ? 'logo-google' : 'logo-apple'}
                    size={27}
                  />
                )}
              </Pressable>
            ))}
          </View>

          <View style={styles.dividerRow}>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: colors.muted }]}>Continue with email</Text>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
          </View>

          {mode === 'signup' ? (
            <TextField label="Name" value={name} onChangeText={setName} placeholder="Akash" />
          ) : null}
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 8 characters"
            secureTextEntry
          />
          {mode === 'signup' ? (
            <TextField
              label="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repeat password"
              secureTextEntry
            />
          ) : null}

          <AppButton
            icon={mode === 'signup' ? 'mail-outline' : 'lock-open-outline'}
            label={mode === 'signup' ? 'Sign up with Email' : 'Sign in with Email'}
            loading={busyAction === 'email' || loading}
            onPress={handleSubmit}
          />

          {mode === 'signup' ? (
            <Text style={[styles.hint, { color: colors.muted }]}>
              Email passwords are salted and hashed locally. Google and Apple buttons use local provider sessions in this offline build.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xxl
  },
  header: {
    gap: spacing.sm
  },
  kicker: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase'
  },
  screenTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    letterSpacing: 0
  },
  screenBody: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0
  },
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden'
  },
  panelAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 92,
    opacity: 0.5
  },
  panelTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0
  },
  panelBody: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0
  },
  socialRow: {
    flexDirection: 'row',
    gap: spacing.xxl,
    justifyContent: 'center'
  },
  socialIconButton: {
    alignItems: 'center',
    borderRadius: 29,
    borderWidth: 1,
    height: 58,
    justifyContent: 'center',
    width: 58
  },
  pressed: {
    opacity: 0.74
  },
  disabled: {
    opacity: 0.54
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md
  },
  divider: {
    height: 1,
    flex: 1
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase'
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0,
    textAlign: 'center'
  }
});
