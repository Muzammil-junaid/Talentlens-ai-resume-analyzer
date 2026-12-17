import type { CategoryCoverage, SkillCategory, SkillMatchItem } from '../types/analysis.ts';

interface SkillDefinition {
  canonical: string;
  category: SkillCategory;
  aliases: string[];
}

export const SKILL_TAXONOMY: SkillDefinition[] = [
  // Languages
  { canonical: 'Python', category: 'Languages', aliases: ['python', 'python3'] },
  { canonical: 'JavaScript', category: 'Languages', aliases: ['javascript', 'js', 'es6', 'ecmascript'] },
  { canonical: 'TypeScript', category: 'Languages', aliases: ['typescript', 'ts'] },
  { canonical: 'Java', category: 'Languages', aliases: ['java'] },
  { canonical: 'C++', category: 'Languages', aliases: ['c++', 'cpp'] },
  { canonical: 'C#', category: 'Languages', aliases: ['c#', 'csharp'] },
  { canonical: 'Go', category: 'Languages', aliases: ['golang', 'go language'] },
  { canonical: 'Rust', category: 'Languages', aliases: ['rust'] },
  { canonical: 'SQL', category: 'Languages', aliases: ['sql', 't-sql', 'pl/sql'] },
  { canonical: 'Bash', category: 'Languages', aliases: ['bash', 'shell scripting', 'zsh'] },
  { canonical: 'R', category: 'Languages', aliases: ['r programming', 'rstudio'] },

  // Frontend
  { canonical: 'React', category: 'Frontend', aliases: ['react', 'react.js', 'reactjs'] },
  { canonical: 'Next.js', category: 'Frontend', aliases: ['next.js', 'nextjs'] },
  { canonical: 'Vue.js', category: 'Frontend', aliases: ['vue', 'vue.js', 'vuejs'] },
  { canonical: 'Angular', category: 'Frontend', aliases: ['angular', 'angularjs'] },
  { canonical: 'Tailwind CSS', category: 'Frontend', aliases: ['tailwind', 'tailwindcss', 'tailwind css'] },
  { canonical: 'HTML5', category: 'Frontend', aliases: ['html', 'html5'] },
  { canonical: 'CSS3', category: 'Frontend', aliases: ['css', 'css3', 'scss', 'sass'] },
  { canonical: 'Vite', category: 'Frontend', aliases: ['vite', 'vitejs'] },
  { canonical: 'Redux', category: 'Frontend', aliases: ['redux', 'redux toolkit'] },
  { canonical: 'Recharts', category: 'Frontend', aliases: ['recharts'] },
  { canonical: 'D3.js', category: 'Frontend', aliases: ['d3', 'd3.js'] },
  { canonical: 'Accessibility (WCAG)', category: 'Frontend', aliases: ['wcag', 'a11y', 'accessibility', 'aria'] },

  // Backend & APIs
  { canonical: 'FastAPI', category: 'Backend & APIs', aliases: ['fastapi'] },
  { canonical: 'Django', category: 'Backend & APIs', aliases: ['django', 'django rest framework'] },
  { canonical: 'Flask', category: 'Backend & APIs', aliases: ['flask'] },
  { canonical: 'Node.js', category: 'Backend & APIs', aliases: ['node.js', 'nodejs', 'node js'] },
  { canonical: 'Express.js', category: 'Backend & APIs', aliases: ['express', 'express.js', 'expressjs'] },
  { canonical: 'REST APIs', category: 'Backend & APIs', aliases: ['rest', 'rest api', 'rest apis', 'restful'] },
  { canonical: 'GraphQL', category: 'Backend & APIs', aliases: ['graphql', 'apollo'] },
  { canonical: 'gRPC', category: 'Backend & APIs', aliases: ['grpc'] },
  { canonical: 'Spring Boot', category: 'Backend & APIs', aliases: ['spring boot', 'spring'] },
  { canonical: '.NET', category: 'Backend & APIs', aliases: ['.net', 'asp.net', 'dotnet'] },
  { canonical: 'Uvicorn', category: 'Backend & APIs', aliases: ['uvicorn', 'gunicorn'] },
  { canonical: 'WebSockets', category: 'Backend & APIs', aliases: ['websocket', 'websockets', 'socket.io'] },
  { canonical: 'OAuth 2.0 / JWT', category: 'Backend & APIs', aliases: ['oauth', 'oauth2', 'oauth 2.0', 'jwt'] },

  // AI & Machine Learning
  { canonical: 'Machine Learning', category: 'AI & Machine Learning', aliases: ['machine learning', 'ml'] },
  { canonical: 'NLP', category: 'AI & Machine Learning', aliases: ['nlp', 'natural language processing'] },
  { canonical: 'Scikit-learn', category: 'AI & Machine Learning', aliases: ['scikit-learn', 'sklearn', 'scikit learn'] },
  { canonical: 'TF-IDF', category: 'AI & Machine Learning', aliases: ['tf-idf', 'tfidf', 'tf idf'] },
  { canonical: 'Cosine Similarity', category: 'AI & Machine Learning', aliases: ['cosine similarity'] },
  { canonical: 'PyTorch', category: 'AI & Machine Learning', aliases: ['pytorch', 'torch'] },
  { canonical: 'TensorFlow', category: 'AI & Machine Learning', aliases: ['tensorflow', 'keras'] },
  { canonical: 'Pandas', category: 'AI & Machine Learning', aliases: ['pandas'] },
  { canonical: 'NumPy', category: 'AI & Machine Learning', aliases: ['numpy'] },
  { canonical: 'spaCy', category: 'AI & Machine Learning', aliases: ['spacy'] },
  { canonical: 'NLTK', category: 'AI & Machine Learning', aliases: ['nltk'] },
  { canonical: 'Hugging Face', category: 'AI & Machine Learning', aliases: ['hugging face', 'huggingface', 'transformers'] },
  { canonical: 'LLMs', category: 'AI & Machine Learning', aliases: ['llm', 'llms', 'large language models', 'rag'] },
  { canonical: 'Vector Search', category: 'AI & Machine Learning', aliases: ['vector search', 'embeddings', 'faiss', 'pgvector'] },

  // Data & Databases
  { canonical: 'PostgreSQL', category: 'Data & Databases', aliases: ['postgresql', 'postgres'] },
  { canonical: 'MySQL', category: 'Data & Databases', aliases: ['mysql'] },
  { canonical: 'MongoDB', category: 'Data & Databases', aliases: ['mongodb', 'mongo'] },
  { canonical: 'Redis', category: 'Data & Databases', aliases: ['redis'] },
  { canonical: 'SQLite', category: 'Data & Databases', aliases: ['sqlite'] },
  { canonical: 'Elasticsearch', category: 'Data & Databases', aliases: ['elasticsearch', 'opensearch'] },
  { canonical: 'Apache Kafka', category: 'Data & Databases', aliases: ['kafka', 'apache kafka'] },
  { canonical: 'Apache Spark', category: 'Data & Databases', aliases: ['spark', 'pyspark', 'apache spark'] },
  { canonical: 'Data Pipelines (ETL)', category: 'Data & Databases', aliases: ['etl', 'elt', 'data pipeline', 'data pipelines', 'airflow'] },

  // Cloud & DevOps
  { canonical: 'Docker', category: 'Cloud & DevOps', aliases: ['docker', 'dockerfile', 'containerization'] },
  { canonical: 'Kubernetes', category: 'Cloud & DevOps', aliases: ['kubernetes', 'k8s'] },
  { canonical: 'AWS', category: 'Cloud & DevOps', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'ecs'] },
  { canonical: 'GCP', category: 'Cloud & DevOps', aliases: ['gcp', 'google cloud', 'cloud run'] },
  { canonical: 'Azure', category: 'Cloud & DevOps', aliases: ['azure', 'microsoft azure'] },
  { canonical: 'CI/CD', category: 'Cloud & DevOps', aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci'] },
  { canonical: 'Terraform', category: 'Cloud & DevOps', aliases: ['terraform', 'iac', 'infrastructure as code'] },
  { canonical: 'Linux', category: 'Cloud & DevOps', aliases: ['linux', 'ubuntu', 'debian'] },
  { canonical: 'Nginx', category: 'Cloud & DevOps', aliases: ['nginx'] },
  { canonical: 'Git', category: 'Cloud & DevOps', aliases: ['git', 'github', 'gitlab'] },

  // Testing & Quality
  { canonical: 'Pytest', category: 'Testing & Quality', aliases: ['pytest', 'unittest'] },
  { canonical: 'Jest', category: 'Testing & Quality', aliases: ['jest', 'vitest'] },
  { canonical: 'Playwright', category: 'Testing & Quality', aliases: ['playwright', 'cypress', 'selenium'] },
  { canonical: 'Unit Testing', category: 'Testing & Quality', aliases: ['unit testing', 'unit tests', 'tdd', 'test-driven development'] },
  { canonical: 'Integration Testing', category: 'Testing & Quality', aliases: ['integration testing', 'integration tests', 'e2e testing'] },

  // Architecture & Practices
  { canonical: 'Microservices', category: 'Architecture & Practices', aliases: ['microservices', 'distributed systems'] },
  { canonical: 'System Design', category: 'Architecture & Practices', aliases: ['system design', 'software architecture', 'scalable systems'] },
  { canonical: 'Agile / Scrum', category: 'Architecture & Practices', aliases: ['agile', 'scrum', 'kanban'] },
  { canonical: 'Code Review', category: 'Architecture & Practices', aliases: ['code review', 'code reviews', 'peer review'] },
  { canonical: 'Performance Optimization', category: 'Architecture & Practices', aliases: ['performance optimization', 'profiling', 'caching'] },
  { canonical: 'Security Best Practices', category: 'Architecture & Practices', aliases: ['owasp', 'application security', 'input validation'] },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSkillRegex(alias: string): RegExp {
  const escaped = escapeRegex(alias);
  // Use lookaround boundaries instead of \b so C++, C#, .NET, CI/CD match reliably
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'gi');
}

export function extractSkillsFromText(text: string): Map<string, { category: SkillCategory; count: number }> {
  const results = new Map<string, { category: SkillCategory; count: number }>();

  for (const def of SKILL_TAXONOMY) {
    let totalCount = 0;
    for (const alias of def.aliases) {
      const regex = buildSkillRegex(alias);
      const matches = text.match(regex);
      if (matches) {
        totalCount += matches.length;
      }
    }
    if (totalCount > 0) {
      results.set(def.canonical, { category: def.category, count: totalCount });
    }
  }

  return results;
}

function inferSkillImportance(skillName: string, jdText: string): 'required' | 'preferred' | 'general' {
  const def = SKILL_TAXONOMY.find((s) => s.canonical === skillName);
  const aliases = def ? def.aliases : [skillName.toLowerCase()];
  const lines = jdText.split('\n');

  let inPreferredSection = false;
  let inRequiredSection = false;

  for (const rawLine of lines) {
    const line = rawLine.toLowerCase();
    if (/(preferred|nice to have|bonus|optional|plus)\b/.test(line) && line.length < 60) {
      inPreferredSection = true;
      inRequiredSection = false;
    } else if (/(requirements|required|qualifications|must have|what you bring|core skills)\b/.test(line) && line.length < 60) {
      inRequiredSection = true;
      inPreferredSection = false;
    }

    for (const alias of aliases) {
      const regex = buildSkillRegex(alias);
      if (regex.test(line)) {
        if (/(nice to have|preferred|bonus|plus)\b/.test(line) || inPreferredSection) {
          return 'preferred';
        }
        if (/(required|must|proficient|strong experience)\b/.test(line) || inRequiredSection) {
          return 'required';
        }
      }
    }
  }

  return 'required';
}

export function compareSkills(
  resumeText: string,
  jdText: string
): {
  matched: SkillMatchItem[];
  missing: SkillMatchItem[];
  extra: SkillMatchItem[];
  categoryCoverage: CategoryCoverage[];
} {
  const resumeSkills = extractSkillsFromText(resumeText);
  const jdSkills = extractSkillsFromText(jdText);

  const matched: SkillMatchItem[] = [];
  const missing: SkillMatchItem[] = [];
  const extra: SkillMatchItem[] = [];

  for (const [name, jdMeta] of jdSkills.entries()) {
    const resMeta = resumeSkills.get(name);
    const importance = inferSkillImportance(name, jdText);
    if (resMeta) {
      matched.push({
        name,
        category: jdMeta.category,
        status: 'matched',
        importance,
        resumeMentions: resMeta.count,
        jdMentions: jdMeta.count,
      });
    } else {
      missing.push({
        name,
        category: jdMeta.category,
        status: 'missing',
        importance,
        resumeMentions: 0,
        jdMentions: jdMeta.count,
      });
    }
  }

  for (const [name, resMeta] of resumeSkills.entries()) {
    if (!jdSkills.has(name)) {
      extra.push({
        name,
        category: resMeta.category,
        status: 'extra',
        importance: 'general',
        resumeMentions: resMeta.count,
        jdMentions: 0,
      });
    }
  }

  matched.sort((a, b) => b.jdMentions - a.jdMentions || a.name.localeCompare(b.name));
  missing.sort((a, b) => {
    if (a.importance !== b.importance) {
      return a.importance === 'required' ? -1 : 1;
    }
    return b.jdMentions - a.jdMentions || a.name.localeCompare(b.name);
  });
  extra.sort((a, b) => b.resumeMentions - a.resumeMentions || a.name.localeCompare(b.name));

  const categoryTotals = new Map<SkillCategory, { matched: number; required: number }>();
  for (const item of matched) {
    const entry = categoryTotals.get(item.category) ?? { matched: 0, required: 0 };
    entry.matched += 1;
    entry.required += 1;
    categoryTotals.set(item.category, entry);
  }
  for (const item of missing) {
    const entry = categoryTotals.get(item.category) ?? { matched: 0, required: 0 };
    entry.required += 1;
    categoryTotals.set(item.category, entry);
  }

  const categoryCoverage: CategoryCoverage[] = Array.from(categoryTotals.entries())
    .map(([category, counts]) => ({
      category,
      matched: counts.matched,
      required: counts.required,
      coveragePct: counts.required > 0 ? Math.round((counts.matched / counts.required) * 100) : 0,
    }))
    .sort((a, b) => b.required - a.required);

  return { matched, missing, extra, categoryCoverage };
}
