export type ThemePreference = 'system' | 'light' | 'dark';

export type Snippet = {
  id: string;
  title: string;
  code: string;
  language: string;
  tags: string[];
  isFavorite: boolean;
  aiResponse: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SnippetInput = {
  title: string;
  code: string;
  language: string;
  tags: string[];
  isFavorite?: boolean;
};

export type SnippetFile = {
  id: string;
  snippetId: string | null;
  name: string;
  uri: string;
  folder: ManagedFolder;
  mimeType: string | null;
  size: number | null;
  createdAt: string;
};

export type ManagedFolder = 'attachments' | 'exports' | 'resources' | 'templates';

export type AppFile = {
  name: string;
  uri: string;
  folder: ManagedFolder;
  isDirectory: boolean;
  size: number | null;
  modifiedAt: number | null;
};

export type ExportFormat = 'txt' | 'js' | 'json';

export type AppPreferences = {
  theme: ThemePreference;
  defaultLanguage: string;
  aiEndpoint: string;
  aiModel: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  provider: AuthProviderId;
  createdAt: string;
  lastLoginAt: string | null;
};

export type AuthMode = 'signin' | 'signup';
export type AuthProviderId = 'email' | 'google' | 'apple';

export type RouteName = 'dashboard' | 'home' | 'favorites' | 'files' | 'settings' | 'detail' | 'editor';

export type Route =
  | { name: 'dashboard' }
  | { name: 'home' }
  | { name: 'favorites' }
  | { name: 'files' }
  | { name: 'settings' }
  | { name: 'detail'; snippetId: string }
  | { name: 'editor'; snippetId?: string };
