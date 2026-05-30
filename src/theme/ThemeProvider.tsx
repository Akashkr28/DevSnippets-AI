import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { ColorSchemeName, useColorScheme } from 'react-native';

import {
  darkColors,
  darkLanguagePalette,
  languagePalette,
  lightColors,
  ThemeColors
} from '@/constants/theme';
import { getPreferences, savePreferences } from '@/services/preferences';
import { ThemePreference } from '@/types';

type ThemeContextValue = {
  colors: ThemeColors;
  languagePalette: typeof languagePalette;
  preference: ThemePreference;
  scheme: Exclude<ColorSchemeName, null>;
  setThemePreference: (preference: ThemePreference) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveScheme(preference: ThemePreference, systemScheme: ColorSchemeName) {
  if (preference === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }

  return preference;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  useEffect(() => {
    let mounted = true;

    getPreferences().then((preferences) => {
      if (mounted) {
        setPreference(preferences.theme);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const scheme = resolveScheme(preference, systemScheme);

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: scheme === 'dark' ? darkColors : lightColors,
      languagePalette: scheme === 'dark' ? darkLanguagePalette : languagePalette,
      preference,
      scheme,
      setThemePreference: async (nextPreference) => {
        setPreference(nextPreference);
        const preferences = await getPreferences();
        await savePreferences({ ...preferences, theme: nextPreference });
      }
    }),
    [preference, scheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }

  return value;
}
