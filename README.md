# XICraft Football

**Same match. Your tactics. A different story.**

[Open the hosted app](https://xicraft-web-mcgnlphj.onslate.in)

XICraft is a football tactical sandbox built for the Dream11 hiring assignment. It gives fans a way to explore the question they ask during a difficult match: **what if my team changed its tactics now?**

Choose either team at a supported live checkpoint, change its formation and tactics, and compare a hypothetical continuation against the original plan. Clearly labelled fictional demos provide a repeatable way to explore the complete experience when no suitable live fixture is available.

## Try it

1. Open the app and select **Demo** for the most reliable walkthrough, or **Live** to browse provider-reported ongoing matches.
2. Open a match, choose either team and select **Take control** to freeze a checkpoint.
3. Use **Diagnose checkpoint** for grounded tactical advice.
4. Change formation, swap compatible on-pitch players, adjust team tactics or set player instructions.
5. Run the simulation and compare **Original** against **Your tactics**: win/draw/loss probabilities, expected goals and shots, trade-offs and a representative simulated timeline.
6. Use **Explain this result**, then refine your plan or reset to the original configuration.

No account is required. Live fixtures with stale, incomplete or unsupported data explain why control is unavailable; they are never silently replaced with fictional matches.

## Features

- **Live match context:** PitchAPI discovery, reported score/clock/statistics, lineup validation and eligibility checks.
- **Either-team manager mode:** choose either side and work with 4-3-3, 4-2-3-1, 4-4-2, 3-4-3, 3-5-2 or 3-4-2-1.
- **Manual tactical controls:** swap compatible on-pitch players, adjust mentality, pressing, defensive line, width, tempo and passing directness, and set position-appropriate player instructions.
- **Immutable snapshots:** refreshing the real match cannot alter an existing simulation branch.
- **Paired simulations:** baseline and alternative share the same checkpoint, fixed opposition policy and reproducible seed.
- **Outcome comparison:** engine-owned probabilities, expected remaining play, sensitivity information and explicit assumptions.
- **Tactical advice:** diagnose checkpoint issues and explain the benefits and costs of your changes. Groq supports authorized synthetic scenarios; live-source advice uses labelled deterministic analysis. Advice never edits your team automatically.
- **Responsive interaction:** desktop/mobile layouts, keyboard controls, loading/error states and preserved drafts on failure.

## How it works

```text
PitchAPI live data / authored synthetic scenario
  -> validation and immutable checkpoint
  -> manual tactical alternative
  -> shared numerical engine: original vs alternative
  -> comparison and grounded advisory explanation
```

The Python engine uses seeded, shot-based Monte Carlo simulation to compare two branches: continuing with the original plan and applying your alternative. Both start from the same score, minute and players. The opponent's plan remains fixed while its simulated outcomes respond to the tactical interaction.

Every numerical outcome comes from the engine. AI explains those results and their supporting evidence; it cannot modify coefficients or invent probabilities. The displayed continuation is a representative simulated sequence, not the actual future match.

## Project structure

```text
frontend/                         Next.js application, tactical editor and comparison UI
backend/app/                      FastAPI endpoints, match validation and advisory adapters
scripts/feasibility/simulation/    Shared simulation engine and tactical rules
tests/                            Backend and numerical-model tests
frontend/tests/                   Frontend contracts, rendering and integration tests
docs/                             API reference and simulation methodology
```

## Limitations

- The model is **uncalibrated and exploratory**. Results do not establish that a tactical change would cause a real victory and are not betting advice.
- Live control requires a supported regulation-time, 11-versus-11 checkpoint with valid data. Discovery is partial; freshness, provider coverage and quotas affect availability.
- Starting formations and assumed editor positions are distinguished from verified current positions. Missing player abilities and tactical intent are not presented as observed facts.
- Assignment swaps reposition the frozen XI. Bench substitutions, fatigue, injuries, historical replay and actual-versus-simulated result comparisons are not supported.
- Reported aggregate xG is display evidence, not automatically simulation shot-quality input. Synthetic scenarios are explicitly fictional and remain separate from live matches.

## Run locally

Use **Python 3.13** (locally tested with 3.13.15) and **Node.js 24.18.x**. Run the backend from the repository root because it imports the shared kernel under `scripts/`.

Backend (PowerShell):

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
$env:PITCHAPI_ENABLED='false'
$env:AI_ENABLED='false'
$env:XICRAFT_PUBLIC_RELEASE='false'
$env:XICRAFT_CORS_ORIGINS='http://localhost:3000'
.venv/Scripts/python.exe -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8000 --workers 1
```

Frontend (another terminal, from the repository root):

```powershell
cd frontend
npm ci --include=dev
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8000/api/v1'
$env:NEXT_PUBLIC_RELEASE_MODE='true'
npm run dev
```

Open **http://localhost:3000**. Synthetic demos need no API credentials. On macOS/Linux, use `.venv/bin/python` and the equivalent shell environment-variable syntax.

For live mode, export `PITCHAPI_ENABLED=true`, `PITCHAPI_PUBLIC_USE_CONFIRMED=true` and the server-only `PITCHAPI_API_KEY` in the backend environment. For synthetic Groq advice, configure server-only `GROQ_API_KEY`, `AI_ENABLED=true` and `AI_FREE_TIER_CONFIRMED=true` only for a verified unpaid project. See [.env.example](.env.example) and [frontend/.env.example](frontend/.env.example) for configuration; examples are not automatically loaded as process flags. Never put credentials in `NEXT_PUBLIC_*` variables.

## Technology stack

| Layer | Implementation |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS |
| API and validation | FastAPI, Pydantic, HTTPX |
| Simulation | Shared Python numerical kernel with seeded reproducibility |
| Advisory AI | Groq `openai/gpt-oss-20b` and deterministic fallback |
| Hosting | Zoho Catalyst Slate frontend and AppSail backend |

The hosted app uses a same-origin API proxy. Backend deployment requires **one instance and one worker**: sessions, caches and request allowances are process-local and reset on restart. The launcher supports Catalyst's `X_ZOHO_CATALYST_LISTEN_PORT` and standard `PORT`, binding to `0.0.0.0`.

Live discovery is partial and on demand. Provider freshness, fixture coverage and supported formations determine availability. PitchAPI is capped at **30 attempts per process**; Groq at **6 attempts per process**. Global/per-client rate limits, payload bounds, timeouts and simulation concurrency limits protect the public demo. When allowances expire, synthetic simulation and deterministic advice remain available.

## Development checks

```powershell
.venv/Scripts/python.exe -B scripts/run_tests.py
npm test --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
npm run typecheck --prefix frontend
```

Build before a clean standalone TypeScript check so Next.js can generate route types. Keep live acquisition disabled for offline tests to avoid consuming provider requests.

## Further details

- [Backend API reference](docs/backend/api-reference.md)
- [Simulation methodology](docs/feasibility/simulation-methodology.md)
- [Frontend setup and test workflow](frontend/README.md)
- [Product requirements](PRD.md)
- [Technical design](TRD.md)
