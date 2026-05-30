# DevSnippets AI

Offline-first developer utility app built with Expo SDK 55, React Native, and TypeScript.

## Run

```bash
npm install
npm start
```

For browser smoke testing:

```bash
npm run web -- --port 8081
```

## Major Features

- Create, edit, delete, search, and favorite snippets.
- SQLite-backed local snippet database.
- Local file manager for attachments, exports, resources, templates, delete, move, copy, preview, and share.
- Export snippets as `.txt`, `.js`, or `.json`.
- AI explanation workflow with SecureStore API key storage and an offline local draft fallback.
- Separate landing page and auth screen.
- Email, Google, and Apple authentication options for the local vault flow.
- Working light/dark/system theme switcher with AsyncStorage persistence.
- Workspace dashboard with activity stats and recent snippets.

## Visual Assets

- Landing image: Unsplash photo "Laptop with code, plant, and mug on desk" by Daniil Komov. Source: `https://unsplash.com/photos/kGckUUhBJC8`

## Database Structure

SQLite database: `devsnippets.db`

`snippets`

- `id` text primary key
- `title` text
- `code` text
- `language` text
- `tags` text JSON array
- `isFavorite` integer boolean
- `aiResponse` text nullable
- `createdAt` text ISO date
- `updatedAt` text ISO date

`snippet_files`

- `id` text primary key
- `snippetId` text nullable foreign key
- `name` text
- `uri` text unique
- `folder` text
- `mimeType` text nullable
- `size` integer nullable
- `createdAt` text ISO date

## Offline Storage Approach

Core snippet workflows read and write SQLite first, so creating, editing, searching, deleting, and viewing favorites continue to work offline. Preferences are stored in AsyncStorage, while provider API keys and the local-vault session are stored in SecureStore when available. AI responses are saved back to SQLite with the snippet, making generated notes readable later without a network connection.

## Authentication Flow

The app uses an offline local-vault flow. First launch shows a simple landing page with the app logo, app name, and Next button. The next screen handles authentication with sign-in/sign-up tabs and email, Google, and Apple options. Email passwords are salted and hashed with Expo Crypto before storage. Session data is stored in SecureStore, and Settings includes a Lock Workspace action that clears the session and returns to the landing page.

## File Management

Expo FileSystem stores app-managed files under `DevSnippetsAI/` in the app document directory:

- `attachments`
- `exports`
- `resources`
- `templates`

The File Manager screen lists files by folder, previews text/image resources, deletes files, and moves or copies files between managed folders. Snippet exports and attachments also create `snippet_files` records so related files can appear on the snippet detail screen.

## AI Integration Workflow

Settings accepts an OpenAI-compatible chat endpoint, model name, and API key. The API key is saved with SecureStore. On a snippet detail screen, Generate sends the snippet title, language, tags, and code to the configured provider and saves the Markdown response to SQLite. If no API key is configured, the app generates a clearly labeled local draft so the workflow remains demoable offline.

## Verification

Completed checks:

- `npm run typecheck`
- `npx expo install --check`
- Browser smoke test on `http://localhost:8081`: create snippet, favorite snippet, generate explanation, export JSON, and view the export in File Manager.
- SDK 55 smoke test on `http://localhost:8081`: Home and File Manager load with the upgraded dependency set.
- Production-flow smoke test on `http://localhost:8081`: landing page, auth screen, Google option, create/unlock local vault, switch theme, lock workspace, and sign back in.
