# HCL HACKATHON

A shared full-stack hackathon starter for a four-person team.

## Quick start

Requirements: Node.js 20 or newer and npm.

```powershell
npm install
npm run dev
```

The development server starts the web app and API together. The web app is at http://localhost:5173 and the API is at http://localhost:3000.

## Project layout

- `apps/web` — React + TypeScript frontend powered by Vite.
- `apps/api` — Express + TypeScript API.
- `packages/shared` — shared TypeScript types and utilities.

## Team collaboration

Create a short-lived branch for each task, push it, and open a pull request into `main`. Keep `main` in a working state and pull before starting each task. Use GitHub Issues or the project board to assign work. Suggested areas for four contributors:

1. Frontend screens and components (`apps/web`).
2. API routes and business logic (`apps/api`).
3. Data model and integrations (`apps/api` and `packages/shared`).
4. UX, testing, accessibility, and deployment setup.

GitHub keeps the shared copy available to everyone, but edits are not live-synced. Teammates should push and pull commits or use pull requests to share updates.

## Scripts

- `npm run dev` — start web and API in development mode.
- `npm run build` — build all workspaces.
- `npm run lint` — type-check all workspaces.

## Environment variables

Copy `.env.example` to `.env` for local development. Never commit real secrets.
