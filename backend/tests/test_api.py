"""FastAPI endpoint integration tests."""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "pdf" in body["supportedFormats"]


def test_analyze_txt_upload_success() -> None:
    resume_content = (
        "JORDAN PATEL\nPROFESSIONAL SUMMARY\n"
        "Backend Engineer with 4 years of Python, FastAPI, Docker, and PostgreSQL experience.\n"
        "EXPERIENCE\n"
        "- Built REST APIs with FastAPI and Redis reducing response times by 38%.\n"
        "- Added Pytest test suites covering 90% of critical payment endpoints.\n"
        "SKILLS\nPython, FastAPI, PostgreSQL, Docker, Redis, Pytest\n"
        "EDUCATION\nB.S. Computer Science"
    ).encode("utf-8")
    jd_text = (
        "We are looking for a Backend Software Engineer with hands-on experience designing and "
        "maintaining distributed production web services using Python, FastAPI, PostgreSQL, Docker, "
        "and Kubernetes. Ideal candidates will have strong proficiency writing automated unit tests "
        "and integration suites with Pytest, optimizing database schemas, implementing Redis caching, "
        "monitoring API latency, collaborating in agile engineering teams, and maintaining secure REST APIs."
    )

    res = client.post(
        "/api/analyze",
        files={"resume": ("resume.txt", resume_content, "text/plain")},
        data={"jobDescription": jd_text},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["document"]["filename"] == "resume.txt"
    assert 0 <= data["scores"]["overallMatch"]["value"] <= 100
    assert any(s["name"] == "FastAPI" for s in data["skills"]["matched"])
    assert any(s["name"] == "Kubernetes" for s in data["skills"]["missing"])


def test_invalid_file_and_short_jd_rejected() -> None:
    valid_long_jd = (
        "Senior Backend Engineer opportunity requiring production proficiency in Python, FastAPI, "
        "PostgreSQL, React, Docker, Kubernetes, automated testing with Pytest, REST API security, "
        "performance tuning, cloud deployment workflows, and collaborative software design across "
        "cross-functional engineering teams delivering reliable analytics dashboards and scalable "
        "services for enterprise software customers worldwide."
    )
    res_bad_ext = client.post(
        "/api/analyze",
        files={"resume": ("script.js", b"console.log(1)", "application/javascript")},
        data={"jobDescription": valid_long_jd},
    )
    assert res_bad_ext.status_code == 400

    short_word_jd = (
        "Looking for a Software Engineer skilled in Python, FastAPI, React, PostgreSQL, Docker, "
        "and automated testing for SaaS platform."
    )
    res_short_jd = client.post(
        "/api/analyze",
        files={"resume": ("resume.txt", b"A" * 120, "text/plain")},
        data={"jobDescription": short_word_jd},
    )
    assert res_short_jd.status_code == 400
