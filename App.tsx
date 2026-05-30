import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/Screen';
import { colors, spacing } from '@/constants/theme';
import { initDatabase } from '@/services/db';
import { ensureFileSystemReady } from '@/services/fileSystem';
import { AuthScreen } from '@/screens/AuthScreen';
import { DashboardScreen } from '@/screens/DashboardScreen';
import { EditorScreen } from '@/screens/EditorScreen';
import { FavoritesScreen } from '@/screens/FavoritesScreen';
import { FileManagerScreen } from '@/screens/FileManagerScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { LandingScreen } from '@/screens/LandingScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { SnippetDetailsScreen } from '@/screens/SnippetDetailsScreen';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { Route, RouteName } from '@/types';

type MainTabName = Extract<RouteName, 'dashboard' | 'home' | 'favorites' | 'files' | 'settings'>;

const mainTabs: Array<{
  name: MainTabName;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { name: 'dashboard', label: 'Desk', icon: 'grid-outline' },
  { name: 'home', label: 'Library', icon: 'library-outline' },
  { name: 'favorites', label: 'Favorites', icon: 'star-outline' },
  { name: 'files', label: 'Files', icon: 'folder-outline' },
  { name: 'settings', label: 'Settings', icon: 'settings-outline' }
];

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppShell() {
  const { colors: c, scheme } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const [authStage, setAuthStage] = useState<'landing' | 'auth'>('landing');
  const [ready, setReady] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [stack, setStack] = useState<Route[]>([{ name: 'dashboard' }]);

  useEffect(() => {
    let mounted = true;

    async function boot() {
      await initDatabase();
      await ensureFileSystemReady();
      if (mounted) {
        setReady(true);
      }
    }

    boot();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setStack([{ name: 'dashboard' }]);
      setAuthStage('landing');
    }
  }, [user]);

  const route = stack[stack.length - 1];
  const activeMainTab = useMemo<MainTabName>(() => {
    const firstMain = [...stack].reverse().find((item) => mainTabs.some((tab) => tab.name === item.name));
    return (firstMain?.name ?? 'dashboard') as MainTabName;
  }, [stack]);

  function refreshData() {
    setRefreshToken((value) => value + 1);
  }

  function goBack() {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : [{ name: 'dashboard' }]));
  }

  function switchTab(name: MainTabName) {
    setStack([{ name }]);
  }

  function openSnippet(snippetId: string) {
    setStack((current) => [...current, { name: 'detail', snippetId }]);
  }

  function openEditor(snippetId?: string) {
    setStack((current) => [...current, { name: 'editor', snippetId }]);
  }

  function renderRoute() {
    switch (route.name) {
      case 'dashboard':
        return (
          <DashboardScreen
            refreshToken={refreshToken}
            onCreateSnippet={() => openEditor()}
            onOpenSnippet={openSnippet}
            onOpenFiles={() => switchTab('files')}
            onOpenLibrary={() => switchTab('home')}
          />
        );
      case 'home':
        return (
          <HomeScreen
            refreshToken={refreshToken}
            onOpenSnippet={openSnippet}
            onCreateSnippet={() => openEditor()}
            onDataChanged={refreshData}
          />
        );
      case 'favorites':
        return (
          <FavoritesScreen
            refreshToken={refreshToken}
            onOpenSnippet={openSnippet}
            onDataChanged={refreshData}
          />
        );
      case 'files':
        return <FileManagerScreen refreshToken={refreshToken} />;
      case 'settings':
        return <SettingsScreen refreshToken={refreshToken} onDataChanged={refreshData} />;
      case 'detail':
        return (
          <SnippetDetailsScreen
            snippetId={route.snippetId}
            onBack={goBack}
            onEdit={(id) => openEditor(id)}
            onDeleted={() => setStack([{ name: activeMainTab }])}
            onDataChanged={refreshData}
          />
        );
      case 'editor':
        return (
          <EditorScreen
            snippetId={route.snippetId}
            onBack={goBack}
            onSaved={(id) => {
              refreshData();
              setStack((current) => [...current.slice(0, -1), { name: 'detail', snippetId: id }]);
            }}
          />
        );
      default:
        return null;
    }
  }

  if (!ready || authLoading) {
    return (
      <>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Screen>
          <View style={styles.boot}>
            <ActivityIndicator color={c.primary} size="large" />
            <Text style={[styles.bootText, { color: c.muted }]}>Preparing local workspace</Text>
          </View>
        </Screen>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Screen>
          {authStage === 'landing' ? (
            <LandingScreen onNext={() => setAuthStage('auth')} />
          ) : (
            <AuthScreen />
          )}
        </Screen>
      </>
    );
  }

  const showTabs = mainTabs.some((tab) => tab.name === route.name);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Screen>
        <View style={styles.app}>
          <View style={styles.route}>{renderRoute()}</View>
          {showTabs ? (
            <SafeAreaView edges={['bottom']} style={styles.tabSafe}>
              <View style={[styles.tabs, { backgroundColor: c.surface, borderColor: c.border }]}>
                {mainTabs.map((tab) => {
                  const active = activeMainTab === tab.name;
                  return (
                    <Pressable
                      key={tab.name}
                      accessibilityRole="button"
                      onPress={() => switchTab(tab.name)}
                      style={({ pressed }) => [
                        styles.tab,
                        active && { backgroundColor: c.primarySoft },
                        pressed && styles.pressed
                      ]}
                    >
                      <Ionicons name={tab.icon} size={21} color={active ? c.primary : c.muted} />
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={[
                          styles.tabLabel,
                          { color: active ? c.primary : c.muted }
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </SafeAreaView>
          ) : null}
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1
  },
  route: {
    flex: 1
  },
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md
  },
  bootText: {
    fontSize: 14,
    letterSpacing: 0
  },
  tabSafe: {
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.sm
  },
  tabs: {
    flexDirection: 'row',
    padding: spacing.xs,
    marginBottom: spacing.sm,
    gap: spacing.xs,
    borderRadius: 18,
    borderWidth: 1,
    ...{
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
      elevation: 6
    }
  },
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 8
  },
  pressed: {
    opacity: 0.72
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0
  }
});
