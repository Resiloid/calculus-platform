# Calc'Ulus / ColorMath playtest

A browser math-games platform (Journey + Practice + scores). GitHub holds the code; a host such as [Render](https://render.com) runs it so testers can play from any browser.

## Playtest accounts

Ten accounts are created on first boot. Registration is closed in production.

| Username | Password |
|---|---|
| `player1` … `player10` | `playtest` |

Give each tester one username. Scores are stored per account (`POST /api/scores`).

## Collect results

With `RESEARCH_EXPORT_KEY` set on the host:

- JSON: `/api/scores/export?key=YOUR_KEY`
- CSV: `/api/scores/export?key=YOUR_KEY&format=csv`

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000 and sign in as `player1` / `playtest`.

Copy `.env.example` to `.env` if you want a custom JWT secret or export key.

## Deploy (so testers do not need your laptop)

1. Push this repo to GitHub (private is fine).
2. On [Render](https://dashboard.render.com) → **New** → **Blueprint** → this repo (`render.yaml`), **or** **Web Service** from the repo:
   - Build: `npm install --omit=dev`
   - Start: `npm start`
   - Add env vars from `.env.example` (`JWT_SECRET`, `RESEARCH_EXPORT_KEY`).
3. Share the `https://….onrender.com` URL plus one `playerN` login per tester.

Free Render instances sleep when idle (first load can take ~30s) and the SQLite file is **ephemeral** unless you attach a disk. For a short playtest that is usually enough; attach a disk and set `DB_PATH` to the mount if you need scores to survive restarts.

## Health

`GET /api/health` → `{ "ok": true }`
