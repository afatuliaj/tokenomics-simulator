# Tokenomics Simulator

The Next.js interface and the Python simulation engine run as one Railway service.
The browser sends model parameters to POST /api/simulate on the same origin.
Results appear immediately. The app has no sign-in, email collection, database or required secrets.

## Railway

Deploy this directory as the service root using the Dockerfile. Leave the build and start overrides empty. Generate a public Railway domain in the service networking settings. The container listens on the supplied PORT, defaulting to 8080. Use / for the health check.

## Local preview in PowerShell

From the extracted project directory, use Node 24 and Python 3.13 or 3.14.

```powershell
npm.cmd ci --prefix frontend
npm.cmd run build --prefix frontend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8001
```

Open http://127.0.0.1:8001 in a desktop browser. Enter a project name and ticker. The sample allocations total 100%. Use Next Step twice, then Run Simulation. The five charts should appear directly. Rebuild the frontend after editing its source.
