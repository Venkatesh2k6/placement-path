"""Local, explainable assessment methods using a curated sample role dataset."""
import json
import re
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

DATA = Path(__file__).parent / "data"
ROLES = json.loads((DATA / "roles.json").read_text(encoding="utf-8"))
ALIASES = {
    "Power BI": ["power bi", "powerbi"],
    "Machine Learning": ["machine learning", "ml"],
    "REST APIs": ["rest api", "rest apis", "restful", "rest"],
    "Data Visualization": ["data visualization", "data visualisation", "visualization"],
    "Data Structures": ["data structures", "data structure"],
    "Testing": ["testing", "pytest", "unit tests"],
    "JavaScript": ["javascript", "js"],
}
SKILLS = sorted({skill for role in ROLES for skill in role["skills"]})


def extract_skills(text):
    """Match normalized skill names and common aliases at word boundaries."""
    return [skill for skill in SKILLS if any(
        re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, re.I)
        for term in ALIASES.get(skill, [skill])
    )]


def get_role(name):
    return next((role for role in ROLES if role["name"] == name), None)


def train_model():
    frame = pd.read_csv(DATA / "profiles.csv")
    model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression(max_iter=1000, random_state=42))
    model.fit(frame["profile"], frame["role"])
    return model


MODEL = train_model()


def recommendations(text):
    probabilities = MODEL.predict_proba([text])[0]
    labels = MODEL.classes_
    skills = set(extract_skills(text))
    results = []
    for role in ROLES:
        matched = sorted(skills.intersection(role["skills"]))
        missing = sorted(set(role["skills"]) - skills)
        match = round(100 * len(matched) / len(role["skills"]))
        probability = float(probabilities[list(labels).index(role["name"])]) * 100
        results.append({**role, "matched": matched, "missing": missing,
                        "match": match, "ranking": round(0.7 * match + 0.3 * probability, 1),
                        "model_probability": round(float(probabilities[list(labels).index(role["name"])]) * 100, 1)})
    return sorted(results, key=lambda r: r["ranking"], reverse=True)


def analyze_resume(text, job_description=""):
    skills = extract_skills(text)
    sections = {
        "Education": r"\beducation\b|\bdegree\b",
        "Experience": r"\bexperience\b|\binternship\b",
        "Skills": r"\bskills\b|\btechnologies\b",
        "Projects": r"\bprojects?\b",
    }
    found = [name for name, pattern in sections.items() if re.search(pattern, text, re.I)]
    words = len(text.split())
    score = min(100, len(found) * 15 + min(len(skills) * 5, 25) + (15 if words >= 100 else 5 if words >= 30 else 0))
    tips = [f"Add a clearly labeled {name} section if applicable." for name in sections if name not in found]
    if len(skills) < 5:
        tips.append("Include relevant skills you can demonstrate with projects.")
    if words < 100:
        tips.append("Add specific accomplishments and measurable project outcomes.")
    target = extract_skills(job_description)
    return {"score": score, "skills": skills, "sections": found, "word_count": words,
            "suggestions": tips, "missing_keywords": sorted(set(target) - set(skills)),
            "job_match": round(100 * len(set(target) & set(skills)) / len(target)) if target else None}


QUESTIONS = {
    "Technical": {
        "Data Analyst": ("How would you investigate missing values in a dataset?", ["missing", "distribution", "impute", "drop", "bias"]),
        "Data Scientist": ("How do you evaluate a classification model?", ["precision", "recall", "validation", "accuracy", "test"]),
        "Python Developer": ("How would you design a REST API endpoint?", ["http", "request", "response", "status", "route"]),
        "Software Developer": ("When would you use a hash map?", ["key", "value", "lookup", "hash", "constant"]),
        "Machine Learning Engineer": ("How would you monitor a deployed model?", ["drift", "latency", "metrics", "performance", "data"]),
    },
    "Aptitude": ("A team completes 3 of 5 tasks in a day. What percentage is complete? Explain.", ["60", "3/5", "0.6", "percent"]),
    "HR": ("Why are you interested in this career path?", ["interest", "skills", "project", "career", "learn"]),
    "Behavioral": ("Describe a time you resolved a team disagreement.", ["situation", "task", "action", "result", "team"]),
}


EXTRA_QUESTIONS = {
    "Technical": {
        "Data Analyst": ("How would you join two tables and check the result?", ["join", "key", "duplicate", "rows"]),
        "Data Scientist": ("What is overfitting and how can you reduce it?", ["training", "validation", "regularization", "generalize"]),
        "Python Developer": ("How would you test a Python service?", ["unit", "test", "mock", "response"]),
        "Software Developer": ("How does binary search work?", ["sorted", "middle", "half", "log"]),
        "Machine Learning Engineer": ("How would you build a repeatable training pipeline?", ["data", "preprocess", "train", "validate"]),
    },
    "Aptitude": ("A price rises from 80 to 100. What is the percentage increase?", ["20", "25", "80", "percent"]),
    "HR": ("What is one skill you are developing and how?", ["skill", "learn", "practice", "project"]),
    "Behavioral": ("Describe a project setback and how you handled it.", ["situation", "action", "result", "learn"]),
}


def question_for(role, category, round_number=0):
    item = QUESTIONS["Technical"][role] if category == "Technical" else QUESTIONS[category]
    if round_number % 2:
        item = EXTRA_QUESTIONS[category][role] if category == "Technical" else EXTRA_QUESTIONS[category]
    return {"question": item[0], "keywords": item[1], "category": category}


def evaluate_answer(answer, keywords):
    matched = [word for word in keywords if word.lower() in answer.lower()]
    missing = [word for word in keywords if word not in matched]
    score = round(100 * len(matched) / len(keywords))
    return {"score": score, "strengths": matched, "weaknesses": missing,
            "suggestion": "Explain your reasoning with a concrete example. Consider covering: " + ", ".join(missing) if missing else "Add a concrete example to support your explanation."}

