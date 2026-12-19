# Tokenomics Simulator

[![CI](https://github.com/afatuliaj/tokenomics-simulator/actions/workflows/ci.yml/badge.svg)](https://github.com/afatuliaj/tokenomics-simulator/actions/workflows/ci.yml)

**Live demo:** [tokenomics-production-99cb1593.up.railway.app](https://tokenomics-production-99cb1593.up.railway.app)

Full-stack containerised token-economy modelling web application built with **Python**, **FastAPI**, **Pydantic**, **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Recharts**, **Zustand**, **Docker**, and **Railway**.

Models daily-resolution token unlock schedules, buy pressure, liquidity depth, and price trajectories over up to 24 months (720 trading days) using a Constant Product Market Maker (`x * y = k`) engine. Results render immediately with no sign-in, email gate, database, or external API keys required.

## Architecture

```mermaid
flowchart TD
    Browser["Browser (Next.js 16 Static Export + Zustand + Recharts)"] -->|"Same-origin POST /api/simulate"| FastAPI["FastAPI + Uvicorn (Python 3.13, non-root USER 10001)"]
    FastAPI --> Static["Exported Static Frontend (frontend/out)"]
    FastAPI --> Validation["Pydantic Validation (100% Allocation Check + Bounds)"]
    Validation --> Engine["CPMM Simulation Engine (720-Day Biphasic Trading)"]
    Engine --> Scenarios["9 Simulation Paths (3 Sell-Through Rates x 3 Growth Offsets)"]
```

## Key engineering highlights

- **Single-origin multi-stage Docker build ([Dockerfile](Dockerfile)):** Stage 1 compiles the static Next.js 16 export (`node:24-bookworm-slim`); Stage 2 copies `frontend/out/` into a minimal `python:3.13-slim` container running as non-root user `10001`, serving both the UI and `/api/simulate` on `${PORT:-8080}`.
- **Daily-resolution CPMM simulation engine ([engine/simulator.py](engine/simulator.py)):** Simulates up to 720 trading days (30 days per month) with biphasic daily buy-then-sell pool updates (`x * y = k`), TGE unlocks, cliff and linear vesting schedules, compounding monthly buyer growth with maturity decay (100% months 1 to 12, 25% months 13 to 18, 12.5% months 19+), optional launch/team buy support, and up to two mid-simulation liquidity injections that recalculate `k`.
- **Coherent 9-path scenario modelling ([engine/models.py](engine/models.py)):** Evaluates Conservative (50%), Moderate (75%), and Aggressive (100%) sell-through assumptions across `-3%`, `0%`, and `+3%` monthly user-growth offsets, sharing a deterministic RNG seed per scenario so confidence bands stay ordered without crossing.
- **Interactive 4-step workflow and five Recharts views ([frontend/src/components/](frontend/src/components/)):** Guided setup (`TokenSetup`, `Allocations`, `BuyPressure`, `Results`) backed by Zustand state management, outputting price trajectories with confidence ribbons, buy vs sell pressure, cumulative stacked supply emissions by stakeholder group, sustain-pressure metrics, and team/revenue charts.
- **Stateless, zero-secret runtime ([api.py](api.py)):** No database, authentication gate, or third-party credentials needed; strict Pydantic input bounds (including allocation totals verified to 100%) with OpenAPI docs disabled in production.
- **Automated GitHub Actions CI pipeline ([.github/workflows/ci.yml](.github/workflows/ci.yml)):** Runs Python compile checks, a 720-day CPMM simulation smoke test, Next.js static export + TypeScript build verification, and a multi-stage Docker build on every push.

## Simulation scenarios and defaults

| Scenario | Band colour | Sell-through rate | Growth sensitivity offsets | Max horizon | Initial pool fraction |
| --- | --- | ---: | --- | --- | ---: |
| Conservative | Green | 50% | `-3%`, `0%`, `+3%` | 24 months (720 days) | 33% of liquidity allocation |
| Moderate | Yellow | 75% | `-3%`, `0%`, `+3%` | 24 months (720 days) | 33% of liquidity allocation |
| Aggressive | Red | 100% | `-3%`, `0%`, `+3%` | 24 months (720 days) | 33% of liquidity allocation |

## Run locally with Docker

```bash
docker build -t tokenomics-simulator .
docker run --rm -p 8080:8080 tokenomics-simulator
```

Open `http://localhost:8080` in your browser.

## Run locally without Docker (Windows PowerShell)

Requires Node 24 and Python 3.13+. From the project root:

```powershell
npm.cmd ci --prefix "frontend"
npm.cmd run build --prefix "frontend"
python -m venv ".venv"
& ".\.venv\Scripts\python.exe" -m pip install -r "requirements.txt"
& ".\.venv\Scripts\python.exe" -m uvicorn api:app --host 127.0.0.1 --port 8001
```

Open `http://127.0.0.1:8001` in a desktop browser, enter a project name and ticker (the sample allocations already total 100%), advance through the setup steps, and run the simulation. Rebuild the frontend (`npm.cmd run build --prefix "frontend"`) after editing UI files.

## Deployment (Railway)

Deploy this directory as the service root using [Dockerfile](Dockerfile) with default build and start commands. The container listens on Railway's supplied `PORT` (defaulting to `8080`) and uses `/` for health checks.
