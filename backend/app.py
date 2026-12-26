"""Placement Path API. Run with python -m backend.app."""
import io
import json
import os
from pathlib import Path
from datetime import datetime, timezone

import pymupdf as fitz
from docx import Document
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_login import LoginManager, UserMixin, current_user, login_user, logout_user, login_required
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

from backend.ai import ROLES, get_role, analyze_resume, recommendations, question_for, evaluate_answer
from backend.institutions import search_institutions, states as institution_states

load_dotenv()
db = SQLAlchemy()
login = LoginManager()


class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(254), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    profile = db.Column(db.JSON, nullable=False, default=dict)

    def public(self):
        return {"id": self.id, "name": self.name, "email": self.email, "profile": self.profile or {}}


class Assessment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    kind = db.Column(db.String(30), nullable=False)
    result = db.Column(db.JSON, nullable=False)
    created = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def public(self):
        return {"id": self.id, "kind": self.kind, "result": self.result, "created": self.created.isoformat()}


@login.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id)) if user_id.isdigit() else None


@login.unauthorized_handler
def unauthorized():
    return jsonify(error="Please sign in to continue."), 401


def create_app(config=None):
    web_dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"
    app = Flask(__name__, static_folder=str(web_dist), static_url_path="")
    app.config.update(SECRET_KEY=os.environ.get("SECRET_KEY") or os.urandom(32),
                      SQLALCHEMY_DATABASE_URI=os.environ.get("DATABASE_URL", "sqlite:///placement.db"),
                      SQLALCHEMY_TRACK_MODIFICATIONS=False, MAX_CONTENT_LENGTH=5 * 1024 * 1024,
                      SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax")
    if config:
        app.config.update(config)
    db.init_app(app)
    login.init_app(app)
    CORS(app, origins=[os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")], supports_credentials=True)
    with app.app_context():
        db.create_all()

    def body():
        return request.get_json(silent=True) or {}

    def save(kind, result):
        db.session.add(Assessment(user_id=current_user.id, kind=kind, result=result))
        db.session.commit()
        return jsonify(result)

    @app.get("/")
    def web_home():
        if not (web_dist / "index.html").exists():
            return jsonify(message="Placement Path API is running. Start Vite for the web interface.")
        return send_from_directory(web_dist, "index.html")

    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    @app.errorhandler(413)
    def too_large(_):
        return jsonify(error="File exceeds the 5 MB limit."), 413

    @app.get("/api/roles")
    def roles():
        return jsonify(ROLES)

    @app.get("/api/institutions/states")
    def states():
        return jsonify(institution_states())

    @app.get("/api/institutions")
    def institutions():
        query = request.args.get("q", "")[:120].strip()
        state = request.args.get("state", "")[:100].strip()
        return jsonify(search_institutions(query, state))

    @app.get("/api/profile-options")
    def profile_options():
        path = Path(__file__).parent / "data" / "profile_options.json"
        return jsonify(json.loads(path.read_text(encoding="utf-8")))

    @app.post("/api/register")
    def register():
        data = body()
        name = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        if not name or len(name) > 100 or "@" not in email or len(email) > 254 or len(password) < 8:
            return jsonify(error="Enter a name, valid email and password of at least 8 characters."), 400
        if User.query.filter_by(email=email).first():
            return jsonify(error="This email is already registered."), 409
        user = User(name=name, email=email, password_hash=generate_password_hash(password))
        db.session.add(user)
        db.session.commit()
        login_user(user)
        return jsonify(user.public()), 201

    @app.post("/api/login")
    def sign_in():
        data = body()
        user = User.query.filter_by(email=str(data.get("email", "")).strip().lower()).first()
        if not user or not check_password_hash(user.password_hash, str(data.get("password", ""))):
            return jsonify(error="Email or password is incorrect."), 401
        login_user(user)
        return jsonify(user.public())

    @app.post("/api/logout")
    @login_required
    def sign_out():
        logout_user()
        return jsonify(ok=True)

    @app.get("/api/me")
    @login_required
    def me():
        return jsonify(current_user.public())

    @app.put("/api/profile")
    @login_required
    def profile():
        data = body()
        profile = {key: str(data.get(key, ""))[:1000] for key in (
            "education", "projects", "interests", "skills", "institution", "institution_code",
            "institution_state", "qualification",
        )}
        for key in ("technical_skills", "soft_skills", "interest_tags"):
            values = data.get(key, [])
            profile[key] = [str(value)[:80] for value in values[:40]] if isinstance(values, list) else []
        current_user.profile = profile
        db.session.commit()
        return jsonify(current_user.public())

    @app.post("/api/resume")
    @login_required
    def resume():
        file = request.files.get("file")
        if not file or not file.filename:
            return jsonify(error="Choose a PDF or DOCX file."), 400
        extension = file.filename.rsplit(".", 1)[-1].lower()
        try:
            if extension == "pdf":
                with fitz.open(stream=file.read(), filetype="pdf") as document:
                    text = "\n".join(page.get_text() for page in document)
            elif extension == "docx":
                document = Document(io.BytesIO(file.read()))
                text = "\n".join(p.text for p in document.paragraphs)
                text += "\n" + "\n".join(cell.text for table in document.tables for row in table.rows for cell in row.cells)
            else:
                return jsonify(error="Only PDF and DOCX files are supported."), 400
        except Exception:
            return jsonify(error="Unable to read this document. Check that it is a valid, unencrypted file."), 400
        if not text.strip():
            return jsonify(error="No text found. Scanned resumes need OCR before upload."), 400
        return save("resume", analyze_resume(text, request.form.get("job_description", "")))

    @app.post("/api/career")
    @login_required
    def career():
        data = body()
        role = get_role(data.get("role"))
        text = str(data.get("skills", "")).strip()
        if not text:
            last = Assessment.query.filter_by(user_id=current_user.id, kind="resume").order_by(Assessment.id.desc()).first()
            text = " ".join((last.result.get("skills", []) if last else [])) + " " + " ".join(str(v) for v in (current_user.profile or {}).values())
        if not text.strip():
            return jsonify(error="Upload a resume or add your skills and profile details first."), 400
        results = recommendations(text)
        output = {"recommendations": results}
        if role:
            output["selected"] = next(r for r in results if r["name"] == role["name"])
        return save("career", output)

    @app.get("/api/question")
    @login_required
    def question():
        role = request.args.get("role", "Data Analyst")
        category = request.args.get("category", "Technical")
        if not get_role(role) or category not in ("Technical", "Aptitude", "HR", "Behavioral"):
            return jsonify(error="Choose a valid role and category."), 400
        try:
            round_number = max(0, int(request.args.get("round", 0)))
        except ValueError:
            return jsonify(error="Invalid round."), 400
        item = question_for(role, category, round_number)
        return jsonify(question=item["question"], category=category)

    @app.post("/api/interview")
    @login_required
    def interview():
        data = body()
        role, category = data.get("role"), data.get("category")
        answer = str(data.get("answer", "")).strip()
        if not get_role(role) or category not in ("Technical", "Aptitude", "HR", "Behavioral") or not answer:
            return jsonify(error="Choose a role and category and enter an answer."), 400
        try:
            round_number = max(0, int(data.get("round", 0)))
        except (ValueError, TypeError):
            return jsonify(error="Invalid round."), 400
        item = question_for(role, category, round_number)
        result = evaluate_answer(answer, item["keywords"])
        return save("interview", {**result, "role": role, "category": category, "question": item["question"]})

    @app.get("/api/dashboard")
    @login_required
    def dashboard():
        rows = Assessment.query.filter_by(user_id=current_user.id).order_by(Assessment.id.desc()).all()
        resume = next((r.result for r in rows if r.kind == "resume"), {})
        career = next((r.result for r in rows if r.kind == "career"), {})
        interviews = [r.result["score"] for r in rows if r.kind == "interview"]
        ats = resume.get("score", 0)
        skill = career.get("selected", {}).get("match", 0)
        interview_score = round(sum(interviews) / len(interviews)) if interviews else 0
        progress = round(100 * min(len(interviews), 4) / 4)
        return jsonify(ats=ats, skill=skill, interview=interview_score, practice=progress,
                       overall=round((ats + skill + interview_score + progress) / 4),
                       rounds=len(interviews), history=[r.public() for r in rows[:20]],
                       suggestions=resume.get("suggestions", [])[:3])

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000, debug=False)

