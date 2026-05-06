# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run setup        # First-time setup: install deps, generate Prisma client, run migrations
npm run dev          # Dev server with Turbopack (reads .env for ANTHROPIC_API_KEY)

# Build & Production
npm run build
npm start

# Testing
npm test             # Run all Vitest tests
npm test -- path/to/test.ts  # Run a single test file

# Linting
npm run lint

# Database
npm run db:reset     # Reset database to initial state
```

## Architecture

UIGen is an AI-powered React component generator with live preview. Users describe a UI and Claude generates React components that render in a sandboxed iframe — no files are written to disk.

### Core Data Flow

1. User sends a message in the chat
2. `ChatProvider` (`src/lib/contexts/chat-context.tsx`) sends it to `/api/chat`
3. The route streams Claude responses using Vercel AI SDK `streamText()`
4. Claude calls two tools to modify the virtual file system:
   - `str_replace_editor` (`src/lib/tools/str-replace.ts`) — edit file content
   - `file_manager` (`src/lib/tools/file-manager.ts`) — create/delete files
5. Tool calls update `VirtualFileSystem` in real-time via `FileSystemProvider`
6. `PreviewFrame` (`src/components/preview/PreviewFrame.tsx`) renders the iframe by compiling JSX with Babel Standalone in the browser
7. If authenticated, the project (messages + serialized file system) is saved to SQLite

### Virtual File System

`VirtualFileSystem` (`src/lib/file-system.ts`) is the central data structure — an in-memory representation of all generated files. It is serializable so it can be persisted in the `Project.data` DB column and rehydrated on page load.

### AI Model

`getLanguageModel()` in `src/lib/provider.ts` returns a real Anthropic Claude model (`claude-haiku-4-5`) when `ANTHROPIC_API_KEY` is set, or a `MockLanguageModel` that returns static fake tool calls for demo/dev use without an API key.

The system prompt defining how Claude generates components lives in `src/lib/prompts/generation.tsx`.

### Preview Rendering

`src/lib/transform/jsx-transformer.ts` transforms the virtual files into runnable browser code by:
- Compiling JSX with Babel Standalone
- Creating an import map for dependencies (React, Radix UI, etc.)
- Auto-detecting entry points (`App.jsx`, `index.jsx`, etc.)

### UI Layout

Three-panel layout in `src/app/main-content.tsx`:
- **Left (35%)**: Chat interface
- **Right (65%)**: Tabs for Preview (iframe) | Code (FileTree + Monaco editor)

Resizable panels use Radix UI Resizable.

### Authentication

JWT sessions via `jose`, passwords hashed with bcrypt, stored in SQLite. Anonymous users are supported — projects without a `userId` are tracked client-side via `src/lib/anon-work-tracker.ts`. Server actions are in `src/actions/`.

### Database

Prisma with SQLite. Schema: `User` (email/password) → `Project` (name, messages JSON, data JSON). Run `npx prisma studio` to inspect the database.

### Path Aliases

`@/*` maps to `src/*` (configured in `tsconfig.json`).
