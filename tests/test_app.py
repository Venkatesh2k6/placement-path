import io
from pathlib import Path
import pytest
from docx import Document
from backend.app import create_app, db
from backend.ai import extract_skills, analyze_resume, recommendations, question_for


@pytest.fixture
def client():
    app = create_app({"TESTING": True, "SECRET_KEY": "test-only", "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"})
    with app.test_client() as client:
        yield client
    with app.app_context():
        db.drop_all()


def register(client):
    return client.post("/api/register", json={"name": "Student", "email": "student@example.com", "password": "sample-password"})


def test_skills_and_scoring():
    assert extract_skills("Python, SQL and Power BI") == ["Power BI", "Python", "SQL"]
    result = analyze_resume("Education Projects Skills Experience Python SQL", "Python SQL Excel")
    assert 0 <= result["score"] <= 100
    assert result["missing_keywords"] == ["Excel"]
    assert result["job_match"] == 67


def test_recommendations():
    results = recommendations("Python SQL Excel Power BI Statistics Data Visualization")
    assert results[0]["name"] == "Data Analyst"
    assert results[0]["match"] == 100
    assert question_for("Data Analyst", "Technical", 0) != question_for("Data Analyst", "Technical", 1)


def test_assessment_flow(client):
    assert client.get("/api/dashboard").status_code == 401
    assert register(client).status_code == 201
    assert client.put("/api/profile", json={"skills": "Python SQL"}).status_code == 200
    document = Document()
    document.add_paragraph("Education Skills Projects Python SQL Excel")
    stream = io.BytesIO()
    document.save(stream)
    stream.seek(0)
    response = client.post("/api/resume", data={"file": (stream, "resume.docx"), "job_description": "Python Excel"})
    assert response.status_code == 200
    assert response.json["job_match"] == 100
    assert client.post("/api/resume", data={"file": (io.BytesIO(b"bad"), "resume.txt")}).status_code == 400
    assert client.post("/api/career", json={"role": "Data Analyst"}).status_code == 200
    assert client.get("/api/question?role=Data+Analyst&category=Technical&round=1").status_code == 200
    response = client.post("/api/interview", json={"role": "Data Analyst", "category": "Technical", "answer": "Check missing values and distribution, then impute or drop with bias in mind."})
    assert response.json["score"] == 100
    assert client.get("/api/dashboard").json["rounds"] == 1
    assert client.post("/api/logout").status_code == 200
    assert client.post("/api/login", json={"email": "student@example.com", "password": "sample-password"}).status_code == 200


def test_pdf_sample(client):
    register(client)
    path = Path(__file__).resolve().parent.parent / "samples" / "fictional-resume.pdf"
    with path.open("rb") as resume:
        response = client.post("/api/resume", data={"file": (resume, "resume.pdf")})
    assert response.status_code == 200
    assert "Python" in response.json["skills"]
    assert response.json["score"] > 0


def test_empty_profile_requires_input(client):
    register(client)
    assert client.post("/api/career", json={"role": "Data Analyst"}).status_code == 400

