# How EVOS connects to the ML model

```mermaid
flowchart LR
  UI[React app] -->|GET /api/v1/ml/...| BE[EVOS Node backend]
  BE -->|GET /v1/...| ML[EVOS ML API, Python]
  ML --> M[(saved model and test results)]
  ML --> R[(India station registry)]
```

The browser never calls Python directly. The Node backend forwards a short
allow-list of read-only routes (`backend/connectors/ml.mjs`), so there is one
origin, no CORS setup, and the ML address stays on the server.

## Run it locally

You need two terminals. First, the ML service (repository `EVOS_ML`, Python 3.12
or newer to load the committed model):

```powershell
python -m venv .venv
```

```powershell
.\.venv\Scripts\python -m pip install -e .
```

```powershell
.\.venv\Scripts\python scripts/start_api.py
```

The Stations page needs the registry (`scripts/sync_stations.py`), and the
forecast replay needs test results (`scripts/train_final.py`, about 10 minutes).
Both are built locally and are not committed; the commands are in the EVOS_ML
README.

Second, this app:

```powershell
pnpm install
```

```powershell
pnpm dev
```

Set `EVOS_ML_URL` for the backend if the ML service is not at
`http://127.0.0.1:8000`.

## What the app shows

| Page | Data | Source route |
|---|---|---|
| Load forecast, station tab | Model forecast for the next hour beside what happened | `replay/{station}`, `evaluation` |
| Load forecast, depot tab | The depot simulation (not the model) | none |
| India stations | 1,872 registered stations and their forecast status | `stations`, `coverage` |

## What "accurate" means here

The station tab replays November and December 2024 for eight charging stations in
one Chinese city. Average error is 79 kW against 103 kW for "same time
yesterday"; a weighted mix of simple rules does about as well. It is a research
model, and nothing from it is fed into the depot simulation.

## Making it forecast your depot

1. Record the depot's average charging power every 15 minutes, for several months.
2. Load it with the ML repository's interval loader and retrain.
3. Send the last 7 days (672 readings) to `POST /v1/forecast/station`, from this
   backend, on a timer.
4. Add the returned station id to the app.

Until then the depot view stays a simulation and says so.

## Deploying

Vercel runs the React app and the Node backend. The Python service has to run
elsewhere (any host that runs FastAPI), with `EVOS_ML_URL` pointing at it. It has
no authentication, so keep it private to the backend. Without it the two new
pages show "service unavailable" and the rest of EVOS works as before.
