import * as SQLite from 'expo-sqlite';

import { Snippet, SnippetFile, SnippetInput } from '@/types';
import { createId } from '@/utils/id';

type SnippetRow = {
  id: string;
  title: string;
  code: string;
  language: string;
  tags: string;
  isFavorite: number;
  aiResponse: string | null;
  createdAt: string;
  updatedAt: string;
};

type FileRow = {
  id: string;
  snippetId: string | null;
  name: string;
  uri: string;
  folder: SnippetFile['folder'];
  mimeType: string | null;
  size: number | null;
  createdAt: string;
};

let database: SQLite.SQLiteDatabase | null = null;

function mapSnippet(row: SnippetRow): Snippet {
  let tags: string[] = [];
  try {
    tags = JSON.parse(row.tags);
  } catch {
    tags = [];
  }

  return {
    id: row.id,
    title: row.title,
    code: row.code,
    language: row.language,
    tags,
    isFavorite: row.isFavorite === 1,
    aiResponse: row.aiResponse,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function mapFile(row: FileRow): SnippetFile {
  return {
    id: row.id,
    snippetId: row.snippetId,
    name: row.name,
    uri: row.uri,
    folder: row.folder,
    mimeType: row.mimeType,
    size: row.size,
    createdAt: row.createdAt
  };
}

export async function getDb() {
  if (!database) {
    database = await SQLite.openDatabaseAsync('devsnippets.db');
  }

  return database;
}

export async function initDatabase() {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS snippets (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      code TEXT NOT NULL,
      language TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      isFavorite INTEGER NOT NULL DEFAULT 0,
      aiResponse TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS snippet_files (
      id TEXT PRIMARY KEY NOT NULL,
      snippetId TEXT,
      name TEXT NOT NULL,
      uri TEXT NOT NULL UNIQUE,
      folder TEXT NOT NULL,
      mimeType TEXT,
      size INTEGER,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (snippetId) REFERENCES snippets(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_snippets_updated ON snippets(updatedAt DESC);
    CREATE INDEX IF NOT EXISTS idx_snippets_favorite ON snippets(isFavorite);
    CREATE INDEX IF NOT EXISTS idx_files_snippet ON snippet_files(snippetId);
  `);
}

export async function listSnippets(search = '') {
  const db = await getDb();
  const normalized = `%${search.trim()}%`;

  const rows = search.trim()
    ? await db.getAllAsync<SnippetRow>(
        `SELECT * FROM snippets
         WHERE title LIKE ? OR code LIKE ? OR language LIKE ? OR tags LIKE ?
         ORDER BY isFavorite DESC, updatedAt DESC`,
        normalized,
        normalized,
        normalized,
        normalized
      )
    : await db.getAllAsync<SnippetRow>(
        'SELECT * FROM snippets ORDER BY isFavorite DESC, updatedAt DESC'
      );

  return rows.map(mapSnippet);
}

export async function listFavoriteSnippets(search = '') {
  const db = await getDb();
  const normalized = `%${search.trim()}%`;
  const rows = search.trim()
    ? await db.getAllAsync<SnippetRow>(
        `SELECT * FROM snippets
         WHERE isFavorite = 1 AND (title LIKE ? OR code LIKE ? OR language LIKE ? OR tags LIKE ?)
         ORDER BY updatedAt DESC`,
        normalized,
        normalized,
        normalized,
        normalized
      )
    : await db.getAllAsync<SnippetRow>(
        'SELECT * FROM snippets WHERE isFavorite = 1 ORDER BY updatedAt DESC'
      );

  return rows.map(mapSnippet);
}

export async function getSnippet(id: string) {
  const db = await getDb();
  const row = await db.getFirstAsync<SnippetRow>('SELECT * FROM snippets WHERE id = ?', id);
  return row ? mapSnippet(row) : null;
}

export async function createSnippet(input: SnippetInput) {
  const db = await getDb();
  const now = new Date().toISOString();
  const snippet: Snippet = {
    id: createId('snippet'),
    title: input.title.trim(),
    code: input.code,
    language: input.language.trim() || 'Text',
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
    isFavorite: input.isFavorite ?? false,
    aiResponse: null,
    createdAt: now,
    updatedAt: now
  };

  await db.runAsync(
    `INSERT INTO snippets
      (id, title, code, language, tags, isFavorite, aiResponse, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    snippet.id,
    snippet.title,
    snippet.code,
    snippet.language,
    JSON.stringify(snippet.tags),
    snippet.isFavorite ? 1 : 0,
    snippet.aiResponse,
    snippet.createdAt,
    snippet.updatedAt
  );

  return snippet;
}

export async function updateSnippet(id: string, input: SnippetInput) {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE snippets
     SET title = ?, code = ?, language = ?, tags = ?, isFavorite = ?, updatedAt = ?
     WHERE id = ?`,
    input.title.trim(),
    input.code,
    input.language.trim() || 'Text',
    JSON.stringify(input.tags.map((tag) => tag.trim()).filter(Boolean)),
    input.isFavorite ? 1 : 0,
    now,
    id
  );

  return getSnippet(id);
}

export async function deleteSnippet(id: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM snippets WHERE id = ?', id);
}

export async function toggleFavorite(id: string, nextValue: boolean) {
  const db = await getDb();
  await db.runAsync(
    'UPDATE snippets SET isFavorite = ?, updatedAt = ? WHERE id = ?',
    nextValue ? 1 : 0,
    new Date().toISOString(),
    id
  );
}

export async function saveAiResponse(id: string, response: string) {
  const db = await getDb();
  await db.runAsync(
    'UPDATE snippets SET aiResponse = ?, updatedAt = ? WHERE id = ?',
    response,
    new Date().toISOString(),
    id
  );
}

export async function upsertFileRecord(file: Omit<SnippetFile, 'id' | 'createdAt'>) {
  const db = await getDb();
  const record: SnippetFile = {
    ...file,
    id: createId('file'),
    createdAt: new Date().toISOString()
  };

  await db.runAsync(
    `INSERT OR REPLACE INTO snippet_files
      (id, snippetId, name, uri, folder, mimeType, size, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    record.id,
    record.snippetId,
    record.name,
    record.uri,
    record.folder,
    record.mimeType,
    record.size,
    record.createdAt
  );

  return record;
}

export async function listFilesForSnippet(snippetId: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<FileRow>(
    'SELECT * FROM snippet_files WHERE snippetId = ? ORDER BY createdAt DESC',
    snippetId
  );

  return rows.map(mapFile);
}

export async function deleteFileRecordByUri(uri: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM snippet_files WHERE uri = ?', uri);
}
