"""Skill extraction and taxonomy alignment service."""

import re
from collections import defaultdict
from app.models.schemas import CategoryCoverage, SkillMatchItem, SkillsReport

SKILL_TAXONOMY: list[tuple[str, str, list[str]]] = [
    ("Python", "Languages", ["python", "python3"]),
    ("JavaScript", "Languages", ["javascript", "js", "es6", "ecmascript"]),
    ("TypeScript", "Languages", ["typescript", "ts"]),
    ("Java", "Languages", ["java"]),
    ("C++", "Languages", ["c++", "cpp"]),
    ("C#", "Languages", ["c#", "csharp"]),
    ("Go", "Languages", ["golang", "go language"]),
    ("Rust", "Languages", ["rust"]),
    ("SQL", "Languages", ["sql", "t-sql", "pl/sql"]),
    ("Bash", "Languages", ["bash", "shell scripting", "zsh"]),
    ("React", "Frontend", ["react", "react.js", "reactjs"]),
    ("Next.js", "Frontend", ["next.js", "nextjs"]),
    ("Vue.js", "Frontend", ["vue", "vue.js", "vuejs"]),
    ("Angular", "Frontend", ["angular", "angularjs"]),
    ("Tailwind CSS", "Frontend", ["tailwind", "tailwindcss", "tailwind css"]),
    ("HTML5", "Frontend", ["html", "html5"]),
    ("CSS3", "Frontend", ["css", "css3", "scss", "sass"]),
    ("Vite", "Frontend", ["vite", "vitejs"]),
    ("Recharts", "Frontend", ["recharts"]),
    ("FastAPI", "Backend & APIs", ["fastapi"]),
    ("Django", "Backend & APIs", ["django", "django rest framework"]),
    ("Flask", "Backend & APIs", ["flask"]),
    ("Node.js", "Backend & APIs", ["node.js", "nodejs", "node js"]),
    ("Express.js", "Backend & APIs", ["express", "express.js", "expressjs"]),
    ("REST APIs", "Backend & APIs", ["rest", "rest api", "rest apis", "restful"]),
    ("GraphQL", "Backend & APIs", ["graphql", "apollo"]),
    ("Uvicorn", "Backend & APIs", ["uvicorn", "gunicorn"]),
    ("OAuth 2.0 / JWT", "Backend & APIs", ["oauth", "oauth2", "oauth 2.0", "jwt"]),
    ("Machine Learning", "AI & Machine Learning", ["machine learning", "ml"]),
    ("NLP", "AI & Machine Learning", ["nlp", "natural language processing"]),
    ("Scikit-learn", "AI & Machine Learning", ["scikit-learn", "sklearn", "scikit learn"]),
    ("TF-IDF", "AI & Machine Learning", ["tf-idf", "tfidf", "tf idf"]),
    ("Cosine Similarity", "AI & Machine Learning", ["cosine similarity"]),
    ("PyTorch", "AI & Machine Learning", ["pytorch", "torch"]),
    ("TensorFlow", "AI & Machine Learning", ["tensorflow", "keras"]),
    ("Pandas", "AI & Machine Learning", ["pandas"]),
    ("NumPy", "AI & Machine Learning", ["numpy"]),
    ("Vector Search", "AI & Machine Learning", ["vector search", "embeddings", "faiss", "pgvector"]),
    ("PostgreSQL", "Data & Databases", ["postgresql", "postgres"]),
    ("MySQL", "Data & Databases", ["mysql"]),
    ("MongoDB", "Data & Databases", ["mongodb", "mongo"]),
    ("Redis", "Data & Databases", ["redis"]),
    ("Elasticsearch", "Data & Databases", ["elasticsearch", "opensearch"]),
    ("Docker", "Cloud & DevOps", ["docker", "dockerfile", "containerization"]),
    ("Kubernetes", "Cloud & DevOps", ["kubernetes", "k8s"]),
    ("AWS", "Cloud & DevOps", ["aws", "amazon web services", "ec2", "s3", "lambda"]),
    ("GCP", "Cloud & DevOps", ["gcp", "google cloud", "cloud run"]),
    ("Azure", "Cloud & DevOps", ["azure", "microsoft azure"]),
    ("CI/CD", "Cloud & DevOps", ["ci/cd", "cicd", "github actions", "jenkins", "gitlab ci"]),
    ("Linux", "Cloud & DevOps", ["linux", "ubuntu", "debian"]),
    ("Git", "Cloud & DevOps", ["git", "github", "gitlab"]),
    ("Pytest", "Testing & Quality", ["pytest", "unittest"]),
    ("Jest", "Testing & Quality", ["jest", "vitest"]),
    ("Playwright", "Testing & Quality", ["playwright", "cypress", "selenium"]),
    ("Unit Testing", "Testing & Quality", ["unit testing", "unit tests", "tdd"]),
    ("Integration Testing", "Testing & Quality", ["integration testing", "integration tests", "e2e testing"]),
    ("System Design", "Architecture & Practices", ["system design", "software architecture"]),
    ("Agile / Scrum", "Architecture & Practices", ["agile", "scrum", "kanban"]),
    ("Code Review", "Architecture & Practices", ["code review", "code reviews"]),
    ("Security Best Practices", "Architecture & Practices", ["owasp", "application security", "input validation"]),
]


def _alias_pattern(alias: str) -> re.Pattern[str]:
    return re.compile(rf"(?<![a-z0-9]){re.escape(alias)}(?![a-z0-9])", re.I)


def extract_skills(text: str) -> dict[str, tuple[str, int]]:
    found: dict[str, tuple[str, int]] = {}
    for canonical, category, aliases in SKILL_TAXONOMY:
        total = sum(len(_alias_pattern(alias).findall(text)) for alias in aliases)
        if total > 0:
            found[canonical] = (category, total)
    return found


def _infer_importance(skill_name: str, jd_text: str) -> str:
    aliases = next((a for c, _, a in SKILL_TAXONOMY if c == skill_name), [skill_name.lower()])
    in_preferred = False
    in_required = False
    for raw_line in jd_text.split("\n"):
        line = raw_line.lower()
        if len(line) < 60 and re.search(r"(preferred|nice to have|bonus|optional|plus)\b", line):
            in_preferred, in_required = True, False
        elif len(line) < 60 and re.search(r"(requirements|required|qualifications|must have|core skills)\b", line):
            in_required, in_preferred = True, False
        for alias in aliases:
            if _alias_pattern(alias).search(line):
                if in_preferred or re.search(r"(nice to have|preferred|bonus|plus)\b", line):
                    return "preferred"
                if in_required or re.search(r"(required|must|proficient|strong)\b", line):
                    return "required"
    return "required"


def compare_skills(resume_text: str, jd_text: str) -> SkillsReport:
    res_skills = extract_skills(resume_text)
    jd_skills = extract_skills(jd_text)

    matched: list[SkillMatchItem] = []
    missing: list[SkillMatchItem] = []
    extra: list[SkillMatchItem] = []

    for name, (category, jd_count) in jd_skills.items():
        importance = _infer_importance(name, jd_text)
        if name in res_skills:
            matched.append(
                SkillMatchItem(
                    name=name,
                    category=category,
                    status="matched",
                    importance=importance,  # type: ignore[arg-type]
                    resumeMentions=res_skills[name][1],
                    jdMentions=jd_count,
                )
            )
        else:
            missing.append(
                SkillMatchItem(
                    name=name,
                    category=category,
                    status="missing",
                    importance=importance,  # type: ignore[arg-type]
                    resumeMentions=0,
                    jdMentions=jd_count,
                )
            )

    for name, (category, res_count) in res_skills.items():
        if name not in jd_skills:
            extra.append(
                SkillMatchItem(
                    name=name,
                    category=category,
                    status="extra",
                    importance="general",
                    resumeMentions=res_count,
                    jdMentions=0,
                )
            )

    matched.sort(key=lambda s: (-s.jdMentions, s.name))
    missing.sort(key=lambda s: (0 if s.importance == "required" else 1, -s.jdMentions, s.name))
    extra.sort(key=lambda s: (-s.resumeMentions, s.name))

    cat_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for item in matched:
        cat_totals[item.category][0] += 1
        cat_totals[item.category][1] += 1
    for item in missing:
        cat_totals[item.category][1] += 1

    coverage = [
        CategoryCoverage(
            category=cat,
            matched=counts[0],
            required=counts[1],
            coveragePct=round((counts[0] / counts[1]) * 100) if counts[1] > 0 else 0,
        )
        for cat, counts in sorted(cat_totals.items(), key=lambda kv: -kv[1][1])
    ]

    return SkillsReport(matched=matched, missing=missing, extra=extra, categoryCoverage=coverage)
