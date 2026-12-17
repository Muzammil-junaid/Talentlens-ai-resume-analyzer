# TalentLens — AI Resume Analyzer

TalentLens is an open-source, privacy-first Resume & Job Description Compatibility Analyzer built with React, Tailwind CSS, Recharts, TypeScript/Express, and a modular Python FastAPI + Scikit-learn NLP backend. It evaluates resumes against target job descriptions using TF-IDF vectorization, cosine similarity, canonical skill extraction, and structural diagnostics—without requiring any paid AI API keys.

---

## Key Features

- **Multi-Format Resume Extraction**: Supports PDF, DOCX, TXT, JPG, and PNG resumes with magic-byte signature verification, extension validation, precision OCR extraction for images, and 5 MB upload limits.
- **Real NLP & TF-IDF Matching**: Computes L2-normalized TF-IDF vectors, cosine similarity, and high-signal job keyword overlap.
- **Canonical Skill Taxonomy**: Detects 75+ technical skills and normalizes aliases (e.g., `K8s` -> `Kubernetes`, `Postgres` -> `PostgreSQL`, `Scikit-learn`, `CI/CD`, `C++`, `Node.js`) while separating required vs. preferred job qualifications.
- **Explainable Scoring Dashboard**: Visualizes Overall Match, Skills Match, Keyword Match, and Text Similarity with explicit mathematical formulas and Recharts analytics.
- **Truthful Improvement Plan**: Identifies under-quantified bullet points, missing standard resume sections, and authentic skill/terminology gaps—never encouraging users to fabricate qualifications.
- **Zero-Storage Privacy**: Uploaded files are processed strictly in volatile memory and discarded immediately after scoring.

---

## Technology Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Recharts, Lucide React
- **Primary Live Server (Integrated Preview / Full-Stack)**: Node.js, Express, Multer, `unpdf`, `mammoth`, Gemini Vision OCR / `tesseract.js`
- **Python FastAPI Backend (`backend/`)**: Python 3.11+, FastAPI, Uvicorn, Scikit-learn (`TfidfVectorizer`, `cosine_similarity`), `pypdf`, `python-docx`, `Pillow`, `pytesseract`, Pydantic v2, Pytest

---

## Project Structure

```text
.
├── backend/                     # Modular Python FastAPI + Scikit-learn backend
│   ├── app/
│   │   ├── api/routes.py        # REST API endpoints (/api/health, /api/extract, /api/analyze)
│   │   ├── core/config.py       # Validation rules, limits, and magic-byte checks
│   │   ├── models/schemas.py    # Pydantic v2 response/request schemas
│   │   ├── services/
│   │   │   ├── extractor.py     # pypdf, python-docx, and UTF-8 TXT text extraction
│   │   │   ├── nlp_processor.py # Tokenization, stopwords, section & bullet diagnostics
│   │   │   ├── skill_extractor.py # Canonical skill taxonomy & JD alignment
│   │   │   ├── similarity.py    # Scikit-learn TF-IDF & cosine similarity engine
│   │   │   ├── scoring.py       # Transparent weighted composite score engine
│   │   │   └── recommendations.py # Weak areas & truthful suggestions
│   │   └── main.py              # FastAPI app & Uvicorn entrypoint
│   ├── tests/                   # Pytest unit & API integration tests
│   └── requirements.txt
├── src/                         # React + Vite frontend & TypeScript NLP engine
│   ├── components/              # Modular SaaS dashboard UI components
│   ├── engine/                  # Mirror TypeScript NLP, TF-IDF, extraction & tests
│   ├── types/analysis.ts        # Shared TypeScript interfaces
│   └── App.tsx
├── samples/                     # Sample resume & job description for testing
│   ├── sample_resume.txt
│   └── sample_job_description.txt
├── server.ts                    # Integrated Express + Vite full-stack server (port 3000)
├── package.json
├── LICENSE
└── README.md
```

---

## Screenshots

> Add screenshots of your running deployment before publishing to your portfolio:

- `docs/screenshots/workspace-upload.png` — Drag-and-drop resume upload and job description workspace
- `docs/screenshots/score-dashboard.png` — Composite match gauge, dimension breakdown, and domain coverage charts
- `docs/screenshots/skills-matrix.png` — Searchable skill alignment table and keyword gap diagnostics
- `docs/screenshots/recommendations.png` — Prioritized truthful suggestions and weak-area report

---

## Installation & Running Locally

### Option 1: Full-Stack Integrated Server (Node + Vite on Port 3000)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Option 2: Python FastAPI Backend + Vite Frontend

1. **Start the FastAPI backend (port 8000)**:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

2. **Start the Vite frontend (port 5173 or 3000)** with `/api` proxied to `http://localhost:8000`.

---

## API Documentation

### `GET /api/health`
Returns service status, upload ceiling (`5242880` bytes), and supported extensions (`pdf`, `docx`, `txt`, `jpg`, `jpeg`, `png`).

### `POST /api/extract`
Accepts `multipart/form-data` with field `resume` (PDF, DOCX, TXT, JPG, or PNG) and returns extracted character count, extraction method, and normalized preview.

### `POST /api/analyze`
Accepts `multipart/form-data` with:
- `resume`: Uploaded file (PDF, DOCX, TXT, JPG, or PNG, max 5 MB)
- `jobDescription`: Target job description text (60–30,000 characters)

Returns full compatibility JSON (`scores`, `skills`, `keywords`, `diagnostics`, `weakAreas`, `recommendations`).

Example `curl` test using the bundled samples:

```bash
curl -X POST http://localhost:3000/api/analyze \
  -F "resume=@samples/sample_resume.txt" \
  -F "jobDescription=$(cat samples/sample_job_description.txt)"
```

---

## Running Tests

### TypeScript Engine Unit Tests (`node:test`)

```bash
npx --yes tsx --test src/engine/__tests__/engine.test.ts
```

### Python FastAPI & Scikit-learn Tests (`pytest`)

```bash
cd backend
pytest -v
```

### Frontend Production Build & Type Check

```bash
npm run lint
npm run build
```

---

## Scoring Transparency

$$\text{Overall Match} = 0.45 \times \text{Skills Match} + 0.30 \times \text{Keyword Match} + 0.25 \times \text{Text Similarity}$$

- **Skills Match**: Weighted ratio of matched job-description skills (required skills weighted 2× over preferred skills).
- **Keyword Match**: Percentage of top high-salience job-description terms present in the resume.
- **Text Similarity**: `cosine_similarity × 100` computed over L2-normalized TF-IDF document vectors.

---

## Future Improvements

- Optional OCR fallback (`pytesseract`) for scanned image-only PDFs.
- Semantic sentence-transformer embeddings (`all-MiniLM-L6-v2`) alongside lexical TF-IDF.
- Side-by-side multi-job comparison matrix for candidates targeting multiple roles.
- Exportable formatted PDF compatibility reports.

---

## License

Released under the [MIT License](LICENSE).
