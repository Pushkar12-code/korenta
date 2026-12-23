import logging
import secrets
from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.config import get_settings
from app.models import Domain, DomainTask, Enrollment, Submission, User
from app.sprint_tickets import apply_sprint_tickets
from app.utils import generate_unique_referral_code, generate_unique_username

logger = logging.getLogger(__name__)
settings = get_settings()

# Map legacy slugs so existing enrollments stay linked cleanly
LEGACY_SLUG_MAP = {
    "data-science-ml": "data-science-analytics",
}

SEED_DOMAINS = [
    {
        "slug": "web-development",
        "title": "Web Development (Frontend)",
        "category": "Development",
        "short_description": "Craft responsive, accessible, pixel-sharp web interfaces with HTML, CSS, JavaScript, and React.",
        "description": "Build modern frontend web experiences with responsive layouts, interactive state management, accessibility best practices, performance tuning, and live deployment.",
        "icon_name": "globe",
        "accent_color": "#2563EB",
        "skills": "HTML5,CSS3,Tailwind,JavaScript,React,Responsive UI",
        "durations": "30,90",
        "display_order": 1,
        "tasks": [
            {
                "level": 1,
                "title": "Semantic Developer Profile & Landing Page",
                "description": "Build a clean mobile-first personal landing page with semantic HTML5, Flexbox/Grid, responsive navbar, and accessible contrast.",
                "deliverables": "GitHub repository, desktop & mobile screenshots, and live deployment link.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "Interactive Pricing & Product Comparison UI",
                "description": "Create a sleek SaaS pricing page featuring monthly/annual billing toggle, highlighted recommended tier, FAQ accordion, and smooth CSS transitions.",
                "deliverables": "Source code with reusable sections, README overview, and live preview URL.",
                "estimated_hours": 5,
            },
            {
                "level": 3,
                "title": "React Task & Expense Tracker SPA",
                "description": "Develop a single-page application in React supporting full CRUD operations, category filtering, search, summary cards, and LocalStorage persistence.",
                "deliverables": "Modular React repository, component docs, and deployed interactive demo.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Live REST API Explorer Dashboard",
                "description": "Integrate a real public API (e.g., GitHub Users, Weather, or Movies) with loading skeletons, retryable error states, pagination/infinite scroll, and debounced search.",
                "deliverables": "GitHub repo with clean API service layer, Lighthouse performance screenshot, and live link.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Production Web App & Portfolio Showcase",
                "description": "Ship a polished multi-page web application (e.g., E-Commerce storefront or SaaS workspace) featuring theme switching, client-side routing, form validation, and crisp responsive UX.",
                "deliverables": "Complete GitHub repo, architecture notes, deployed Vercel/Netlify URL, and short demo recording.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Performance-Optimized Web Platform",
                "description": "Deliver a production-grade frontend platform with authentication-ready flows, state persistence, Lighthouse 90+ optimization, accessibility audit (WCAG AA), automated Playwright/Vitest tests, and CI deployment.",
                "deliverables": "GitHub monorepo, Lighthouse & a11y report screenshots, passing test logs, live deployed URL, and 3-minute architecture walkthrough.",
                "estimated_hours": 24,
            },
        ],
    },
    {
        "slug": "full-stack-development",
        "title": "Full Stack Development (MERN / FastAPI)",
        "category": "Development",
        "short_description": "Ship end-to-end web products combining React frontends, secure REST APIs, and databases.",
        "description": "Master full-stack product engineering from database modeling and JWT authentication to responsive UI integration, automated testing, and cloud deployment.",
        "icon_name": "layers",
        "accent_color": "#1D4ED8",
        "skills": "React,Node.js,FastAPI,MongoDB,PostgreSQL,JWT Auth",
        "durations": "30,90",
        "display_order": 2,
        "tasks": [
            {
                "level": 1,
                "title": "Relational / Document Schema & CRUD API",
                "description": "Design database models and implement a clean REST API (FastAPI or Express) supporting full CRUD with schema validation and proper HTTP status codes.",
                "deliverables": "Backend GitHub repo, OpenAPI/Postman docs, and sample responses.",
                "estimated_hours": 5,
            },
            {
                "level": 2,
                "title": "Secure Auth System (JWT + bcrypt)",
                "description": "Add user signup, login, salted password hashing, JWT token generation, middleware protection, and role-based access control.",
                "deliverables": "Auth API code, `.env.example`, and protected-endpoint test screenshots.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Connected React Client & State Flow",
                "description": "Build a responsive React frontend consuming your authenticated API using Axios interceptors, protected routes, inline validation, and toast feedback.",
                "deliverables": "Frontend + backend linked repo, walkthrough README, and local demo screenshots.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Search, Pagination & File Uploads",
                "description": "Extend your full-stack app with server-side filtering, pagination, image/document upload handling, and graceful error recovery.",
                "deliverables": "Updated repository with automated smoke tests covering core API endpoints.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Deployed Full-Stack SaaS Platform",
                "description": "Launch a complete production-ready web platform (e.g., Issue Tracker, Job Board, or Learning Portal) deployed live on Render/Railway + Vercel with clean env config.",
                "deliverables": "Full monorepo, system diagram, live frontend + API URLs, and 2-minute video demo.",
                "estimated_hours": 15,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Multi-Role Production SaaS Suite",
                "description": "Architect and ship a complete multi-role SaaS product (Admin + User + Guest views) featuring refreshable JWT auth, audit logs, real-time notifications or websockets, database migrations, automated API/UI tests, and cloud deployment.",
                "deliverables": "Production GitHub repo, ER & architecture diagrams, CI pipeline badge, live URLs, and 3-minute end-to-end demo video.",
                "estimated_hours": 26,
            },
        ],
    },
    {
        "slug": "python-programming",
        "title": "Python Programming",
        "category": "Development",
        "short_description": "Write clean, reliable Python scripts, automation utilities, CLI apps, and backend APIs.",
        "description": "Sharpen core Python engineering across OOP design, file & web automation, SQLite persistence, automated pytest testing, and FastAPI microservices.",
        "icon_name": "terminal",
        "accent_color": "#0F172A",
        "skills": "Python 3,OOP,Automation,FastAPI,SQLite,Pytest",
        "durations": "30,90",
        "display_order": 3,
        "tasks": [
            {
                "level": 1,
                "title": "CLI Smart Password & Utility Toolkit",
                "description": "Create a command-line Python utility with a strong password generator, strength scorer, and unit converter featuring clean input validation.",
                "deliverables": "Modular `.py` files, README usage examples, and sample terminal output.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "OOP Personal Finance / Study Tracker",
                "description": "Build an object-oriented CLI app tracking expenses or study sessions with JSON/CSV persistence, category summaries, and clean exception handling.",
                "deliverables": "OOP Python repository, sample dataset, and unit test coverage.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Automated File Organizer & Duplicate Scanner",
                "description": "Write an automation script that sorts folders by extension/date, detects duplicates via SHA-256 hashing, logs operations, and exports an HTML/CSV report.",
                "deliverables": "Automation script, test fixture folder, generated summary report, and pytest run.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Web Data Fetcher & Scheduled Report Tool",
                "description": "Consume a public REST API (or parse permitted HTML), store historical snapshots in SQLite, and auto-generate formatted Markdown/PDF digests.",
                "deliverables": "GitHub repo with requirements.txt, SQLite schema, and sample generated report.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: FastAPI Microservice with Test Suite",
                "description": "Build and document a production-grade FastAPI backend (e.g., Library, Notes, or URL Shortener) with Pydantic v2 schemas, SQLite/PostgreSQL support, and passing pytest suite.",
                "deliverables": "Complete backend repo, Swagger screenshots, test log, and live URL or demo video.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): End-to-End Automation & API Platform",
                "description": "Ship a Dockerized Python platform combining async background jobs/schedulers, structured logging, role-protected FastAPI endpoints, automated PDF/CSV reporting, and >80% pytest coverage.",
                "deliverables": "GitHub repo with Dockerfile & CI tests, OpenAPI docs, sample generated reports, and 3-minute walkthrough video.",
                "estimated_hours": 24,
            },
        ],
    },
    {
        "slug": "data-science-analytics",
        "title": "Data Science & Analytics",
        "category": "Data & AI",
        "short_description": "Clean messy datasets, uncover statistical trends, and deliver executive-ready dashboards.",
        "description": "Practice the full analytics lifecycle: data wrangling, SQL cohort queries, statistical testing, visual storytelling, and interactive KPI dashboards.",
        "icon_name": "bar-chart-3",
        "accent_color": "#F59E0B",
        "skills": "Python,Pandas,SQL,EDA,Power BI,Tableau",
        "durations": "30,90",
        "display_order": 4,
        "tasks": [
            {
                "level": 1,
                "title": "Data Cleaning & Quality Audit Notebook",
                "description": "Inspect a raw real-world CSV dataset, document missing values, fix data types, handle outliers/duplicates, and output a clean analysis-ready file.",
                "deliverables": "Jupyter Notebook with narrative markdown and before/after data quality summary.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "Exploratory Data Analysis & Visual Story",
                "description": "Produce 6+ crisp Seaborn/Matplotlib/Plotly visualizations uncovering distributions, correlations, and top 5 business insights.",
                "deliverables": "EDA notebook, exported PNG charts, and concise executive takeaway summary.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "SQL Business Questions & Cohort Study",
                "description": "Write 10 analytical SQL queries using JOINs, CTEs, CASE expressions, and window functions to evaluate customer retention, revenue growth, and segments.",
                "deliverables": "`.sql` query script, result tables/screenshots, and README explanation.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Statistical Hypothesis Testing Report",
                "description": "Formulate 3 testable hypotheses (e.g., A/B conversion lift or price sensitivity), run t-test / chi-square / ANOVA checks, and interpret p-values clearly.",
                "deliverables": "Python notebook with statistical tests, confidence intervals, and plain-English findings.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Interactive Executive KPI Dashboard",
                "description": "Build a shareable dashboard (Streamlit, Power BI, Tableau Public, or Plotly Dash) with filters, KPI cards, trends, and 5 strategic recommendations.",
                "deliverables": "GitHub repo, live dashboard URL/recording, and executive PDF/slide summary.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Full Business Analytics Case Study & Pipeline",
                "description": "Combine automated ETL ingestion, SQL data mart queries, cohort/retention forecasting, anomaly detection, and a live multi-page interactive BI app delivering quantified business ROI recommendations.",
                "deliverables": "End-to-end GitHub repo, ETL diagram, live BI link, stakeholder slide deck PDF, and 3-minute pitch recording.",
                "estimated_hours": 24,
            },
        ],
    },
    {
        "slug": "machine-learning-ai",
        "title": "Machine Learning & AI",
        "category": "Data & AI",
        "short_description": "Train, evaluate, and deploy supervised ML models, NLP pipelines, and applied AI web apps.",
        "description": "Build hands-on applied AI expertise spanning preprocessing pipelines, feature engineering, hyperparameter tuning, explainability, and live inference apps.",
        "icon_name": "cpu",
        "accent_color": "#D97706",
        "skills": "Scikit-Learn,PyTorch,NLP,Feature Eng.,XGBoost,Streamlit",
        "durations": "30,90",
        "display_order": 5,
        "tasks": [
            {
                "level": 1,
                "title": "Leakage-Free Preprocessing & Baseline Model",
                "description": "Split data properly, construct a scikit-learn `Pipeline` with imputers/encoders/scalers, and benchmark Logistic/Linear Regression baseline metrics.",
                "deliverables": "Reproducible notebook, train/test metrics table, and clean pipeline code.",
                "estimated_hours": 5,
            },
            {
                "level": 2,
                "title": "Feature Engineering & Multi-Model Benchmark",
                "description": "Engineer meaningful domain features and compare at least 4 models (e.g., Random Forest, Gradient Boosting, SVM, KNN) using stratified cross-validation.",
                "deliverables": "Comparison notebook, ROC/PR or residual charts, and model selection notes.",
                "estimated_hours": 7,
            },
            {
                "level": 3,
                "title": "Hyperparameter Tuning & Explainability",
                "description": "Optimize top model parameters with Grid/RandomizedSearchCV and interpret predictions via feature importance, permutation importance, or SHAP values.",
                "deliverables": "Tuned model artifact (`.joblib`), explainability plots, and structured Model Card README.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "NLP / Text Classification or Recommender Module",
                "description": "Build a practical NLP classifier (e.g., spam/sentiment/resume matcher with TF-IDF or embeddings) or content-based recommender engine with top-K evaluation.",
                "deliverables": "Python source code, evaluation examples, and inference helper script.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Deployed AI / ML Inference Web App",
                "description": "Wrap your best model inside an interactive Streamlit, Gradio, or FastAPI web application offering real-time predictions, input checks, and visual explanations.",
                "deliverables": "Complete GitHub repo, live hosted app URL (HF Spaces/Streamlit/Render), and demo video.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Production MLOps / RAG AI System",
                "description": "Build and deploy an end-to-end AI system featuring reproducible training pipelines, experiment tracking, model versioning, drift/latency monitoring, and either a live REST inference API or grounded RAG assistant.",
                "deliverables": "GitHub repo, model card & evaluation benchmarks, Docker/deployment config, live demo URL, and 3-minute walkthrough.",
                "estimated_hours": 26,
            },
        ],
    },
    {
        "slug": "cyber-security",
        "title": "Cyber Security",
        "category": "Security & Cloud",
        "short_description": "Practice defensive security auditing, cryptography hygiene, OWASP remediation, and reporting.",
        "description": "Build ethical security intuition through safe local labs covering password cryptography, header/port auditing, log analysis, and OWASP vulnerability fixes.",
        "icon_name": "shield-check",
        "accent_color": "#0EA5E9",
        "skills": "OWASP Top 10,Cryptography,Network Sec,Linux,Auditing,VAPT",
        "durations": "30,90",
        "display_order": 6,
        "tasks": [
            {
                "level": 1,
                "title": "Password Entropy & Breach-Hygiene Analyzer",
                "description": "Create a Python CLI evaluating password entropy, weak patterns, and dictionary hits while demonstrating salted bcrypt vs weak MD5 hashing.",
                "deliverables": "Python code, hashing benchmark report, and terminal run screenshots.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "File Integrity & Hash Verification Monitor",
                "description": "Build a defensive integrity checker that baselines SHA-256 hashes of a target directory and alerts on modified, deleted, or newly injected files.",
                "deliverables": "Integrity monitor script, JSON baseline file, and tamper-detection demo log.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Authorized HTTP Header & Local Port Auditor",
                "description": "Write an ethical auditing utility for localhost/authorized labs inspecting open TCP ports and verifying CSP, HSTS, X-Frame-Options, and CORS policies.",
                "deliverables": "Auditor script with ethical-use notice, sample JSON/PDF scan report, and hardening guide.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Auth Log Anomaly & Brute-Force Detector",
                "description": "Parse sample SSH/web server access logs to detect repeated failed logins, suspicious bursts, and generate an incident alert summary report.",
                "deliverables": "Log analyzer script, sample anonymized logs, and incident summary output.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: OWASP Top 10 Remediation Lab & Report",
                "description": "Audit a deliberately vulnerable local app (e.g., Juice Shop/DVWA or custom demo), document 4+ vulnerability classes (SQLi, XSS, Broken Auth, CSRF), and deliver patched code.",
                "deliverables": "Before/after patched repo, structured Vulnerability Assessment PDF report, and demo link.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Automated Security Hardening & SOC Pipeline",
                "description": "Design a defensive security monitoring toolkit combining container/dependency scanning, automated SAST checks in GitHub Actions, centralized SIEM-style alert dashboards, and an executive incident response playbook.",
                "deliverables": "GitHub repo, CI security workflow, sample alert report dashboard, Incident Response PDF, and 3-minute demo video.",
                "estimated_hours": 24,
            },
        ],
    },
    {
        "slug": "java-programming",
        "title": "Java Programming",
        "category": "Development",
        "short_description": "Build robust object-oriented Java applications, concurrent utilities, and Spring Boot APIs.",
        "description": "Master enterprise Java engineering including OOP design patterns, Collections, Streams API, concurrency, JDBC/JPA persistence, and REST services.",
        "icon_name": "coffee",
        "accent_color": "#334155",
        "skills": "Java 17+,OOP,Collections,Spring Boot,JDBC,JUnit",
        "durations": "30,90",
        "display_order": 7,
        "tasks": [
            {
                "level": 1,
                "title": "Console Student / Library Manager (OOP)",
                "description": "Design a clean Java CLI applying encapsulation, inheritance, custom exceptions, and ArrayList/HashMap Collections with menu-driven validation.",
                "deliverables": "Java source repo, class diagram in README, and console screenshots.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "File-Backed Banking Ledger System",
                "description": "Build a multi-account banking simulator supporting deposits, transfers, transaction logs, and persistent CSV/serialized state across restarts.",
                "deliverables": "Complete Java project, sample ledger export, and edge-case walkthrough.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Multithreaded Log Analyzer & Stream Pipeline",
                "description": "Use Java `ExecutorService`, thread-safe queues, and Streams API to process large text logs concurrently and compare execution timings.",
                "deliverables": "Source code, single vs multi-threaded benchmark table, and JUnit tests.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "JDBC / JPA Database Layer with JUnit 5",
                "description": "Persist domain entities into H2/SQLite/PostgreSQL using clean Repository/DAO architecture, prepared statements, and automated unit/integration tests.",
                "deliverables": "Maven/Gradle repo, SQL schema script, and passing JUnit 5 test output.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Spring Boot Production REST API",
                "description": "Deliver a complete Spring Boot CRUD service with DTO validation, global exception handling, pagination, and OpenAPI/Swagger documentation.",
                "deliverables": "GitHub repository, Swagger/Postman screenshots, and live URL or walkthrough video.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Secured Enterprise Spring Boot Platform",
                "description": "Extend your Spring Boot backend into a Dockerized multi-module system with Spring Security (JWT + RBAC), Flyway/Liquibase DB migrations, JUnit 5/Mockito integration tests, and caching/logging.",
                "deliverables": "GitHub repo with Docker Compose, Swagger docs, test coverage report, architecture diagram, and 3-minute demo.",
                "estimated_hours": 25,
            },
        ],
    },
    {
        "slug": "c-cpp-programming",
        "title": "C / C++ Programming",
        "category": "Development",
        "short_description": "Master memory management, STL data structures, algorithms, and high-performance CLI engines.",
        "description": "Develop deep systems and algorithmic fluency across pointers, safe memory handling, modern C++17/20 OOP, STL containers, and complexity benchmarking.",
        "icon_name": "code-2",
        "accent_color": "#1E3A8A",
        "skills": "C,Modern C++,Pointers,STL,DSA,CMake",
        "durations": "30,90",
        "display_order": 8,
        "tasks": [
            {
                "level": 1,
                "title": "Structured C Record & Inventory CLI",
                "description": "Build a menu-driven C program using structs, dynamic memory (`malloc`/`free`), binary file I/O, and warning-free compilation (`-Wall -Wextra`).",
                "deliverables": "`.c`/`.h` source files, Makefile, and sample terminal output.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "Custom Dynamic Array & Linked List Library",
                "description": "Implement reusable Vector and Doubly Linked List containers in C or C++ with iterators, memory-safety checks, and unit test drivers.",
                "deliverables": "Header/source library, Big-O notes, and clean Valgrind/ASan check log.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Algorithmic Toolkit (Trie / LRU / Dijkstra)",
                "description": "Implement at least two advanced structures/algorithms in modern C++ (e.g., LRU Cache, Trie autocomplete, or Graph shortest-path solver) with STL.",
                "deliverables": "C++ repo, test cases covering edge inputs, and complexity breakdown.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Sorting & Search Performance Benchmarker",
                "description": "Benchmark QuickSort, MergeSort, HeapSort, and Binary Search across varied input sizes/distributions and export timing data for analysis.",
                "deliverables": "Benchmark suite, CSV results, and runtime comparison chart in README.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: High-Performance C++17 CLI Engine",
                "description": "Build a complete CMake project (e.g., Huffman File Compressor, Expression Evaluator, or Terminal Chess/Snake engine) with clean architecture and automated tests.",
                "deliverables": "GitHub repo with `CMakeLists.txt`, architecture docs, screenshots, and demo recording.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Concurrent Systems Application & Benchmarks",
                "description": "Build a multithreaded C++17/20 systems project (e.g., mini HTTP server, thread-safe KV store, or parallel task scheduler) with sanitizer checks (ASan/TSan), CTest suite, and throughput benchmarks.",
                "deliverables": "CMake GitHub repo, CI build workflow, ASan/TSan clean logs, benchmark charts, and 3-minute walkthrough.",
                "estimated_hours": 26,
            },
        ],
    },
    {
        "slug": "android-app-development",
        "title": "Android / App Development",
        "category": "Development",
        "short_description": "Design and ship mobile apps with Kotlin, Flutter, or React Native and live APIs.",
        "description": "Build smooth mobile experiences covering responsive screens, navigation graphs, offline storage, REST/Firebase networking, and release APK builds.",
        "icon_name": "smartphone",
        "accent_color": "#0284C7",
        "skills": "Kotlin,Flutter,React Native,REST APIs,Firebase,Mobile UI",
        "durations": "30,90",
        "display_order": 9,
        "tasks": [
            {
                "level": 1,
                "title": "Multi-Screen Onboarding & Profile App",
                "description": "Build a polished 3-screen mobile flow (Onboarding, Home Dashboard, Profile) with clean navigation, dark/light styling, and responsive layouts.",
                "deliverables": "GitHub repository, emulator/device screenshots, and README setup guide.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "Interactive Quiz or Flashcard Study App",
                "description": "Create a state-driven mobile learning app with scoring, progress indicator, timer or hints, and smooth screen transitions.",
                "deliverables": "Source code with modular widgets/composables and short demo GIF.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Offline-First Notes / Habit Tracker",
                "description": "Persist user records locally using Room, SQLite, Hive, or AsyncStorage with full CRUD, search, categories, and empty-state illustrations.",
                "deliverables": "GitHub repo, APK/Expo preview link, and local persistence demo.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Live REST API Mobile Client",
                "description": "Fetch remote data (e.g., News, Recipes, or GitHub Repos) with async state handling, pull-to-refresh, caching, and graceful offline error UI.",
                "deliverables": "Repository with clean repository/service layer and error-handling screenshots.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Release-Ready Full-Featured Mobile App",
                "description": "Ship a complete app connected to Firebase or a custom REST backend featuring authentication, real-time updates, bookmarks/settings, and polished micro-interactions.",
                "deliverables": "Complete repo, downloadable APK/Drive link or Expo link, and 2-min walkthrough video.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Offline-Sync Production App with Push & CI",
                "description": "Deliver a store-ready mobile application featuring offline-first sync, push notifications, role/profile settings, analytics events, automated widget/unit tests, and signed release APK / EAS build pipeline.",
                "deliverables": "GitHub repo, signed APK/Expo build link, CI workflow log, UX screenshots, and 3-minute demo video.",
                "estimated_hours": 25,
            },
        ],
    },
    {
        "slug": "ui-ux-design",
        "title": "UI/UX Design",
        "category": "Design & Growth",
        "short_description": "Turn user research into wireframes, scalable Figma design systems, and clickable prototypes.",
        "description": "Practice end-to-end product design: heuristic audits, user journeys, WCAG accessibility, auto-layout component libraries, and portfolio case studies.",
        "icon_name": "palette",
        "accent_color": "#EA580C",
        "skills": "Figma,Wireframing,Design Systems,Prototyping,UX Research,WCAG",
        "durations": "30,90",
        "display_order": 10,
        "tasks": [
            {
                "level": 1,
                "title": "Heuristic UX Audit & Problem Brief",
                "description": "Evaluate a real student or fintech app, identify 5 concrete usability issues using Nielsen's heuristics, and propose prioritized redesign goals.",
                "deliverables": "Annotated PDF/Notion audit deck with before-screenshots and recommendations.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "User Personas, Flows & Low-Fi Wireframes",
                "description": "Create 2 user personas, map an end-to-end task flow diagram, and sketch clean low-fidelity wireframes covering mobile and desktop views.",
                "deliverables": "Figma/FigJam link showcasing flows, IA sitemap, and wireframe frames.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Scalable Figma Design System & Tokens",
                "description": "Design a reusable UI kit featuring typography hierarchy, WCAG-accessible color tokens, Auto Layout buttons, cards, forms, and interactive variants.",
                "deliverables": "Viewable Figma file, exported style sheet PNG/PDF, and usage guidelines.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Responsive High-Fidelity Screen Suite",
                "description": "Craft 8+ polished high-fidelity screens for a web SaaS or mobile product complete with realistic copy, empty states, and error states.",
                "deliverables": "Figma board link with organized pages and responsive desktop/mobile frames.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Clickable Prototype & Portfolio Case Study",
                "description": "Wire interactive micro-transitions into a shareable Figma prototype, run 2 quick usability tests, iterate, and publish a recruiter-ready case study.",
                "deliverables": "Interactive Figma prototype URL, Behance/Notion/PDF case study, and walkthrough video.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Multi-Platform Design System & Handoff",
                "description": "Ship a complete product design case study across web + mobile with tokenized dark/light modes, developer handoff specs, accessibility contrast matrix, 5-user usability testing synthesis, and measurable before/after metrics.",
                "deliverables": "GitHub documentation repo, public Figma link, full case-study PDF, testing synthesis deck, and 3-minute walkthrough.",
                "estimated_hours": 24,
            },
        ],
    },
    {
        "slug": "cloud-computing-devops",
        "title": "Cloud Computing & DevOps",
        "category": "Security & Cloud",
        "short_description": "Containerize services with Docker, automate CI/CD pipelines, and architect cloud setups.",
        "description": "Gain practical DevOps experience spanning Linux administration, Docker multi-stage builds, GitHub Actions CI/CD, IaC blueprints, and observability.",
        "icon_name": "cloud",
        "accent_color": "#0369A1",
        "skills": "Docker,GitHub Actions,Linux,AWS/GCP,Terraform,CI/CD",
        "durations": "30,90",
        "display_order": 11,
        "tasks": [
            {
                "level": 1,
                "title": "Linux Server Automation & Health Script",
                "description": "Write a bash/shell utility monitoring CPU, RAM, disk usage, and active services with timestamped logging, thresholds, and clean CLI flags.",
                "deliverables": "Shell script repo, sample log output, and README runbook.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "Optimized Multi-Stage Dockerfile",
                "description": "Containerize a Python/Node web API using multi-stage builds, non-root user hardening, `.dockerignore`, and compare image sizes before/after.",
                "deliverables": "Dockerfile, image size comparison table, and running container screenshot.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "Multi-Container Docker Compose Stack",
                "description": "Orchestrate a frontend, backend API, and PostgreSQL/Redis database via `docker-compose.yml` with healthchecks, volumes, and env config.",
                "deliverables": "GitHub repo with Compose setup, `.env.example`, and stack startup screenshots.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "Automated CI/CD Pipeline (GitHub Actions)",
                "description": "Author a GitHub Actions workflow running linting, automated tests, Docker build checks, and caching on every push and pull request.",
                "deliverables": "Working `.github/workflows/*.yml`, green Actions run screenshot/link, and docs.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Cloud Blueprint, IaC & Observability",
                "description": "Deploy your containerized app to a cloud host (Render/Fly/AWS/GCP) or local Kubernetes (`kind`/`minikube`) with Terraform/Helm templates and basic metrics/log dashboards.",
                "deliverables": "GitHub repo with IaC scripts, architecture diagram, live URL or monitoring screenshots.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): Automated Multi-Env DevOps Platform",
                "description": "Build a production-grade GitOps/CI-CD infrastructure setup with staging + production envs, Terraform remote state structure, Kubernetes/Helm deployment manifests, Prometheus/Grafana dashboards, alerts, and rollback runbook.",
                "deliverables": "GitHub repo, passing CI/CD pipeline runs, Grafana dashboard screenshots, architecture & SRE runbook, and 3-minute demo.",
                "estimated_hours": 26,
            },
        ],
    },
    {
        "slug": "digital-marketing-content",
        "title": "Digital Marketing & Content Strategy",
        "category": "Design & Growth",
        "short_description": "Plan SEO funnels, high-converting content calendars, social campaigns, and analytics reports.",
        "description": "Master modern growth marketing by crafting brand positioning, SEO keyword maps, conversion copy, multi-channel calendars, and campaign KPI trackers.",
        "icon_name": "megaphone",
        "accent_color": "#F59E0B",
        "skills": "SEO,Content Strategy,Analytics,Copywriting,Social Media,Funnels",
        "durations": "30,90",
        "display_order": 12,
        "tasks": [
            {
                "level": 1,
                "title": "Brand Audit & Ideal Customer Personas",
                "description": "Audit a real startup or mock D2C brand, evaluate positioning/messaging gaps, and build 2 detailed Ideal Customer Personas (ICPs).",
                "deliverables": "PDF/Notion brand audit deck and structured persona cards.",
                "estimated_hours": 4,
            },
            {
                "level": 2,
                "title": "SEO Keyword Research & Topic Cluster Map",
                "description": "Research 35+ high-intent keywords organized by search intent (informational, commercial, transactional) and map them into 3 content clusters.",
                "deliverables": "Google Sheet/CSV keyword matrix with difficulty/intent notes and blog brief.",
                "estimated_hours": 6,
            },
            {
                "level": 3,
                "title": "30-Day Multi-Channel Content Calendar",
                "description": "Design a 30-day calendar across LinkedIn, Instagram/X, and Blog featuring hooks, formats, posting cadence, CTAs, and repurposing loops.",
                "deliverables": "Structured calendar sheet/Notion link plus 3 sample graphics/Canva previews.",
                "estimated_hours": 8,
            },
            {
                "level": 4,
                "title": "High-Converting Copywriting & Email Sequence",
                "description": "Draft a complete landing page wireframe copy (headline, benefits, proof, CTA) alongside a 4-email onboarding/nurture automation sequence.",
                "deliverables": "Copy deck document with A/B headline variants and subject-line tests.",
                "estimated_hours": 10,
            },
            {
                "level": 5,
                "title": "Capstone: Full-Funnel Launch Campaign & KPI Report",
                "description": "Architect a realistic product launch campaign (organic + paid concepts, funnel metrics, budget split, CAC/ROAS targets) and build a reusable KPI tracking dashboard.",
                "deliverables": "Complete campaign deck PDF/Drive link, KPI tracker sheet, and pitch summary video.",
                "estimated_hours": 14,
            },
            {
                "level": 6,
                "title": "Major Project (3-Month Track): 90-Day Growth Playbook & Live Attribution Study",
                "description": "Execute and document a full 90-day growth strategy including SEO content execution, A/B landing page & email experiments, paid media simulation, UTM attribution framework, and an executive ROI report.",
                "deliverables": "GitHub portfolio repo/README, campaign assets & creative pack, live KPI sheet/dashboard, ROI deck PDF, and 3-minute pitch video.",
                "estimated_hours": 24,
            },
        ],
    },
]

# Upgrade every active domain's tasks to beginner-friendly corporate sprint tickets
apply_sprint_tickets(SEED_DOMAINS)


def _migrate_legacy_records(db: Session) -> None:
    """Smoothly migrate legacy slugs/IDs and ensure existing users have usernames and referral codes."""
    for old_slug, new_slug in LEGACY_SLUG_MAP.items():
        old_dom = db.query(Domain).filter(Domain.slug == old_slug).first()
        new_dom = db.query(Domain).filter(Domain.slug == new_slug).first()
        if old_dom and not new_dom:
            old_dom.slug = new_slug
            db.flush()

    if settings.SEED_DEMO_DATA:
        # Ensure existing demo students have valid 10-digit mobile numbers for passwordless login
        demo_mobiles = {
            "aarav.mehta@example.edu": ("9876543210", "Male", "BTech CSE", "Final Year / Sem 7", "Surathkal, Karnataka", "LinkedIn"),
            "priya.nair@example.edu": ("9876543211", "Female", "BTech AI & DS", "3rd Year / Sem 5", "Bengaluru, Karnataka", "College Friend"),
        }
        for d_email, (mob, gen, deg, yr, city, ref) in demo_mobiles.items():
            u = db.query(User).filter(User.email == d_email).first()
            if u and not u.mobile_number:
                u.mobile_number = mob
                u.gender = u.gender or gen
                u.degree_branch = u.degree_branch or deg
                u.year_semester = u.year_semester or yr
                u.city_state = u.city_state or city
                u.referral_source = u.referral_source or ref
        db.flush()

    # Ensure every existing user has a unique public portfolio username & referral code
    for u in db.query(User).all():
        if not u.username:
            u.username = generate_unique_username(db, u.name)
        if not u.referral_code:
            u.referral_code = generate_unique_referral_code(db, u.name)
    db.flush()

    enrollments = db.query(Enrollment).all()
    for e in enrollments:
        if e.enrollment_id and e.enrollment_id.startswith("TU-ENR-"):
            candidate = e.enrollment_id.replace("TU-ENR-", "KR-OL-", 1)
            exists = (
                db.query(Enrollment)
                .filter(Enrollment.enrollment_id == candidate, Enrollment.id != e.id)
                .first()
            )
            if not exists:
                e.enrollment_id = candidate
        if e.certificate_id and e.certificate_id.startswith("TU-"):
            candidate = e.certificate_id.replace("TU-", "KR-", 1)
            exists = (
                db.query(Enrollment)
                .filter(Enrollment.certificate_id == candidate, Enrollment.id != e.id)
                .first()
            )
            if not exists:
                e.certificate_id = candidate
        # Preserve already-submitted/approved legacy demo records as unlocked
        if e.status == "approved" and not e.linkedin_shared:
            e.linkedin_shared = True
            e.linkedin_status = "verified"
        elif e.status == "submitted" and not e.linkedin_shared:
            e.linkedin_shared = True
            e.linkedin_status = "submitted"
    db.flush()


def seed_database(db: Session) -> None:
    """Idempotently seed admin account, all 12 launch domains (5 tasks each), and optional demo records."""
    _migrate_legacy_records(db)

    admin_email = settings.ADMIN_EMAIL.strip().lower()
    admin_password = settings.ADMIN_PASSWORD
    if admin_email and admin_password:
        admin = db.query(User).filter(User.email == admin_email).first()
        if not admin:
            admin = User(
                name=settings.ADMIN_NAME,
                email=admin_email,
                password_hash=hash_password(admin_password),
                college_name=settings.ADMIN_COLLEGE,
                role="admin",
            )
            db.add(admin)
            db.flush()
        else:
            changed = False
            if admin.role != "admin":
                admin.role = "admin"
                changed = True
            if not verify_password(admin_password, admin.password_hash):
                admin.password_hash = hash_password(admin_password)
                changed = True
            if changed:
                db.flush()
    else:
        existing_admin = db.query(User).filter(User.role == "admin").first()
        if not existing_admin:
            logger.warning(
                "ADMIN_EMAIL and/or ADMIN_PASSWORD environment variables are not set; "
                "no default admin account was created."
            )

    domain_map: dict[str, Domain] = {}
    for item in SEED_DOMAINS:
        domain = db.query(Domain).filter(Domain.slug == item["slug"]).first()
        if not domain:
            domain = Domain(
                slug=item["slug"],
                title=item["title"],
                category=item["category"],
                short_description=item["short_description"],
                description=item["description"],
                icon_name=item["icon_name"],
                accent_color=item["accent_color"],
                skills=item["skills"],
                durations=item["durations"],
                display_order=item["display_order"],
            )
            db.add(domain)
            db.flush()
        else:
            domain.title = item["title"]
            domain.category = item["category"]
            domain.short_description = item["short_description"]
            domain.description = item["description"]
            domain.icon_name = item["icon_name"]
            domain.accent_color = item["accent_color"]
            domain.skills = item["skills"]
            domain.durations = item["durations"]
            domain.display_order = item["display_order"]

        domain_map[domain.slug] = domain

        existing_tasks = {
            t.level: t
            for t in db.query(DomainTask).filter(DomainTask.domain_id == domain.id).all()
        }
        for task_data in item["tasks"]:
            lvl = task_data["level"]
            if lvl not in existing_tasks:
                db.add(
                    DomainTask(
                        domain_id=domain.id,
                        level=lvl,
                        title=task_data["title"],
                        description=task_data["description"],
                        deliverables=task_data["deliverables"],
                        estimated_hours=task_data["estimated_hours"],
                    )
                )
            else:
                t = existing_tasks[lvl]
                t.title = task_data["title"]
                t.description = task_data["description"]
                t.deliverables = task_data["deliverables"]
                t.estimated_hours = task_data["estimated_hours"]

    db.commit()

    # Always ensure one clearly-marked public sample certificate (KR-2026-0001) exists
    # so the homepage "Inspect Live Sample" link and /verify sample chip never 404.
    existing_sample_cert = (
        db.query(Enrollment).filter(Enrollment.certificate_id == "KR-2026-0001").first()
    )
    if not existing_sample_cert and "web-development" in domain_map:
        sample_email = "sample.verify@korenta.online"
        sample_user = db.query(User).filter(User.email == sample_email).first()
        if not sample_user:
            sample_user = User(
                name="Aarav Mehta (Sample)",
                email=sample_email,
                mobile_number=None,  # Not eligible for passwordless student login
                gender="Male",
                password_hash=hash_password(secrets.token_urlsafe(24)),
                college_name="Sample University — Demonstration Credential",
                degree_branch="BTech CSE",
                year_semester="Final Year",
                city_state="India",
                referral_source="Sample",
                username=generate_unique_username(db, "sample-verify"),
                referral_code=generate_unique_referral_code(db, "Korenta Sample"),
                role="student",
            )
            db.add(sample_user)
            db.flush()

        today = date.today()
        sample_enr_id = "KR-OL-2026-0001"
        if db.query(Enrollment).filter(Enrollment.enrollment_id == sample_enr_id).first():
            sample_enr_id = "KR-OL-2026-SAMPLE"
        sample_enrollment = Enrollment(
            enrollment_id=sample_enr_id,
            user_id=sample_user.id,
            domain_id=domain_map["web-development"].id,
            duration_days=30,
            start_date=today - timedelta(days=32),
            end_date=today - timedelta(days=2),
            status="approved",
            certificate_id="KR-2026-0001",
            certificate_issued_at=datetime.now(timezone.utc) - timedelta(days=1),
            payment_status="FREE",
            admin_feedback="Sample demonstration certificate for public verification preview.",
            linkedin_shared=True,
            linkedin_status="verified",
            linkedin_post_url="https://www.linkedin.com/company/korenta-technologies/",
            linkedin_submitted_at=datetime.now(timezone.utc) - timedelta(days=30),
        )
        db.add(sample_enrollment)
        db.commit()

    if not settings.SEED_DEMO_DATA:
        return

    if db.query(Enrollment).count() > 1:
        return

    today = date.today()

    s2 = db.query(User).filter(User.email == "priya.nair@example.edu").first()
    if not s2:
        s2 = User(
            name="Priya Nair",
            email="priya.nair@example.edu",
            mobile_number="9876543211",
            gender="Female",
            password_hash=hash_password("student123"),
            college_name="PES University, Bengaluru",
            degree_branch="BTech AI & DS",
            year_semester="3rd Year / Sem 5",
            city_state="Bengaluru, Karnataka",
            referral_source="College Friend",
            role="student",
        )
        db.add(s2)
        db.flush()

    e2 = Enrollment(
        enrollment_id="KR-OL-2026-0002",
        user_id=s2.id,
        domain_id=domain_map["data-science-analytics"].id,
        duration_days=30,
        start_date=today - timedelta(days=28),
        end_date=today + timedelta(days=2),
        status="submitted",
        linkedin_shared=True,
        linkedin_status="submitted",
        linkedin_post_url="https://www.linkedin.com/feed/",
        linkedin_submitted_at=datetime.now(timezone.utc) - timedelta(days=13),
    )
    db.add(e2)
    db.flush()
    db.add(
        Submission(
            enrollment_id=e2.id,
            github_url="https://github.com/priyanair-ds/churn-analytics-suite",
            demo_url="https://priya-analytics-app.streamlit.app",
            notes="Completed all 5 analytics tasks: cleaning, EDA, 10 SQL queries, hypothesis testing, and executive dashboard.",
        )
    )

    db.commit()
