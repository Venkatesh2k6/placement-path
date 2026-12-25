# Hosting the demo

The Docker image serves the built React app and Flask API from the same address. The Android app can connect to that HTTPS address using its connection screen.

## Render demo

1. Sign in to Render and connect the GitHub repository.
2. Create a Blueprint from the `main` branch using `render.yaml`.
3. Review the free web service plan and deploy the Blueprint.
4. Open the generated HTTPS URL and check `/api/health`.
5. Enter the same HTTPS origin in the Android app's connection screen. Register a fictional account and test an assessment.

The free demo uses SQLite on an ephemeral filesystem. Accounts and assessments can disappear on restart or redeploy. Avoid real student data. Render free services can also spin down when idle.

For persistent use, provision a persistent database and set `DATABASE_URL` to a SQLAlchemy-compatible database URL with its driver installed. Review hosting costs and data retention before enabling real accounts.

## Run the container locally

```powershell
docker build -t placement-path .
docker run --rm -p 10000:10000 -e SECRET_KEY=local-demo-only placement-path
```

Open http://localhost:10000 for the web app. Android requires a reachable HTTPS origin.
