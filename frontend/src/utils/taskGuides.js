/**
 * Generates beginner-friendly structured corporate sprint ticket guidance for every
 * Korenta domain and milestone level (101–105 core, 201 for 3-Month Capstone).
 */

export const TICKET_PREFIX_MAP = {
  'web-development': 'WEB',
  'full-stack-development': 'FS',
  'python-programming': 'PY',
  'data-science-analytics': 'DS',
  'machine-learning-ai': 'AIML',
  'cyber-security': 'SEC',
  'java-programming': 'JAVA',
  'c-cpp-programming': 'CPP',
  'android-app-development': 'APP',
  'ui-ux-design': 'UX',
  'cloud-computing-devops': 'CLOUD',
  'digital-marketing-content': 'MKT',
};

export function getTicketId(domainSlug, level) {
  const prefix = TICKET_PREFIX_MAP[domainSlug] || 'KOR';
  if (level === 6) return `${prefix}-201`;
  return `${prefix}-${100 + Number(level || 1)}`;
}

const DOMAIN_TOOLS_MAP = {
  'web-development': [
    'VS Code',
    'HTML5 & CSS3',
    'Tailwind CSS',
    'JavaScript / React',
    'Git & GitHub',
    'Vercel / Netlify',
  ],
  'full-stack-development': [
    'VS Code',
    'React + Vite',
    'Node.js / FastAPI',
    'MongoDB / PostgreSQL',
    'Postman',
    'GitHub',
    'Vercel + Render',
  ],
  'python-programming': [
    'VS Code / PyCharm',
    'Python 3',
    'Git & GitHub',
    'SQLite / FastAPI',
    'Pytest',
    'Postman',
    'Render',
  ],
  'data-science-analytics': [
    'Jupyter / Google Colab',
    'Python (Pandas, NumPy)',
    'Matplotlib / Plotly',
    'SQL (SQLite / PostgreSQL)',
    'Power BI / Tableau Public',
    'GitHub',
  ],
  'machine-learning-ai': [
    'Google Colab / Jupyter',
    'Python & Scikit-Learn',
    'XGBoost / PyTorch',
    'Streamlit / Gradio',
    'Hugging Face Spaces',
    'GitHub',
  ],
  'cyber-security': [
    'VS Code',
    'Linux / WSL Terminal',
    'Python 3',
    'OWASP Juice Shop (Local)',
    'Burp Suite Community',
    'GitHub',
  ],
  'java-programming': [
    'IntelliJ IDEA Community',
    'Java 17+',
    'Spring Boot',
    'Maven / Gradle',
    'Postman',
    'JUnit 5',
    'GitHub',
  ],
  'c-cpp-programming': [
    'VS Code / CLion',
    'GCC / G++ / Clang',
    'CMake',
    'STL (C++17/20)',
    'Valgrind / ASan',
    'GitHub',
  ],
  'android-app-development': [
    'Android Studio / VS Code',
    'Kotlin / Flutter / React Native',
    'Firebase / REST APIs',
    'Figma (UI Preview)',
    'GitHub',
    'Expo Go / APK Build',
  ],
  'ui-ux-design': [
    'Figma (Free Plan)',
    'FigJam',
    'Coolors / Contrast Checker',
    'Notion / Google Docs',
    'Behance / GitHub',
  ],
  'cloud-computing-devops': [
    'VS Code',
    'Linux / WSL Terminal',
    'Docker Desktop',
    'GitHub & GitHub Actions',
    'Terraform (Free CLI)',
    'Render / Fly.io',
  ],
  'digital-marketing-content': [
    'Google Docs & Sheets',
    'Canva (Free)',
    'Google Keyword Planner',
    'Notion',
    'Looker Studio',
    'GitHub / Google Drive',
  ],
};

function parseBullets(block) {
  if (!block) return [];
  return block
    .split('\n')
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean);
}

function parseSprintTicketDescription(description) {
  if (!description || !description.includes('Role:') || !description.includes('Scenario:')) {
    return null;
  }

  const roleMatch = description.match(/Role:\s*(.+)/);
  const scenarioMatch = description.match(/Scenario:\s*([\s\S]*?)(?=\n\nWhat to Build|\nWhat to Build|$)/);
  const buildMatch = description.match(
    /What to Build \(Deliverables\):\s*\n([\s\S]*?)(?=\n\nSubmission Checklist|\nSubmission Checklist|$)/
  );
  const checklistMatch = description.match(/Submission Checklist:\s*\n([\s\S]*)$/);

  return {
    role: roleMatch ? roleMatch[1].trim() : '',
    scenario: scenarioMatch ? scenarioMatch[1].trim() : '',
    deliverables: buildMatch ? parseBullets(buildMatch[1]) : [],
    checklist: checklistMatch ? parseBullets(checklistMatch[1]) : [],
  };
}

function splitDeliverablesIntoBullets(deliverables) {
  if (!deliverables) return [];
  return deliverables
    .replace(/\.$/, '')
    .split(/;\s*|,\s*(?:and\s+)?|\s+and\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 3)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));
}

export function buildTaskGuide(task, domain, requiredTasksCount = 5) {
  const slug = domain?.slug || '';
  const isCapstoneMajor = task.level === 6;
  const isFinalCore = task.level === 5 && requiredTasksCount === 5;
  const ticketId = getTicketId(slug, task.level);

  const baseTools = DOMAIN_TOOLS_MAP[slug] || [
    'VS Code',
    'Git & GitHub',
    'Postman',
    'Vercel / Render',
  ];

  const skillExtras = Array.isArray(domain?.skills)
    ? domain.skills
        .map((s) => s.trim())
        .filter(
          (s) =>
            s &&
            !baseTools.some(
              (t) => t.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(t.toLowerCase())
            )
        )
        .slice(0, 3)
    : [];

  const recommendedTools = [...baseTools, ...skillExtras].slice(0, 8);
  const parsed = parseSprintTicketDescription(task.description);

  if (parsed) {
    return {
      ticketId,
      role: parsed.role,
      scenario: parsed.scenario,
      whatToBuild: parsed.scenario,
      keyRequirements:
        parsed.deliverables.length > 0
          ? parsed.deliverables
          : splitDeliverablesIntoBullets(task.deliverables).slice(0, 4),
      recommendedTools,
      submissionChecklist: parsed.checklist,
    };
  }

  // Fallback for any legacy description rows
  return {
    ticketId,
    role: '',
    scenario: '',
    whatToBuild: task.description,
    keyRequirements: splitDeliverablesIntoBullets(task.deliverables).slice(0, 4),
    recommendedTools,
    submissionChecklist: [
      'Public GitHub Repo URL + README.md (a short overview file explaining what you built and how to run it)',
      isCapstoneMajor || isFinalCore
        ? 'Live demo link (Vercel / Render / HF / Drive) plus screenshots'
        : 'Live demo URL or clear output screenshots showing the working result',
      "3-line Standup Note in your submission summary: What I built / What was tricky / What's next",
    ],
  };
}
