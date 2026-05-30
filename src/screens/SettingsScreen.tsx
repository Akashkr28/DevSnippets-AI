import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Header } from '@/components/Header';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TextField } from '@/components/TextField';
import { languageOptions } from '@/constants/languages';
import { colors, radii, spacing } from '@/constants/theme';
import { useAuth } from '@/auth/AuthProvider';
import { listSnippets } from '@/services/db';
import { listAllManagedFiles } from '@/services/fileSystem';
import {
  deleteApiKey,
  getApiKey,
  getPreferences,
  saveApiKey,
  savePreferences
} from '@/services/preferences';
import { useTheme } from '@/theme/ThemeProvider';
import { AppPreferences } from '@/types';

type Props = {
  refreshToken: number;
  onDataChanged: () => void;
};

export function SettingsScreen({ refreshToken, onDataChanged }: Props) {
  const { colors: c, setThemePreference } = useTheme();
  const { user, signOut } = useAuth();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [snippetCount, setSnippetCount] = useState(0);
  const [fileCount, setFileCount] = useState(0);

  const load = useCallback(async () => {
    const [nextPreferences, key, snippets, files] = await Promise.all([
      getPreferences(),
      getApiKey(),
      listSnippets(),
      listAllManagedFiles()
    ]);
    setPreferences(nextPreferences);
    setHasApiKey(Boolean(key));
    setSnippetCount(snippets.length);
    setFileCount(files.length);
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshToken]);

  async function handleSave() {
    if (!preferences) {
      return;
    }

    setSaving(true);
    try {
      await savePreferences(preferences);
      if (apiKey.trim()) {
        await saveApiKey(apiKey);
        setApiKey('');
        setHasApiKey(true);
      }
      onDataChanged();
      Alert.alert('Saved', 'Settings updated on this device.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteKey() {
    await deleteApiKey();
    setApiKey('');
    setHasApiKey(false);
  }

  async function handleThemeChange(theme: AppPreferences['theme']) {
    setPreferences((current) => (current ? { ...current, theme } : current));
    await setThemePreference(theme);
    onDataChanged();
  }

  if (!preferences) {
    return (
      <View style={styles.container}>
        <Header title="Settings" subtitle="Loading preferences" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Settings"
        subtitle={`${snippetCount} snippets · ${fileCount} files`}
        right={<AppButton icon="save-outline" label="Save" loading={saving} onPress={handleSave} />}
      />

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.ink }]}>Theme</Text>
          <SegmentedControl
            value={preferences.theme}
            onChange={handleThemeChange}
            options={[
              { label: 'System', value: 'system' },
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' }
            ]}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.ink }]}>Default Language</Text>
          <View style={styles.languageGrid}>
            {languageOptions.slice(0, 6).map((language) => (
              <AppButton
                key={language}
                label={language}
                variant={preferences.defaultLanguage === language ? 'primary' : 'secondary'}
                onPress={() => setPreferences({ ...preferences, defaultLanguage: language })}
                style={styles.languageButton}
              />
            ))}
          </View>
          <TextField
            label="Custom default"
            value={preferences.defaultLanguage}
            onChangeText={(defaultLanguage) => setPreferences({ ...preferences, defaultLanguage })}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.ink }]}>AI Provider</Text>
          <TextField
            label="Endpoint"
            value={preferences.aiEndpoint}
            onChangeText={(aiEndpoint) => setPreferences({ ...preferences, aiEndpoint })}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextField
            label="Model"
            value={preferences.aiModel}
            onChangeText={(aiModel) => setPreferences({ ...preferences, aiModel })}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextField
            label={hasApiKey ? 'API key saved' : 'API key'}
            value={apiKey}
            onChangeText={setApiKey}
            placeholder={hasApiKey ? 'Enter a new key to replace it' : 'Provider API key'}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          {hasApiKey ? (
            <AppButton icon="key-outline" label="Remove API Key" variant="secondary" onPress={handleDeleteKey} />
          ) : null}
        </View>

        <View style={[styles.storageBox, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.storageNumber, { color: c.primary }]}>{snippetCount}</Text>
          <Text style={[styles.storageLabel, { color: c.muted }]}>SQLite records</Text>
          <Text style={[styles.storageNumber, { color: c.primary }]}>{fileCount}</Text>
          <Text style={[styles.storageLabel, { color: c.muted }]}>Managed files</Text>
        </View>

        <View style={[styles.accountBox, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.sectionTitle, { color: c.ink }]}>Account</Text>
          <Text style={[styles.accountText, { color: c.muted }]}>
            {user ? `${user.name} · ${user.email}` : 'Local vault session'}
          </Text>
          <AppButton icon="log-out-outline" label="Lock Workspace" variant="secondary" onPress={signOut} />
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
  section: {
    gap: spacing.md
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  languageButton: {
    minWidth: '30%',
    flexGrow: 1
  },
  storageBox: {
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs
  },
  storageNumber: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0
  },
  storageLabel: {
    fontSize: 13,
    marginBottom: spacing.sm,
    letterSpacing: 0
  },
  accountBox: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1
  },
  accountText: {
    fontSize: 14,
    letterSpacing: 0
  }
});
