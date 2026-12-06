# XICraft Football — Frontend

**Same match. Your tactics. A different story.**

This is the Next.js frontend for XICraft. It covers the full journey: Match Centre → Match Overview → Take Control → Tactical Sandbox → Simulate → Results → Refine and rerun.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

By default the app talks to a **built-in mock backend** (`app/api/mock`), so it runs on its own using clearly labelled synthetic demo data. To use the real FastAPI service:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api npm run dev
```

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Exercising UI states (mock only)

Add `?mock=<scenario>` to a URL: `empty`, `error`, `stale`, `slow` or `ai_error`. The Live and Historical tabs show their gated "unavailable" states by default. To see an expired snapshot, open a sandbox URL whose timestamp is more than 2 hours old.

## Structure

| Path | Purpose |
| --- | --- |
| `types/api.ts` | API contracts. **Provisional**: align these with `docs/backend/api-reference.md` and `docs/backend/ai-api-reference.md`. |
| `lib/api/` | Typed client: configurable base URL, structured errors, in-flight request de-duplication, idempotency keys for simulations. |
| `lib/mock/` | Synthetic catalogue, fixtures and a deterministic stand-in engine. Used only by the mock route handler. |
| `lib/tactics.ts` | Draft editing: deterministic formation reassignment, swaps, instruction compatibility. Does no outcome modelling. |
| `components/matches` | Hero, Match Centre, match cards, overview (scoreboard, stats, provenance, team selector, lineups). |
| `components/tactics` | Sandbox layout, SVG pitch with player markers and instruction popovers, team tactics, validation, action bar. |
| `components/results` | Outcome comparison (Recharts), metrics, scorelines, rule ledger, sensitivity, hypothetical timeline. |
| `components/ai` | Read-only advisory and explanation cards (Gemini vs. labelled deterministic fallback). |

## Product boundaries enforced in the UI

- All tactical changes are manual. There is no chat input, no free-form prompt and no "apply AI changes" action. AI runs only when you explicitly ask for it and never blocks editing or simulation.
- The opposition is read-only. Snapshots are immutable, and refining always runs against the same snapshot.
- Missing statistics display as unavailable, never as zero. Synthetic and hypothetical content is labelled wherever it appears.
- The frontend does no outcome calculations. Every number on the results screen comes from the backend response.
- Team identity uses neutral initials: no club crests and no player images.

## Assets

- **Hero video:** upload an MP4 named `hero.mp4` to `frontend/public/videos/` (on GitHub: open that folder → **Add file → Upload files**). It loops, muted, behind the home-page hero. A `hero.webm` alongside it is optional; browsers that support WebM use it first. Uploading a new file with the same name replaces the old one, and the change appears on the next deploy. To host the video elsewhere, set `NEXT_PUBLIC_HERO_VIDEO_BASE` to its URL without the extension and rebuild. If no video is found, or the visitor prefers reduced motion, the hero shows the still photo.
- **Hero still:** `public/images/hero-stadium.jpg` is shown under the video and as the fallback.
