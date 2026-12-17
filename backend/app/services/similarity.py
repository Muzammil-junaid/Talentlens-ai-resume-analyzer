"""Scikit-learn TF-IDF vectorization, cosine similarity, and keyword extraction."""

import math
from collections import Counter
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.models.schemas import KeywordItem
from app.services.nlp_processor import tokenize


def analyze_tfidf_and_keywords(
    resume_text: str, jd_text: str, top_n: int = 18
) -> tuple[float, int, list[KeywordItem], int, int]:
    """Compute Scikit-learn TF-IDF cosine similarity and top JD keyword overlap."""
    resume_tokens = tokenize(resume_text, remove_stopwords=True)
    jd_tokens = tokenize(jd_text, remove_stopwords=True)

    resume_doc = " ".join(resume_tokens)
    jd_doc = " ".join(jd_tokens)

    if not resume_doc or not jd_doc:
        return 0.0, 0, [], 0, 0

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 1),
        sublinear_tf=True,
        smooth_idf=True,
        norm="l2",
        token_pattern=r"(?u)\b[a-z0-9]{2,}\b",
    )
    tfidf_matrix = vectorizer.fit_transform([resume_doc, jd_doc])
    raw_cosine = float(cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0])
    raw_cosine = max(0.0, min(1.0, raw_cosine))
    text_similarity_score = round(min(100.0, raw_cosine * 100.0))

    jd_counts = Counter(jd_tokens)
    res_counts = Counter(resume_tokens)

    candidates = [
        {
            "term": term,
            "score": round((1.0 + math.log(count)) / 2.0, 4),
            "jdCount": count,
            "resumeCount": res_counts.get(term, 0),
        }
        for term, count in jd_counts.items()
    ]
    candidates.sort(key=lambda c: (-c["jdCount"], -c["score"], -c["resumeCount"], c["term"]))

    top_keywords = [
        KeywordItem(
            term=item["term"],
            jdScore=item["score"],
            jdCount=item["jdCount"],
            resumeCount=item["resumeCount"],
            matched=item["resumeCount"] > 0,
        )
        for item in candidates[:top_n]
    ]

    matched_kw_count = sum(1 for kw in top_keywords if kw.matched)
    kw_match_score = round((matched_kw_count / len(top_keywords)) * 100) if top_keywords else 0

    return round(raw_cosine, 4), text_similarity_score, top_keywords, kw_match_score, matched_kw_count
