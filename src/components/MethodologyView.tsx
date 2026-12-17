import { Cpu, FileCheck2, Lock, Scale } from 'lucide-react';

export function MethodologyView() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Scoring Methodology & Privacy Architecture
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
          TalentLens computes deterministic, transparent compatibility scores using NLP pipelines and precision OCR without black-box scoring or persistent file storage.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-teal-700">
            <Cpu className="h-5 w-5" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              TF-IDF Vectorization & Cosine Similarity
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Both the extracted resume text and job description are normalized, stopword-filtered, and converted into L2-normalized TF-IDF vectors with sublinear term-frequency scaling and smoothed inverse document frequency. Cosine similarity measures the exact angular alignment between the two term vectors.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-700">
            <Scale className="h-5 w-5" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Weighted Composite Formula
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            The Overall Match percentage combines three verifiable signals: 45% weighted Skills Match (required skills weighted 2x over preferred skills), 30% Top Job Keyword Overlap, and 25% TF-IDF Cosine Similarity. Every metric displays its underlying formula and counts.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-sky-700">
            <FileCheck2 className="h-5 w-5" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Document & Image OCR Validation
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Uploaded PDF, DOCX, TXT, JPG, and PNG files are verified by extension, file size (5 MB ceiling), and binary magic-byte signatures before parsing. Image uploads undergo precision OCR extraction so scanned or designed resumes are analyzed accurately.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-700">
            <Lock className="h-5 w-5" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Zero-Storage Privacy Guarantee
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Resumes are processed strictly in volatile server memory during your request. TalentLens does not write candidate documents or images to disk, store personal data in a database, or log extracted resume contents.
          </p>
        </section>
      </div>
    </div>
  );
}
