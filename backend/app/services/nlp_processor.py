"""NLP preprocessing, tokenization, and structural resume diagnostics."""

import re
from app.models.schemas import SectionDiagnostics

STOP_WORDS: set[str] = {
    "a", "about", "above", "after", "again", "against", "all", "also", "am", "an", "and", "any",
    "are", "as", "at", "be", "because", "been", "before", "being", "below", "between", "both",
    "but", "by", "can", "could", "did", "do", "does", "doing", "down", "during", "each", "either",
    "etc", "few", "for", "from", "further", "had", "has", "have", "having", "he", "her", "here",
    "hers", "herself", "him", "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its",
    "itself", "just", "like", "may", "me", "might", "more", "most", "must", "my", "myself", "need",
    "no", "nor", "not", "now", "of", "off", "on", "once", "only", "or", "other", "our", "ours",
    "ourselves", "out", "over", "own", "per", "same", "shall", "she", "should", "so", "some",
    "such", "than", "that", "the", "their", "theirs", "them", "themselves", "then", "there",
    "these", "they", "this", "those", "through", "to", "too", "under", "until", "up", "use",
    "used", "using", "very", "was", "we", "well", "were", "what", "when", "where", "which",
    "while", "who", "whom", "why", "will", "with", "would", "you", "your", "yours", "yourself",
    "job", "role", "position", "company", "team", "work", "working", "candidate", "ideal",
    "looking", "join", "responsibilities", "requirements", "qualifications", "preferred",
    "required", "ability", "strong", "excellent", "good", "great", "experience", "years", "year",
    "plus", "including", "within", "across", "based", "ensure", "help", "make", "build", "building",
    "develop", "developing", "skills", "knowledge", "understanding", "familiarity", "demonstrated",
    "proven", "track", "record", "equal", "opportunity", "employer", "benefits", "salary", "remote",
    "hybrid", "full", "time", "part", "resume", "cv", "summary", "references", "available",
    "senior", "junior", "staff", "hands", "proficient", "proficiency", "solid", "background",
}

ACTION_VERBS: set[str] = {
    "accelerated", "architected", "automated", "built", "created", "decreased", "delivered",
    "deployed", "designed", "developed", "engineered", "established", "executed", "expanded",
    "implemented", "improved", "increased", "integrated", "launched", "led", "managed",
    "mentored", "migrated", "modernized", "optimized", "orchestrated", "pioneered", "reduced",
    "refactored", "redesigned", "resolved", "scaled", "shipped", "simplified", "spearheaded",
    "streamlined", "tested", "transformed", "tuned", "validated",
}

STANDARD_SECTIONS: list[tuple[str, re.Pattern[str]]] = [
    ("Summary", re.compile(r"^(professional\s+)?(summary|profile|objective|about(\s+me)?)\b", re.I)),
    ("Experience", re.compile(r"^(work\s+|professional\s+)?(experience|employment(\s+history)?|career\s+history)\b", re.I)),
    ("Skills", re.compile(r"^(technical\s+|core\s+)?(skills|competencies|technologies|tech\s+stack)\b", re.I)),
    ("Education", re.compile(r"^education(\s+&\s+certifications)?\b", re.I)),
    ("Projects", re.compile(r"^(key\s+|selected\s+)?projects\b", re.I)),
    ("Certifications", re.compile(r"^(certifications?|licenses?(\s+&\s+certifications?)?|awards?)\b", re.I)),
]


def normalize_whitespace(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\u00a0", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def tokenize(text: str, remove_stopwords: bool = True) -> list[str]:
    cleaned = text.lower()
    replacements = [
        (r"\bc\+\+", " cplusplus "),
        (r"\bc#", " csharp "),
        (r"\.net\b", " dotnet "),
        (r"\bci/cd\b", " cicd "),
        (r"\bfull[\s-]stack\b", " fullstack "),
        (r"\bback[\s-]end\b", " backend "),
        (r"\bfront[\s-]end\b", " frontend "),
        (r"node\.js\b", " nodejs "),
        (r"next\.js\b", " nextjs "),
        (r"react\.js\b", " reactjs "),
        (r"vue\.js\b", " vuejs "),
        (r"scikit-learn", " scikitlearn "),
        (r"tf-idf", " tfidf "),
    ]
    for pattern, repl in replacements:
        cleaned = re.sub(pattern, repl, cleaned)
    cleaned = re.sub(r"[^a-z0-9\s-]", " ", cleaned)
    tokens = [t for t in re.split(r"[\s-]+", cleaned) if t]
    return [
        t
        for t in tokens
        if len(t) >= 2 and not t.isdigit() and (not remove_stopwords or t not in STOP_WORDS)
    ]


def count_words(text: str) -> int:
    return len(re.findall(r"\S+", text))


def extract_years_mentioned(text: str) -> int | None:
    pattern = re.compile(r"(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp|in\s+[a-z]+)", re.I)
    years = [int(m) for m in pattern.findall(text) if int(m) <= 40]
    if not years:
        fallback = re.compile(r"(\d{1,2})\s*\+?\s*(?:years?|yrs?)", re.I)
        years = [int(m) for m in fallback.findall(text) if 1 <= int(m) <= 35]
    return max(years) if years else None


def analyze_resume_structure(resume_text: str, jd_text: str) -> SectionDiagnostics:
    lines = [line.strip() for line in resume_text.split("\n") if line.strip()]
    detected: list[str] = []
    seen: set[str] = set()

    for line in lines:
        heading = re.sub(r"[:\-–—|_#]+$", "", line).strip()
        if len(heading) > 48:
            continue
        for sec_name, pat in STANDARD_SECTIONS:
            if pat.match(heading) and sec_name not in seen:
                seen.add(sec_name)
                detected.append(sec_name)

    missing_sections = [s for s in ["Summary", "Experience", "Skills", "Education"] if s not in seen]
    bullet_lines = [ln for ln in lines if re.match(r"^([•\-–—*]|\d+[.)])\s+", ln)]
    quant_pattern = re.compile(r"(\d+(?:\.\d+)?%|\$[\d,]+(?:\.\d+)?[kKmMbB]?|\b\d{2,}[kKmM]?\+?\b|\b\d+x\b)")

    quantified_count = 0
    action_verb_count = 0
    for bullet in bullet_lines:
        if quant_pattern.search(bullet):
            quantified_count += 1
        stripped = re.sub(r"^([•\-–—*]|\d+[.)])\s+", "", bullet).lower()
        first_word = re.sub(r"[^a-z]", "", stripped.split()[0]) if stripped.split() else ""
        if first_word in ACTION_VERBS:
            action_verb_count += 1

    bullet_count = len(bullet_lines)
    quant_rate = round((quantified_count / bullet_count) * 100) if bullet_count > 0 else 0

    return SectionDiagnostics(
        detectedSections=detected,
        missingSections=missing_sections,
        bulletCount=bullet_count,
        quantifiedBulletCount=quantified_count,
        quantificationRate=quant_rate,
        actionVerbCount=action_verb_count,
        wordCount=count_words(resume_text),
        estimatedYearsMentioned=extract_years_mentioned(resume_text),
        jdYearsRequested=extract_years_mentioned(jd_text),
    )
