# DoodleSchedulingFrontend

Demo chat app for the Doodle frontend challenge — a polling-based chat UI built with Vite, React, TypeScript, and styled-components.

## Features

- Send and receive messages, polling the backend every 3s for new ones
- Infinite scroll-back: loads older messages as you scroll to the top
- Optimistic sends with rollback + error notification on failure
- Debug control to switch the active username without a real login flow

## Getting started

Requires the backend from `https://github.com/DoodleScheduling/frontend-challenge-chat-api` running.

```bash
npm install
cp .env.example .env   # adjust if your API runs elsewhere
npm run dev
```

## Scripts

- `npm run dev` — start the Vite dev server
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build
- `npm run lint` — run oxlint

## Environment variables

| Variable            | Description                                                       |
| ------------------- | ----------------------------------------------------------------- |
| `VITE_API_BASE_URL` | Base URL of the chat API (default `http://localhost:3000/api/v1`) |
| `VITE_API_TOKEN`    | Bearer token sent with every API request                          |

## Project structure

```
src/
  api/       fetch-based API client (client.ts, messages.ts, types.ts)
  utils/     formatting helpers (timestamps, HTML entity decoding)
  App.tsx    chat UI and polling/scroll logic
```
