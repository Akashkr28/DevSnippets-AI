import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { AppFile, ExportFormat, ManagedFolder, Snippet } from '@/types';
import { languageExtensions } from '@/constants/languages';
import { safeFileName } from '@/utils/id';

export const ROOT_DIR =
  Platform.OS === 'web' ? 'devsnippets-web://root/' : new Directory(Paths.document, 'DevSnippetsAI').uri;

export const managedFolders: ManagedFolder[] = [
  'attachments',
  'exports',
  'resources',
  'templates'
];

type WebFileRecord = AppFile & {
  content: string;
  mimeType: string | null;
};

const WEB_STORE_KEY = 'devsnippets.webFiles.v1';

function isWebRuntime() {
  return Platform.OS === 'web';
}

function emptyWebStore(): Record<ManagedFolder, WebFileRecord[]> {
  return {
    attachments: [],
    exports: [],
    resources: [],
    templates: []
  };
}

function readWebStore() {
  if (typeof window === 'undefined') {
    return emptyWebStore();
  }

  const raw = window.localStorage.getItem(WEB_STORE_KEY);
  if (!raw) {
    return emptyWebStore();
  }

  try {
    return { ...emptyWebStore(), ...JSON.parse(raw) } as Record<ManagedFolder, WebFileRecord[]>;
  } catch {
    return emptyWebStore();
  }
}

function writeWebStore(store: Record<ManagedFolder, WebFileRecord[]>) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(WEB_STORE_KEY, JSON.stringify(store));
  }
}

function webUri(folder: ManagedFolder, name: string) {
  return `devsnippets-web://${folder}/${encodeURIComponent(name)}`;
}

function writeWebFile(
  folder: ManagedFolder,
  name: string,
  content: string,
  mimeType: string | null
) {
  const store = readWebStore();
  const uri = webUri(folder, name);
  const record: WebFileRecord = {
    name,
    uri,
    folder,
    isDirectory: false,
    size: content.length,
    modifiedAt: Date.now(),
    content,
    mimeType
  };

  store[folder] = [record, ...store[folder].filter((file) => file.uri !== uri)];
  writeWebStore(store);
  return record;
}

function findWebFile(uri: string) {
  const store = readWebStore();
  return managedFolders.flatMap((folder) => store[folder]).find((file) => file.uri === uri) ?? null;
}

export type TemplateResource = {
  name: string;
  fileName: string;
  folder: ManagedFolder;
  content: string;
};

export const templateResources: TemplateResource[] = [
  {
    name: 'React Native Hook',
    fileName: 'useDebouncedValue.ts',
    folder: 'templates',
    content: `import { useEffect, useState } from 'react';

export function useDebouncedValue<T>(value: T, delay = 250) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);

  return debouncedValue;
}
`
  },
  {
    name: 'SQL Table Starter',
    fileName: 'snippet-table.sql',
    folder: 'resources',
    content: `CREATE TABLE snippets (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  code TEXT NOT NULL,
  language TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
`
  },
  {
    name: 'Fetch Utility',
    fileName: 'typedFetch.ts',
    folder: 'templates',
    content: `export async function typedFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(\`Request failed: \${response.status}\`);
  }

  return response.json() as Promise<T>;
}
`
  }
];

function rootDirectory() {
  return new Directory(Paths.document, 'DevSnippetsAI');
}

function folderDirectory(folder: ManagedFolder) {
  return new Directory(rootDirectory(), folder);
}

function writeNativeTextFile(
  folder: ManagedFolder,
  name: string,
  content: string,
  mimeType: string | null
) {
  const file = new File(folderDirectory(folder), name);
  if (file.exists) {
    file.delete();
  }
  file.create({ intermediates: true, overwrite: true });
  file.write(content);
  const info = file.info();

  return {
    name,
    uri: file.uri,
    folder,
    mimeType,
    size: info.exists ? info.size ?? null : null
  };
}

export async function ensureFileSystemReady() {
  if (isWebRuntime()) {
    writeWebStore(readWebStore());
    return;
  }

  const root = rootDirectory();
  root.create({ intermediates: true, idempotent: true });
  for (const folder of managedFolders) {
    folderDirectory(folder).create({ intermediates: true, idempotent: true });
  }
}

export async function listManagedFiles(folder: ManagedFolder): Promise<AppFile[]> {
  await ensureFileSystemReady();

  if (isWebRuntime()) {
    return readWebStore()[folder]
      .map(({ content: _content, mimeType: _mimeType, ...file }) => file)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  const files = folderDirectory(folder).list().map((entry) => {
    const info = entry.info();
    return {
      name: entry.name,
      uri: entry.uri,
      folder,
      isDirectory: entry instanceof Directory,
      size: info.exists ? info.size ?? null : null,
      modifiedAt: info.exists ? info.modificationTime ?? null : null
    };
  });

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listAllManagedFiles() {
  const groups = await Promise.all(managedFolders.map((folder) => listManagedFiles(folder)));
  return groups.flat();
}

function snippetBaseName(snippet: Snippet) {
  return `${safeFileName(snippet.title)}-${snippet.id.slice(-6)}`;
}

export function extensionForSnippet(snippet: Snippet) {
  return languageExtensions[snippet.language.toLowerCase()] ?? 'txt';
}

export function buildExportContent(snippet: Snippet, format: ExportFormat) {
  if (format === 'json') {
    return JSON.stringify(snippet, null, 2);
  }

  if (format === 'txt') {
    return [
      snippet.title,
      `Language: ${snippet.language}`,
      `Tags: ${snippet.tags.join(', ') || 'none'}`,
      '',
      snippet.code
    ].join('\n');
  }

  return snippet.code;
}

export async function exportSnippet(snippet: Snippet, format: ExportFormat) {
  await ensureFileSystemReady();
  const fileName = `${snippetBaseName(snippet)}.${format}`;

  if (isWebRuntime()) {
    const mimeType = format === 'json' ? 'application/json' : 'text/plain';
    const file = writeWebFile('exports', fileName, buildExportContent(snippet, format), mimeType);
    return {
      name: file.name,
      uri: file.uri,
      folder: file.folder,
      mimeType,
      size: file.size
    };
  }

  return writeNativeTextFile(
    'exports',
    fileName,
    buildExportContent(snippet, format),
    format === 'json' ? 'application/json' : 'text/plain'
  );
}

export async function saveCodeFile(snippet: Snippet) {
  await ensureFileSystemReady();
  const extension = extensionForSnippet(snippet);
  const fileName = `${snippetBaseName(snippet)}.${extension}`;

  if (isWebRuntime()) {
    const file = writeWebFile('exports', fileName, snippet.code, 'text/plain');
    return {
      name: file.name,
      uri: file.uri,
      folder: file.folder,
      mimeType: 'text/plain',
      size: file.size
    };
  }

  return writeNativeTextFile('exports', fileName, snippet.code, 'text/plain');
}

export async function copyIntoAttachments(
  sourceUri: string,
  snippetId: string,
  originalName = 'screenshot.jpg'
) {
  await ensureFileSystemReady();
  const extension = originalName.split('.').pop() || 'jpg';
  const fileName = `${snippetId}-${Date.now()}.${extension}`;

  if (isWebRuntime()) {
    const file = writeWebFile('attachments', fileName, sourceUri, extension.toLowerCase() === 'png' ? 'image/png' : 'image/jpeg');
    return {
      name: file.name,
      uri: sourceUri,
      folder: file.folder,
      mimeType: file.mimeType,
      size: file.size
    };
  }

  const source = new File(sourceUri);
  const destination = new File(folderDirectory('attachments'), fileName);
  if (destination.exists) {
    destination.delete();
  }
  source.copy(destination);
  const info = destination.info();

  return {
    name: fileName,
    uri: destination.uri,
    folder: 'attachments' as ManagedFolder,
    mimeType: extension.toLowerCase() === 'png' ? 'image/png' : 'image/jpeg',
    size: info.exists ? info.size ?? null : null
  };
}

export async function deleteManagedFile(file: Pick<AppFile, 'uri'>) {
  if (isWebRuntime()) {
    const store = readWebStore();
    for (const folder of managedFolders) {
      store[folder] = store[folder].filter((item) => item.uri !== file.uri);
    }
    writeWebStore(store);
    return;
  }

  const info = Paths.info(file.uri);
  if (!info.exists) {
    return;
  }
  if (info.isDirectory) {
    new Directory(file.uri).delete();
  } else {
    new File(file.uri).delete();
  }
}

export async function moveManagedFile(file: AppFile, targetFolder: ManagedFolder) {
  await ensureFileSystemReady();

  if (isWebRuntime()) {
    const store = readWebStore();
    const record = findWebFile(file.uri);
    if (!record) {
      throw new Error('File not found.');
    }

    for (const folder of managedFolders) {
      store[folder] = store[folder].filter((item) => item.uri !== file.uri);
    }

    const moved = { ...record, folder: targetFolder, uri: webUri(targetFolder, record.name), modifiedAt: Date.now() };
    store[targetFolder] = [moved, ...store[targetFolder].filter((item) => item.uri !== moved.uri)];
    writeWebStore(store);
    return moved.uri;
  }

  const targetFile = new File(folderDirectory(targetFolder), file.name);
  if (targetFile.exists) {
    targetFile.delete();
  }
  new File(file.uri).move(targetFile);
  return targetFile.uri;
}

export async function copyManagedFile(file: AppFile, targetFolder: ManagedFolder) {
  await ensureFileSystemReady();

  if (isWebRuntime()) {
    const record = findWebFile(file.uri);
    if (!record) {
      throw new Error('File not found.');
    }

    const copied = writeWebFile(targetFolder, record.name, record.content, record.mimeType);
    return copied.uri;
  }

  const targetFile = new File(folderDirectory(targetFolder), file.name);
  if (targetFile.exists) {
    targetFile.delete();
  }
  new File(file.uri).copy(targetFile);
  return targetFile.uri;
}

export async function installTemplateResource(resource: TemplateResource) {
  await ensureFileSystemReady();

  if (isWebRuntime()) {
    const file = writeWebFile(resource.folder, resource.fileName, resource.content, 'text/plain');
    return {
      name: file.name,
      uri: file.uri,
      folder: file.folder,
      mimeType: 'text/plain',
      size: file.size
    };
  }

  return writeNativeTextFile(resource.folder, resource.fileName, resource.content, 'text/plain');
}

export async function readManagedTextFile(file: AppFile) {
  if (isWebRuntime()) {
    const record = findWebFile(file.uri);
    if (!record) {
      throw new Error('File not found.');
    }
    return record.content;
  }

  return new File(file.uri).text();
}

export async function shareFile(uri: string) {
  if (isWebRuntime()) {
    const record = findWebFile(uri);
    if (record && typeof navigator !== 'undefined' && 'share' in navigator) {
      await navigator.share({ title: record.name, text: record.content });
      return;
    }

    throw new Error('Sharing is not available in this browser.');
  }

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(uri);
}

export function formatBytes(size: number | null) {
  if (size === null) {
    return 'Unknown size';
  }
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
