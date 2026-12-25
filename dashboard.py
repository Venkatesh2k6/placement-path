"""Read-only Streamlit analytics for the local SQLite database."""
import os
import sqlite3
from pathlib import Path
import pandas as pd
import streamlit as st

st.set_page_config(page_title="Placement Path Analytics", layout="wide")
st.title("Placement Path · Analytics")
st.caption("Local assessment history. Select a student to explore their progress.")
default_db = Path(__file__).parent / "instance" / "placement.db"
path = Path(os.environ.get("ANALYTICS_DB", str(default_db)))
if not path.exists():
    st.info("Start the API and create an account to initialize the database.")
    st.stop()
with sqlite3.connect(path) as connection:
    users = pd.read_sql_query("SELECT id, name FROM user", connection)
    records = pd.read_sql_query("SELECT user_id, kind, result, created FROM assessment ORDER BY id", connection)
if users.empty or records.empty:
    st.info("Complete an assessment in the web app to see analytics.")
    st.stop()
user_id = st.selectbox("Student", users["id"], format_func=lambda i: str(users.loc[users.id == i, "name"].iloc[0]))
records = records[records.user_id == user_id].copy()
import json
def assessment_score(row):
    result = json.loads(row["result"])
    if row["kind"] == "career":
        return result.get("selected", {}).get("match")
    return result.get("score")

records["score"] = records.apply(assessment_score, axis=1)
scored = records.dropna(subset=["score"])
def latest_score(kind):
    rows = scored[scored.kind == kind]
    return round(float(rows.iloc[-1]["score"])) if not rows.empty else 0

interviews = scored[scored.kind == "interview"]
interview_mean = round(float(interviews.score.mean())) if not interviews.empty else 0
practice = min(100, round(len(interviews) * 25))
ats, skill = latest_score("resume"), latest_score("career")
columns = st.columns(4)
for column, label, value in zip(columns, ["Resume ATS", "Skill match", "Interview average", "Readiness"],
                                [ats, skill, interview_mean, round((ats + skill + interview_mean + practice) / 4)]):
    column.metric(label, f"{value}%")
st.caption(f"{len(records)} saved assessments · {len(interviews)} interview answers")
if not scored.empty:
    st.subheader("Assessment scores")
    st.line_chart(scored.set_index("created")[["score"]])
st.dataframe(records[["created", "kind", "score"]], use_container_width=True)

