# API reference

All assessment and profile routes require a signed-in browser session. JSON errors contain an `error` string.

| Method | Path | Input |
|---|---|---|
| GET | /api/roles | None |
| POST | /api/register | JSON name, email, password |
| POST | /api/login | JSON email, password |
| POST | /api/logout | None |
| GET | /api/me | None |
| PUT | /api/profile | JSON education, projects, interests, skills |
| POST | /api/resume | Multipart file and optional job_description |
| POST | /api/career | JSON role and optional skills text |
| GET | /api/question | Query role, category |
| POST | /api/interview | JSON role, category, answer |
| GET | /api/dashboard | None |

The local API runs at http://127.0.0.1:5000. Vite proxies /api during development.

