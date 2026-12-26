# Placement Path

[Live demo](https://placement-path-demo.onrender.com) · [Android APK](https://github.com/Venkatesh2k6/placement-path/releases/tag/v1.0.2-android-demo)

A local-first placement preparation workspace for college students. Analyze a resume, explore career fit, practice interview rounds and track progress in a React dashboard. A separate Streamlit view explores local assessment history.

## Features

- Searchable Indian institution directory, categorized technical and workplace skills, interests and project starters. See [directory sources and coverage](docs/INSTITUTION_DIRECTORY.md).

- PDF and DOCX text extraction, section checks, skill detection and job-description comparison
- Role-specific skill gaps and learning topics
- Explainable career recommendations from a locally trained scikit-learn classifier
- Technical, aptitude, HR and behavioral interview practice with keyword feedback
- Student accounts, profiles and saved assessments in SQLite
- Responsive React workspace and a read-only Streamlit analytics dashboard

## Technology

An Android app is also available in `frontend/android`. See [Android setup and build instructions](ANDROID.md).

React, Vite, CSS and Lucide icons on the frontend. Flask, Flask-SQLAlchemy, Flask-Login, PyMuPDF, python-docx, scikit-learn, pandas and NumPy on the backend. SQLite stores local records.

## Architecture

The browser calls the Flask JSON API through Vite's development proxy. The API extracts document text in memory, evaluates it with local rules and the trained classifier, then saves assessment summaries to SQLite. Streamlit reads the same local database for analytics. Raw resume files are not retained.

## Windows setup in VS Code

Install Python 3.11 or 3.12, Node.js 20 or newer, and Git. Open this folder in VS Code. In the PowerShell terminal, run the following commands from the project root.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m backend.init_db
Set-Location frontend
npm.cmd install
Set-Location ..
```

If Python 3.12 is unavailable, use an installed supported version, for example `py -3.11`. Set a unique random value for SECRET_KEY in your local .env before starting. Keep .env private. No paid API is required.

### Run the application

Open two VS Code terminals, both at the project root.

Terminal 1

```powershell
.\.venv\Scripts\python.exe -m backend.app
```

Terminal 2

```powershell
Set-Location frontend
npm.cmd run dev
```

Open http://localhost:5173. The API is at http://127.0.0.1:5000. Create an account to save assessments. The initial dashboard is labeled sample data.

### Optional analytics

In a third terminal, from the project root

```powershell
.\.venv\Scripts\python.exe -m streamlit run dashboard.py
```

The Streamlit view is intended for local use on your own database. If DATABASE_URL is customized, set ANALYTICS_DB to the matching SQLite file path.

## How scoring works

Resume scoring awards points for four recognizable section labels, detected skills and text length. It is a heuristic, and results can differ from commercial ATS products. Job comparison checks known skills only. Scanned PDFs require OCR before upload.

Skill match is the percentage of role skills found. A TF-IDF and logistic regression model trained on the small illustrative profiles.csv dataset supplies a second signal. Ranking combines 70% skill match and 30% model probability. The sample dataset is synthetic and is not evidence of hiring demand. Predictions are educational guidance, with no guaranteed job or salary outcome.

Interview scoring measures coverage of expected terms. It cannot judge factual accuracy or communication quality. The readiness score averages the latest ATS score, selected role skill match, mean interview score and practice progress. Practice progress reaches 100% after four saved answers. Missing assessments count as zero.

## Model and tests

```powershell
.\.venv\Scripts\python.exe -m backend.train
.\.venv\Scripts\python.exe -m pytest
Set-Location frontend
npm.cmd run build
Set-Location ..
```

The model trains from the bundled sample data at API startup. The training command reports cross-validation on this tiny illustrative dataset. It is not a real-world accuracy estimate.

## Project workflow

1. Register and fill in education, projects, interests and skills.
2. Upload a text-based PDF or DOCX and optionally paste a job description.
3. Select a role in Skill Gap and calculate recommendations.
4. Explore Job Matches and Career Predictor for ranked roles.
5. Complete interview rounds and review feedback.
6. Return to Dashboard to see saved progress, then open Streamlit for historical analytics.

Try the fictional resumes in `samples/`. To regenerate them, run `python -m backend.make_samples` in the activated environment.

## API

See [backend/api.md](backend/api.md) for routes and request formats.

## Screenshots

Screenshots use a fictional student profile.

![Student dashboard](docs/screenshots/student-dashboard.jpg)

![Career predictions](docs/screenshots/career-predictions.jpg)

![Sample dashboard](docs/screenshots/dashboard.jpg)

## Hosting

See [deployment instructions](DEPLOYMENT.md) for the Docker image and Render demo Blueprint. The free demo's SQLite data is temporary.

## GitHub publication

Suggested description

> A local-first AI placement preparation platform with resume analysis, explainable career recommendations, mock interviews and student analytics.

Suggested topics

`placement-preparation`, `career-prediction`, `resume-analyzer`, `react`, `flask`, `scikit-learn`, `streamlit`, `student-project`

Create an empty repository on GitHub, then run from this project folder. Replace the URL with your repository URL.

```powershell
git init
git add .
git commit -m "Build Placement Path preparation platform"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/placement-path.git
git push -u origin main
```

Check that .env, the local database and virtual environment are absent from the staged files. They are excluded by .gitignore.

## Resume description

Built a full-stack placement preparation platform using React, Flask and SQLite, integrating document parsing, explainable scikit-learn career recommendations, interview feedback and Streamlit analytics.

## Demo presentation

Show the sample dashboard, create a fictional account, upload a sample resume, compare a target role, answer two interview questions and show the updated readiness dashboard. Explain the sample dataset and limitations of keyword scoring.

## Future enhancements

Add OCR for scanned resumes, a larger consented and validated training dataset, richer interview question banks, accessibility testing and production deployment infrastructure.

## Scope

This is a local educational portfolio application. It is not a hosted production service. Use fictional data for demonstrations. See LICENSE and CONTRIBUTING.md.

