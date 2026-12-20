/**
 * Generates beginner-friendly structured task guidance for every CodeMint domain
 * and milestone level (1-5 for 1-Month, 1-6 for 3-Month Capstone/Major Project).
 */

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

function splitDeliverablesIntoBullets(deliverables) {
  if (!deliverables) return [];
  return deliverables
    .replace(/\.$/, '')
    .split(/,\s*(?:and\s+)?|\s+and\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 3)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));
}

function getLevelGuidanceBullets(level, isCapstoneMajor, isFinalCore) {
  if (isCapstoneMajor) {
    return [
      'Combine everything learned across Tasks 1–5 into one cohesive, end-to-end major project.',
      'Document architecture, setup steps, and key decisions clearly inside your repository README.md.',
      'Verify error handling, edge cases, and clean folder structure before pushing your final build.',
      'Host a working live demo (or attach a complete 2–3 min walkthrough video if desktop/CLI).',
    ];
  }
  if (isFinalCore) {
    return [
      'Build a complete, end-to-end working project with clear user flow and polished output.',
      'Include clear screenshots/GIFs and step-by-step run instructions in README.md.',
      'Validate inputs, handle empty/error states gracefully, and organize code into clean modules.',
    ];
  }
  const byLevel = {
    1: [
      'Keep your solution beginner-friendly, well-organized, and cleanly formatted.',
      'Focus on getting the core functionality working accurately before adding extras.',
      'Add a short README.md explaining what the project does and how to run it locally.',
    ],
    2: [
      'Break your logic into reusable functions, components, or modular sections.',
      'Test your implementation on normal and edge-case inputs to avoid runtime bugs.',
      'Save sample outputs or screenshots inside your repository for quick review.',
    ],
    3: [
      'Structure your project folder cleanly with meaningful file, variable, and commit names.',
      'Handle invalid input and unexpected states gracefully instead of crashing.',
      'Document the problem statement, approach, and tools used in your README.md.',
    ],
    4: [
      'Integrate real data, validation, testing, or automation to reflect real-world quality.',
      'Add clear setup notes (plus .env.example if your project uses configuration keys).',
      'Double-check that anyone cloning your repo can understand and test it in minutes.',
    ],
  };
  return byLevel[level] || byLevel[3];
}

export function buildTaskGuide(task, domain, requiredTasksCount = 5) {
  const slug = domain?.slug || '';
  const isCapstoneMajor = task.level === 6;
  const isFinalCore = task.level === 5 && requiredTasksCount === 5;

  const baseTools = DOMAIN_TOOLS_MAP[slug] || [
    'VS Code',
    'Git & GitHub',
    'Postman',
    'Vercel / Render',
  ];

  // Merge domain-specific skills cleanly without duplicates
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

  const deliverableBullets = splitDeliverablesIntoBullets(task.deliverables).slice(0, 2);
  const coreBullets = getLevelGuidanceBullets(task.level, isCapstoneMajor, isFinalCore);
  const keyRequirements = [...deliverableBullets, ...coreBullets].slice(0, 5);

  const submissionChecklist = [
    'Public GitHub repository URL with your actual code (not empty or private)',
    'Clear README.md describing what you built, setup steps, and key features',
    isCapstoneMajor || isFinalCore
      ? 'Live demo link (Vercel / Render / HF / Drive) plus screenshots or demo video'
      : 'Live demo URL or clear output screenshots showing the working result',
    'Optional LinkedIn post link sharing your progress (#CodeMint #BuildInPublic)',
  ];

  return {
    whatToBuild: task.description,
    keyRequirements,
    recommendedTools,
    submissionChecklist,
  };
}
