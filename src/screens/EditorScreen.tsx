import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Header } from '@/components/Header';
import { Pill } from '@/components/Pill';
import { TextField } from '@/components/TextField';
import { languageOptions } from '@/constants/languages';
import { colors, spacing } from '@/constants/theme';
import { createSnippet, getSnippet, updateSnippet } from '@/services/db';
import { getPreferences } from '@/services/preferences';
import { Snippet } from '@/types';

type Props = {
  snippetId?: string;
  onBack: () => void;
  onSaved: (id: string) => void;
};

const starterCode = `function helloSnippet(name: string) {
  return \`Hello, \${name}\`;
}`;

export function EditorScreen({ snippetId, onBack, onSaved }: Props) {
  const [existing, setExisting] = useState<Snippet | null>(null);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('TypeScript');
  const [tags, setTags] = useState('');
  const [code, setCode] = useState(starterCode);
  const [isFavorite, setIsFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(snippetId));

  useEffect(() => {
    let mounted = true;

    async function load() {
      if (!snippetId) {
        const preferences = await getPreferences();
        if (mounted) {
          setLanguage(preferences.defaultLanguage);
        }
        return;
      }

      setLoading(true);
      const snippet = await getSnippet(snippetId);
      if (mounted && snippet) {
        setExisting(snippet);
        setTitle(snippet.title);
        setLanguage(snippet.language);
        setTags(snippet.tags.join(', '));
        setCode(snippet.code);
        setIsFavorite(snippet.isFavorite);
      }
      setLoading(false);
    }

    load();
    return () => {
      mounted = false;
    };
  }, [snippetId]);

  const tagList = useMemo(
    () =>
      tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    [tags]
  );

  async function handleSave() {
    if (!title.trim()) {
      Alert.alert('Title required', 'Add a short title before saving.');
      return;
    }

    if (!code.trim()) {
      Alert.alert('Code required', 'Add code content before saving.');
      return;
    }

    setSaving(true);
    try {
      const input = {
        title,
        code,
        language,
        tags: tagList,
        isFavorite
      };
      const saved = existing ? await updateSnippet(existing.id, input) : await createSnippet(input);
      if (saved) {
        onSaved(saved.id);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <Header
        title={existing ? 'Edit Snippet' : 'Create Snippet'}
        subtitle={loading ? 'Loading local record' : existing?.updatedAt ? `Updated ${new Date(existing.updatedAt).toLocaleString()}` : undefined}
        onBack={onBack}
        right={<AppButton icon="checkmark" label="Save" loading={saving} onPress={handleSave} />}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Reusable fetch helper" />

        <View style={styles.block}>
          <Text style={styles.label}>Language</Text>
          <View style={styles.pills}>
            {languageOptions.map((option, index) => (
              <Pill
                key={option}
                label={option}
                index={index}
                active={option === language}
                onPress={() => setLanguage(option)}
              />
            ))}
          </View>
          <TextField
            label="Custom language"
            value={language}
            onChangeText={setLanguage}
            placeholder="Language"
          />
        </View>

        <TextField
          label="Tags"
          value={tags}
          onChangeText={setTags}
          placeholder="hooks, api, utility"
          autoCapitalize="none"
        />

        <AppButton
          icon={isFavorite ? 'star' : 'star-outline'}
          label={isFavorite ? 'Favorite' : 'Mark Favorite'}
          variant={isFavorite ? 'primary' : 'secondary'}
          onPress={() => setIsFavorite((value) => !value)}
        />

        <TextField
          label="Code"
          value={code}
          onChangeText={setCode}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          style={styles.codeInput}
        />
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
  block: {
    gap: spacing.sm
  },
  label: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  codeInput: {
    minHeight: 260,
    fontFamily: 'Courier',
    fontSize: 13,
    lineHeight: 19
  }
});
