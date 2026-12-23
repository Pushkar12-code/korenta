"""Beginner-friendly corporate sprint ticket definitions for all 12 Korenta domains.

Each domain gets 5 core tickets (XXX-101 to XXX-105) following the 5-stage sprint arc:
  1. Foundation / Client Brief
  2. Bug Fixing & Clean Code (with simple Git branch / PR guidance)
  3. Real Data / Integration (loading & error handling)
  4. Client Change Request (plus short Change Log inside README.md)
  5. Final Release & Optional Bonus Demo (strictly optional walkthrough for LoR/Top Performer)

Level 6 (3-Month Track Major Project) is formatted as XXX-201 so existing 3-month
track requirements remain completely intact.
"""

from __future__ import annotations

TICKET_PREFIX_MAP: dict[str, str] = {
    "web-development": "WEB",
    "full-stack-development": "FS",
    "python-programming": "PY",
    "data-science-analytics": "DS",
    "machine-learning-ai": "AIML",
    "cyber-security": "SEC",
    "java-programming": "JAVA",
    "c-cpp-programming": "CPP",
    "android-app-development": "APP",
    "ui-ux-design": "UX",
    "cloud-computing-devops": "CLOUD",
    "digital-marketing-content": "MKT",
}


def _format_ticket(
    *,
    role: str,
    scenario: str,
    deliverables: list[str],
    proof_item: str,
    include_bonus_demo: bool = False,
) -> tuple[str, str]:
    bullet_block = "\n".join(f"- {item}" for item in deliverables)
    checklist_items = [
        "Public GitHub Repo URL + README.md (a short overview file explaining what you built and how to run it)",
        proof_item,
        "3-line Standup Note in your submission summary: What I built / What was tricky / What's next",
    ]
    if include_bonus_demo:
        checklist_items.append(
            "OPTIONAL 2-minute screen-recorded walkthrough (Loom / Unlisted YouTube) — Bonus for LoR & Top Performer Badge — not mandatory for completion."
        )
    checklist_block = "\n".join(f"- {item}" for item in checklist_items)
    description = (
        f"Role: {role}\n\n"
        f"Scenario: {scenario}\n\n"
        f"What to Build (Deliverables):\n{bullet_block}\n\n"
        f"Submission Checklist:\n{checklist_block}"
    )
    deliverables_text = "; ".join(deliverables)
    return description, deliverables_text


_CORE_SPECS: dict[str, dict] = {
    "web-development": {
        "role": "Junior Frontend Developer",
        "proof_live": "Live Link (a working hosted URL using Vercel/Netlify/GitHub Pages) + desktop & mobile screenshots",
        "tickets": [
            (
                "Foundation: Responsive Client Landing Page",
                "A small local coaching institute wants a clean one-page website so students can see their courses and contact details on any phone or laptop.",
                [
                    "Build a single-page responsive layout with a navbar, hero section, courses/services grid, and footer using semantic HTML & CSS/Tailwind.",
                    "Add clean color contrast and readable font sizes so the page looks sharp on both mobile and desktop screens.",
                    "Add a basic README.md (a simple text guide explaining what you built and how to open/run it).",
                ],
                4,
            ),
            (
                "Bug Fixing & Clean Code: Form Validation & Mobile Polish",
                "QA (our testing team) spotted that the contact form submits even when fields are empty and a few cards look cramped on small phones.",
                [
                    "Add input validation so empty names, invalid emails, or short messages show friendly inline error messages (Error State: a clear message explaining what to fix).",
                    "Fix mobile alignment, spacing, and add a working mobile hamburger menu or responsive nav.",
                    "Practice a clean Git branch & PR (Pull Request: a saved change proposal on GitHub — if working solo, create a branch like fix/mobile-ui, commit cleanly, and merge it into main).",
                ],
                5,
            ),
            (
                "Real Data Integration: Live Public API Explorer",
                "The product team wants visitors to browse real-time data (like GitHub profiles, weather, or movie info) instead of hardcoded sample text.",
                [
                    "Connect a free public REST API (a web link that returns live JSON data) such as GitHub Users, Open-Meteo Weather, or PokéAPI.",
                    "Show a loading state (a spinner or 'Loading...' text while data arrives) and a clear error state with a Retry button if a search fails.",
                    "Display clean result cards with no blank or broken layout when zero results are found.",
                ],
                7,
            ),
            (
                "Client Change Request: Search, Filter & Saved Favorites",
                "After reviewing Ticket 3, the client asked for a quick way to search/filter results and remember favorite items even after refreshing the page.",
                [
                    "Add a working search bar or category filter that updates displayed results smoothly.",
                    "Save favorites or recent searches using localStorage (tiny browser memory that keeps data after refresh).",
                    "Add a short Change Log (a 3–4 line section in README.md listing what new updates you added in this ticket).",
                ],
                8,
            ),
            (
                "Final Release: Portfolio-Ready Web App",
                "It's release week! Prepare your frontend app so recruiters and real users can open it live, understand it instantly, and trust the quality.",
                [
                    "Polish spacing, hover feedback, responsive breakpoints, and remove unused console logs or placeholder text.",
                    "Deploy live (Deployment: publishing your project online using Vercel, Netlify, or GitHub Pages so anyone can open a real URL).",
                    "Finish README.md with desktop & mobile screenshots, live URL, tech stack, and setup steps.",
                ],
                10,
            ),
        ],
    },
    "full-stack-development": {
        "role": "Junior Full-Stack Developer",
        "proof_live": "Live Link (frontend + backend hosted via Vercel/Render/Railway) or Postman + UI screenshots",
        "tickets": [
            (
                "Foundation: Simple Task Manager API & Database",
                "A startup team needs a basic backend service to store and manage daily intern tasks instead of passing around spreadsheets.",
                [
                    "Design a simple database table/collection (e.g., id, title, status, created_at) using SQLite, PostgreSQL, or MongoDB.",
                    "Create REST CRUD endpoints (web URLs to Create, Read, Update, and Delete tasks) using FastAPI, Express, or Flask.",
                    "Write a basic README.md explaining the endpoints and how to start the server locally.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Validation & Error Responses",
                "Testers noticed the API accepts blank task titles and crashes with confusing error text when someone requests a task ID that does not exist.",
                [
                    "Add request validation (checking inputs before saving) and return clean 400/404 status codes with helpful JSON messages (Error State).",
                    "Organize code into clean folders (e.g., routes, models, helpers) and add a .env.example file (a template listing required config names without secret passwords).",
                    "Create a feature/fix Git branch and merge via a clean PR (Pull Request: a reviewable merge step on GitHub — fine to self-merge when solo).",
                ],
                6,
            ),
            (
                "Real Data Integration: Connect Frontend UI to Your API",
                "Now the team wants a clean web page where users can add, view, mark done, and delete tasks directly against your live backend database.",
                [
                    "Connect a React (or HTML/JS) frontend to your Ticket 1–2 backend endpoints with proper CORS setup (allowing frontend and backend URLs to talk).",
                    "Add loading states while API requests run and friendly error banners if the backend is unreachable.",
                    "Test the full create → refresh → update → delete flow end-to-end.",
                ],
                8,
            ),
            (
                "Client Change Request: Search, Status Filter & Login",
                "The team loves the tool and asked for status filters (All / Pending / Done) plus basic user accounts so everyone sees their own tasks.",
                [
                    "Add search + status filter controls backed by query parameters or clean state logic.",
                    "Add basic authentication (Signup/Login with hashed passwords and JWT token — never store plain-text passwords).",
                    "Record these updates inside a short Change Log (a bullet summary of what changed in this version) in README.md.",
                ],
                9,
            ),
            (
                "Final Release: Live Full-Stack Deployment",
                "Ship your full-stack app to the web and hand over clear documentation so any teammate can run or test it in minutes.",
                [
                    "Deploy frontend (Vercel/Netlify) and backend (Render/Railway) online, or include verified local run instructions + full screenshots.",
                    "Verify forms, auth, refresh persistence, and mobile responsiveness on the final build.",
                    "Polish README.md with architecture sketch, API list, screenshots, and live links.",
                ],
                12,
            ),
        ],
    },
    "python-programming": {
        "role": "Junior Python Developer",
        "proof_live": "Clear terminal output screenshots (or hosted demo link if using FastAPI/Streamlit)",
        "tickets": [
            (
                "Foundation: CLI Personal Expense / Utility Tool",
                "A college club treasurer wants a lightweight command-line tool in Python to log daily expenses and quickly see total spending.",
                [
                    "Build a clean menu-driven CLI app (Command-Line Interface: runs inside your terminal) to add, view, and summarize items.",
                    "Use clean functions so each action is easy to read and reuse.",
                    "Add a basic README.md explaining what the script does and the exact command to run it.",
                ],
                4,
            ),
            (
                "Bug Fixing & Clean Code: Edge Cases & Input Checks",
                "Users accidentally typed text instead of numbers and negative prices, which crashed the script and wiped out their menu flow.",
                [
                    "Handle invalid inputs safely using try/except blocks (Error State: catch mistakes and ask again instead of crashing).",
                    "Prevent empty titles, negative numbers, and bad menu choices with friendly prompts.",
                    "Commit your fixes on a Git branch and merge via a clean PR (Pull Request: a saved change summary on GitHub).",
                ],
                5,
            ),
            (
                "Real Data Integration: Save & Load Real CSV / JSON Files",
                "The treasurer asked for records to stay saved after closing the terminal so they don't have to re-type entries every week.",
                [
                    "Save and load records automatically from a local JSON or CSV file (or SQLite database) with safe missing-file handling.",
                    "Display a clear message when the file is empty, missing, or corrupted (no happy-path-only crashes).",
                    "Include a sample data file in your repo so reviewers can test immediately.",
                ],
                7,
            ),
            (
                "Client Change Request: Search, Filter & Summary Export",
                "The club asked to filter expenses by category/date and export a neat monthly summary report they can share on WhatsApp or email.",
                [
                    "Add search or category filtering plus highest/lowest/average summary stats.",
                    "Add a 1-click export command that creates a clean CSV or TXT report file.",
                    "Add a short Change Log (a quick list of what changed since Ticket 3) inside README.md.",
                ],
                8,
            ),
            (
                "Final Release: Packaged Python Project & Tests",
                "Prepare your tool for handover by wrapping it cleanly with tests and screenshots so another developer can trust and run it right away.",
                [
                    "Add at least 4 simple unit tests using pytest or unittest (automated checks proving core functions work) and a requirements.txt file if using packages.",
                    "Polish folder structure, remove unused test prints, and ensure clean error handling throughout.",
                    "Update README.md with terminal output screenshots, test pass screenshot, and run commands.",
                ],
                10,
            ),
        ],
    },
    "data-science-analytics": {
        "role": "Junior Data Analyst",
        "proof_live": "Jupyter/Colab notebook link + clear chart/dashboard screenshots",
        "tickets": [
            (
                "Foundation: Dataset Audit & Cleaning Brief",
                "An e-commerce manager handed over a messy sales spreadsheet and asked you to clean it up before anyone trusts the numbers.",
                [
                    "Load a real public CSV dataset (from Kaggle or data.gov) using Pandas in Python or Jupyter/Colab.",
                    "Check and fix missing values, duplicate rows, inconsistent casing, and wrong date/number types.",
                    "Write a basic README.md explaining the dataset source, problems found, and how you cleaned them.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Reusable Analysis & Data Checks",
                "A teammate got different totals when running the notebook cells out of order and spotted hidden outlier values skewing averages.",
                [
                    "Add sanity checks (e.g., assert no negative quantities/prices, check row counts before and after cleaning) and comment why each step runs.",
                    "Ensure the entire notebook runs smoothly from top to bottom without errors (no broken paths or hardcoded secret folders).",
                    "Use a Git branch and merge via a clean PR (Pull Request: a saved change proposal on GitHub) with clear commit messages.",
                ],
                6,
            ),
            (
                "Real Data Integration: Exploratory Charts & SQL Queries",
                "Leadership wants clear visual answers to 5 business questions (e.g., top products, monthly trends, regional performance).",
                [
                    "Answer at least 5 clear questions using Python charts (Matplotlib/Seaborn/Plotly) or SQL queries (SQLite/PostgreSQL).",
                    "Label every chart title, axis, and legend clearly, and handle missing categories gracefully (no blank charts).",
                    "Write a 2-sentence plain-English takeaway beneath each chart.",
                ],
                8,
            ),
            (
                "Client Change Request: Segment Breakdown & Interactive Filter",
                "After seeing the charts, the manager asked to compare top customer segments/categories and export a clean summary table for the weekly meeting.",
                [
                    "Add a new segment/cohort comparison (e.g., new vs repeat orders, top 5 vs rest) or an interactive slicer/filter.",
                    "Export a clean summary CSV/Excel sheet containing the key KPIs (Key Performance Indicators: main numbers that track success).",
                    "Document your new findings in a short Change Log (what changed from Ticket 3) inside README.md.",
                ],
                8,
            ),
            (
                "Final Release: Executive Summary & Dashboard",
                "Package your analysis like a real analyst handover so a non-technical founder can grasp the top insights in 2 minutes.",
                [
                    "Build a clean summary dashboard (Power BI / Tableau Public / Streamlit / exported HTML report) highlighting top 3–5 KPIs and charts.",
                    "Include a concise 'Recommendations' section (3 actionable bullet points backed by your data).",
                    "Polish README.md with dashboard screenshots, notebook link, and clear run steps.",
                ],
                10,
            ),
        ],
    },
    "machine-learning-ai": {
        "role": "Junior ML Engineer",
        "proof_live": "Colab/GitHub notebook + metric screenshots (or live Streamlit/Hugging Face demo link)",
        "tickets": [
            (
                "Foundation: Baseline Model From Real Dataset",
                "A product team wants to know if customer churn, spam messages, or house prices can be predicted using historical data.",
                [
                    "Pick a real public dataset, split it properly into train and test sets (keeping test data unseen so scores stay honest).",
                    "Train a simple baseline model (e.g., Logistic Regression, Decision Tree, or Linear Regression) with scikit-learn.",
                    "Add a basic README.md explaining the problem, dataset, and baseline score.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Fix Data Leakage & Overfitting",
                "Senior reviewers noticed the first model may be memorizing training data or skipping proper scaling/missing-value handling.",
                [
                    "Wrap preprocessing (filling blanks, encoding text, scaling numbers) inside a clean Pipeline (a repeatable step-by-step flow preventing test leakage).",
                    "Compare at least 2 models (e.g., baseline vs Random Forest / XGBoost) and log clear metrics (Accuracy/F1 or RMSE/R²).",
                    "Push your clean notebook/script on a Git branch and merge via a clean PR (Pull Request: a saved change proposal on GitHub).",
                ],
                6,
            ),
            (
                "Real Data Integration: Test on Fresh Inputs & Error Analysis",
                "The team wants to see how the model behaves on messy, realistic user inputs — not just clean test rows.",
                [
                    "Write a prediction script/function that accepts new inputs, validates missing/out-of-range values, and handles errors cleanly (Error State).",
                    "Show a confusion matrix or error plot highlighting where the model still makes mistakes and explain 2 real failure cases.",
                    "Save the trained model file or reproducible seed so anyone gets consistent results.",
                ],
                8,
            ),
            (
                "Client Change Request: Simple Web App & Threshold Tuning",
                "Non-technical teammates cannot run Python notebooks, so they asked for a simple screen where they can enter values and see predictions.",
                [
                    "Wrap your model inside a simple UI using Streamlit, Gradio, or a tiny FastAPI endpoint.",
                    "Add 1 practical improvement requested by the team (e.g., confidence probability display, feature importance chart, or tuned threshold).",
                    "Document the upgrade in a short Change Log (what changed since Ticket 3) inside README.md.",
                ],
                9,
            ),
            (
                "Final Release: Shareable Demo & Model Card",
                "Release your ML project cleanly with honest metrics, limitations, and a live demo or clear screenshots.",
                [
                    "Deploy live (Streamlit Community Cloud / Hugging Face Spaces) or attach clear UI + metric screenshots.",
                    "Add a short 'Model Card' section inside README.md covering what it does, accuracy metrics, and known limitations.",
                    "Double-check requirements.txt so someone else can reproduce your training run smoothly.",
                ],
                12,
            ),
        ],
    },
    "cyber-security": {
        "role": "Junior Security Analyst",
        "proof_live": "Sanitized audit report + tool/terminal output screenshots (ONLY on legal local labs/own apps)",
        "tickets": [
            (
                "Foundation: Password Strength & Safety Checker",
                "Our HR team wants a quick educational helper that teaches interns why weak passwords get cracked and how to make strong ones.",
                [
                    "Build a safe Python CLI script checking password length, uppercase/lowercase, digits, symbols, and common-word lists.",
                    "Give clear, friendly improvement tips instead of storing or sending any real passwords anywhere.",
                    "Add a basic README.md explaining safe usage and how to run the script.",
                ],
                4,
            ),
            (
                "Bug Fixing & Clean Code: Safe Input Handling & Unit Checks",
                "QA found the checker crashed on blank inputs or unexpected symbols and lacked a clear risk rating scale.",
                [
                    "Handle empty inputs, whitespace-only strings, and unusual Unicode characters cleanly (Error State: explain the problem clearly without crashing).",
                    "Add a transparent risk label (Weak / Medium / Strong) with documented scoring rules and simple automated test cases.",
                    "Commit fixes via a clean Git branch and PR (Pull Request: a saved change summary on GitHub).",
                ],
                5,
            ),
            (
                "Real Data Integration: Local Log Analyzer / Security Headers Check",
                "The ops team needs a safe defensive tool to inspect sample server logs or HTTP security headers on their own test app.",
                [
                    "Parse a sample auth/web log CSV/TXT file to flag suspicious patterns (e.g., repeated failed logins) OR inspect security headers on a local/owned URL.",
                    "Show clean error messages when a file is missing, unreadable, or a connection times out (no silent failures).",
                    "IMPORTANT: Only test on local labs (like OWASP Juice Shop) or sites you explicitly own — never scan third-party targets.",
                ],
                8,
            ),
            (
                "Client Change Request: Risk Summary & Remediation Export",
                "The team asked for a plain-English report they can hand straight to developers showing what to fix first.",
                [
                    "Categorize findings by Severity (Low / Medium / High) and attach a 1-line fix recommendation for each issue.",
                    "Export the summary to a clean Markdown or CSV report file.",
                    "Add a short Change Log (what new capability was added since Ticket 3) in README.md.",
                ],
                8,
            ),
            (
                "Final Release: Defensive Security Playbook & Checklist",
                "Bundle your defensive tools and write a clean mini-audit report showcasing how you think like a real security analyst.",
                [
                    "Include a clean OWASP Top 10 defensive checklist (common web risks + simple prevention tips) based on a legal local lab.",
                    "Attach sanitized output screenshots (no real passwords, tokens, or private IPs).",
                    "Finish README.md with architecture, ethics disclaimer, and step-by-step test instructions.",
                ],
                10,
            ),
        ],
    },
    "java-programming": {
        "role": "Junior Java Developer",
        "proof_live": "Clear console/Postman output screenshots + clean repository structure",
        "tickets": [
            (
                "Foundation: Core OOP Student / Library Manager",
                "A campus library wants a simple Java app to track books, issue status, and borrowers without losing records on paper.",
                [
                    "Build a console-based Java app using clean OOP classes (Object-Oriented Programming: grouping data & actions into classes like Book, Member, Library).",
                    "Support adding, listing, borrowing, and returning books cleanly from a menu.",
                    "Add a basic README.md explaining the classes and exact run commands.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Validation & Exception Handling",
                "Testers crashed the program by typing letters when a numeric ID was expected and managed to borrow an already-issued book.",
                [
                    "Add clean input validation and try/catch exception handling (Error State: catch mistakes gracefully and show a helpful message).",
                    "Prevent duplicate IDs, blank titles, and double-borrowing bugs.",
                    "Practice clean Git commits on a branch and merge via a PR (Pull Request: a reviewable merge step on GitHub).",
                ],
                6,
            ),
            (
                "Real Data Integration: File Storage or Spring Boot REST API",
                "The library wants data to survive restarts and be readable by other apps in the future.",
                [
                    "Persist records to a CSV/JSON/SQLite file OR expose CRUD endpoints using Spring Boot (a popular Java framework for building web APIs).",
                    "Handle missing files or invalid IDs cleanly with clear error messages/status codes (400/404).",
                    "Include a sample data file or Postman collection screenshot showing working requests.",
                ],
                8,
            ),
            (
                "Client Change Request: Search, Filter & Overdue Report",
                "Librarians asked for a quick search by title/author plus a clean summary of currently borrowed or overdue items.",
                [
                    "Add case-insensitive search and filter by status (Available / Issued).",
                    "Generate a clean console or exported text/CSV summary report of issued books.",
                    "Record these updates inside a short Change Log (summary of changes since Ticket 3) in README.md.",
                ],
                8,
            ),
            (
                "Final Release: Clean Build & JUnit Tests",
                "Finalize your Java project so any engineer can clone, test, and run it reliably with one build command.",
                [
                    "Add at least 4 JUnit tests (automated checks verifying borrow/return/search rules work) and clean Maven/Gradle configuration.",
                    "Polish naming, folder layout, and remove unused imports or dead debug code.",
                    "Update README.md with console/Postman screenshots, test results screenshot, and build instructions.",
                ],
                10,
            ),
        ],
    },
    "c-cpp-programming": {
        "role": "Junior C / C++ Developer",
        "proof_live": "Clear terminal compile/run output screenshots (plus sample input/output files)",
        "tickets": [
            (
                "Foundation: CLI Inventory / Expense Engine",
                "A small warehouse needs a fast, lightweight terminal program in C or C++ to track items, stock counts, and unit prices.",
                [
                    "Build a clean menu-driven CLI tool supporting add, list, update stock, and total inventory value.",
                    "Use structs/classes cleanly and avoid global variables where possible.",
                    "Add a basic README.md explaining the compile command (e.g., gcc/g++) and how to run it.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Bounds Checks & Warning-Free Compile",
                "Code review caught potential crashes on invalid menu inputs, negative stock quantities, and compiler warnings.",
                [
                    "Compile with warnings enabled (`-Wall -Wextra`) and fix all warnings until it builds cleanly.",
                    "Validate negative prices/stock, duplicate IDs, and non-numeric input safely (Error State: clear retry message, zero crashes).",
                    "Commit your fixes on a Git branch and merge via a clean PR (Pull Request: a saved change proposal on GitHub).",
                ],
                6,
            ),
            (
                "Real Data Integration: File Persistence (Read & Write)",
                "Warehouse staff need inventory records to reload automatically every time they start the program.",
                [
                    "Save and load records from a structured text or CSV file with careful missing-file and bad-line handling.",
                    "Verify memory safety (no leaks or out-of-bounds array reads) using clean STL containers (`std::vector`) or matched `malloc`/`free`.",
                    "Include a sample input file so reviewers can test immediately.",
                ],
                8,
            ),
            (
                "Client Change Request: Search, Sort & Low-Stock Alert",
                "The manager asked for quick item search, sorting by price or stock count, and an instant alert for items running low.",
                [
                    "Add search by item name/ID and sort by price or quantity.",
                    "Add a low-stock alert report (e.g., items with qty < 5) exported to a neat text/CSV summary.",
                    "Add a short Change Log (listing what changed since Ticket 3) inside README.md.",
                ],
                8,
            ),
            (
                "Final Release: Clean Build Script & Stress Check",
                "Prepare your C/C++ project for team handover with a repeatable build and clear performance/test proof.",
                [
                    "Add a simple Makefile or CMakeLists.txt (a recipe file letting anyone compile with one command).",
                    "Run a small test with 50–100 sample records and capture compile + output screenshots.",
                    "Update README.md with build steps, screenshots, and known edge-case behavior.",
                ],
                10,
            ),
        ],
    },
    "android-app-development": {
        "role": "Junior Mobile App Developer",
        "proof_live": "Expo/APK demo link or emulator/phone screenshots showing every screen",
        "tickets": [
            (
                "Foundation: Multi-Screen Onboarding & Profile App",
                "A campus community startup wants a clean 2–3 screen mobile app (Flutter, React Native, or Kotlin) welcoming new students.",
                [
                    "Create a welcoming Onboarding/Home screen, a Profile screen, and simple bottom/stack navigation.",
                    "Keep buttons comfortable to tap, text legible, and safe-area spacing neat across screen sizes.",
                    "Add a basic README.md explaining your framework and how to launch the app.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Form Checks & Responsive Layout",
                "Beta testers on smaller phones noticed clipped text and blank profile forms saving without any warning.",
                [
                    "Add form validation with clear inline messages (Error State: highlight what needs fixing before saving).",
                    "Fix keyboard-overlap, scroll views, and dark/light readability issues on small screens.",
                    "Use a clean Git branch and merge via a PR (Pull Request: a saved change summary on GitHub).",
                ],
                6,
            ),
            (
                "Real Data Integration: Live API Feed in Your App",
                "The team wants the home screen to pull live data (e.g., news, quotes, weather, or GitHub repos) from a real API.",
                [
                    "Fetch data from a free public REST API and display clean scrollable cards.",
                    "Add a loading indicator, pull-to-refresh (optional), and a friendly error screen with Retry when offline.",
                    "Test both normal and airplane-mode/error scenarios.",
                ],
                8,
            ),
            (
                "Client Change Request: Local Save & Search/Filter",
                "Users asked to save bookmarks/notes offline so their favorite items stay available without internet.",
                [
                    "Store saved items locally using SharedPreferences, AsyncStorage, Room, or SQLite.",
                    "Add a search bar or simple category chip filter on the main list.",
                    "Add a short Change Log (what changed since Ticket 3) inside README.md.",
                ],
                9,
            ),
            (
                "Final Release: Release-Ready Build & Demo",
                "Polish your app so reviewers can install/preview it cleanly and appreciate your mobile UX craft.",
                [
                    "Add a neat app icon/splash screen, remove placeholder labels, and verify smooth navigation throughout.",
                    "Provide an APK build, Expo Go link, or crisp screenshots covering every key screen (plus offline/error state).",
                    "Update README.md with setup instructions, tech stack, and screenshots.",
                ],
                12,
            ),
        ],
    },
    "ui-ux-design": {
        "role": "Junior Product / UI-UX Designer",
        "proof_live": "Public Figma share link (View access) + exported screen PNG screenshots",
        "tickets": [
            (
                "Foundation: UX Audit & Client Problem Brief",
                "A food-delivery or ed-tech startup feels users drop off during signup and asked you to spot the top usability issues.",
                [
                    "Audit 1 existing website/app flow and write down 5 specific friction points with screenshot annotations.",
                    "Write a simple Problem Statement (1 paragraph) and 1–2 user personas (quick profiles of typical users).",
                    "Add a basic README.md in your GitHub repo explaining your audit goal and linking your Figma/FigJam board.",
                ],
                4,
            ),
            (
                "Bug Fixing & Clean Code: Fix Flows & Low-Fi Wireframes",
                "Stakeholders reviewed your brief and want a cleaner, fewer-clicks journey before anyone jumps into colors.",
                [
                    "Draw a simple User Flow diagram (step-by-step boxes showing how a user completes the main task).",
                    "Sketch Low-Fidelity Wireframes (grayscale layout blueprints) for 4–5 key screens focusing on clarity and hierarchy.",
                    "Track your revised files cleanly in Git/Figma version history with a clear note explaining what improved (like a clean PR).",
                ],
                5,
            ),
            (
                "Real Data Integration: Realistic Content & Design System",
                "Developers want reusable styles and realistic copy (no 'Lorem ipsum') so they can build accurate interfaces.",
                [
                    "Build a mini Figma Design System (reusable color palette, typography scale, buttons, inputs, and card components).",
                    "Check text contrast accessibility (WCAG AA readability so text is easy for everyone to read) and design empty/loading/error states.",
                    "Fill screens with realistic names, prices, dates, and edge-case long text.",
                ],
                7,
            ),
            (
                "Client Change Request: Mobile Variant & Accessibility Update",
                "The PM asked for responsive mobile layouts alongside desktop plus clearer feedback for form errors.",
                [
                    "Design matching mobile views (390px) for your key screens using Auto Layout (responsive Figma spacing).",
                    "Add inline validation/error state designs for forms and a friendly confirmation screen.",
                    "Add a short Change Log (what you updated since Ticket 3) inside README.md.",
                ],
                8,
            ),
            (
                "Final Release: Clickable Prototype & Case Study",
                "Present your finished design project like a real portfolio case study ready for design hiring managers.",
                [
                    "Connect screens into a clickable Figma prototype (interactive links letting reviewers click through the flow).",
                    "Export crisp PNG previews of your before/after journey and write a clean 5-part case study summary in README.md.",
                    "Verify your Figma share link is set to 'Anyone with the link can view'.",
                ],
                10,
            ),
        ],
    },
    "cloud-computing-devops": {
        "role": "Junior Cloud / DevOps Engineer",
        "proof_live": "Public GitHub repo + terminal/Docker/Actions pass screenshots (or live deployed URL)",
        "tickets": [
            (
                "Foundation: Server Health Check Script",
                "A small engineering team wants a simple script to check CPU, memory, disk usage, and whether their web app is online.",
                [
                    "Write a clean Bash or Python health-check script that prints system stats and pings a local/public URL status code.",
                    "Save timestamped output neatly to a log file.",
                    "Add a basic README.md explaining prerequisites and the exact command to run it.",
                ],
                5,
            ),
            (
                "Bug Fixing & Clean Code: Safe Checks & Containerization",
                "Running the app on different laptops keeps failing with 'works on my machine' dependency errors.",
                [
                    "Write a clean Dockerfile (a portable recipe bundling code + runtime so it runs identically everywhere) for a tiny sample API/web app.",
                    "Add a `.dockerignore` file and handle missing env variables safely with clear messages (Error State).",
                    "Push your changes on a Git branch and merge via a clean PR (Pull Request: a saved change proposal on GitHub).",
                ],
                6,
            ),
            (
                "Real Data Integration: Multi-Service Docker Compose",
                "Now the app needs to talk to a real database container (like PostgreSQL or Redis) locally with one command.",
                [
                    "Create a `docker-compose.yml` linking your sample app with a database or cache service + persistent volume.",
                    "Add a `.env.example` (template of required variable names — never commit real secrets or API keys!).",
                    "Include a healthcheck and clear startup error handling when the database is still booting.",
                ],
                8,
            ),
            (
                "Client Change Request: Automated CI Pipeline (GitHub Actions)",
                "The team wants GitHub to automatically test and verify every pull request so broken code never sneaks onto main.",
                [
                    "Add a GitHub Actions workflow YAML (`.github/workflows/ci.yml`) that runs lint/tests and builds your Docker image automatically on push/PR.",
                    "Confirm a green passing run in your repository's Actions tab (take a screenshot!).",
                    "Add a short Change Log (what changed since Ticket 3) inside README.md.",
                ],
                9,
            ),
            (
                "Final Release: Deployment Blueprint & Architecture",
                "Hand over a clean, production-minded cloud guide so any teammate can deploy and monitor the service confidently.",
                [
                    "Deploy the sample app online (Render/Fly.io/Railway free tier) OR draw a clear cloud architecture diagram explaining services, ports, and secrets.",
                    "Add a concise Troubleshooting & Rollback note (what to do if a deploy fails).",
                    "Finish README.md with CI pass screenshot, deploy link/diagram, and quick-start commands.",
                ],
                10,
            ),
        ],
    },
    "digital-marketing-content": {
        "role": "Junior Growth & Content Associate",
        "proof_live": "Public GitHub/Notion/Google Drive folder link + campaign visual screenshots",
        "tickets": [
            (
                "Foundation: Brand Audit & Audience Brief",
                "A new student-focused SaaS tool needs help understanding who their ideal users are and how competitors talk to them.",
                [
                    "Pick 1 real brand (or Korenta-style ed-tech product) and audit their homepage clarity, tone, and call-to-action.",
                    "Build 2 simple Ideal Customer Personas (1-page profiles of target users, their pain points, and where they hang out online).",
                    "Add a basic README.md in your GitHub repo summarizing your findings and linking any Canva/Docs files.",
                ],
                4,
            ),
            (
                "Bug Fixing & Clean Code: SEO & Messaging Fixes",
                "Reviewers noticed weak page titles, unclear headlines, and missing keywords hurting search visibility.",
                [
                    "Research 15–20 realistic search keywords (words people type on Google) grouped by intent (Learn / Compare / Buy).",
                    "Rewrite 3 weak headlines/meta descriptions into sharp, benefit-first copy with zero fluff.",
                    "Track your revised copy clearly via a clean commit/PR (Pull Request: a saved change update on GitHub).",
                ],
                5,
            ),
            (
                "Real Data Integration: 30-Day Content Calendar",
                "The founder wants a practical posting plan across LinkedIn, Instagram, and Blog backed by real keyword/topic research.",
                [
                    "Create a structured 30-day Content Calendar (date, platform, hook, content format, CTA, target metric).",
                    "Flag realistic backup topics in case a campaign post underperforms (no happy-path-only plan).",
                    "Add 2–3 crisp sample post creatives made in Canva (free tier) saved in your repo/Drive.",
                ],
                7,
            ),
            (
                "Client Change Request: Launch Email Sequence & Copy Polish",
                "After reviewing the calendar, the team asked for a short welcome email series to turn signups into active users.",
                [
                    "Write a 3-email onboarding sequence (Welcome → Value/Tips → Call-to-Action) with subject lines and preview text.",
                    "Add 2 A/B test headline variations (two options to compare which gets more clicks).",
                    "Record these additions inside a short Change Log (summary of updates since Ticket 3) in README.md.",
                ],
                8,
            ),
            (
                "Final Release: Campaign Playbook & KPI Tracker",
                "Package your strategy into a clean executive deck/report showing exactly how success will be measured.",
                [
                    "Create a simple KPI tracking sheet (CTR, Impressions, Conversion Rate, Engagement) with clear 30-day targets.",
                    "Include a clean 1-page summary PDF/Notion/Drive report combining Audit, SEO, Calendar, and Email sequence.",
                    "Finish README.md with links, creative screenshots, and key campaign takeaways.",
                ],
                10,
            ),
        ],
    },
}


def apply_sprint_tickets(seed_domains: list[dict]) -> list[dict]:
    """Upgrade every domain's 5 core tasks into beginner-friendly corporate sprint tickets.

    Preserves all domain metadata and any Level 6 (3-Month Major Project) task intact
    with a crisp corporate Capstone ticket framing.
    """
    for domain in seed_domains:
        slug = domain["slug"]
        prefix = TICKET_PREFIX_MAP.get(slug, "KOR")
        spec = _CORE_SPECS.get(slug)
        if not spec:
            continue

        new_tasks: list[dict] = []
        for idx, (title, scenario, deliverables, est_hours) in enumerate(spec["tickets"], start=1):
            desc, deliv_text = _format_ticket(
                role=spec["role"],
                scenario=scenario,
                deliverables=deliverables,
                proof_item=spec["proof_live"],
                include_bonus_demo=(idx == 5),
            )
            new_tasks.append(
                {
                    "level": idx,
                    "title": title,
                    "description": desc,
                    "deliverables": deliv_text,
                    "estimated_hours": est_hours,
                }
            )

        # Preserve Level 6 (3-Month Track Major Project) with crisp corporate framing
        existing_l6 = next((t for t in domain.get("tasks", []) if t.get("level") == 6), None)
        if existing_l6:
            l6_title = existing_l6["title"].replace("Major Project (3-Month Track): ", "")
            l6_desc, l6_deliv = _format_ticket(
                role=f"{spec['role']} (3-Month Capstone Owner)",
                scenario=existing_l6["description"],
                deliverables=[
                    f"Combine all skills from {prefix}-101 through {prefix}-105 into one cohesive, end-to-end major project.",
                    f"Include clear architecture notes, setup instructions, and a full Change Log in README.md.",
                    f"Handle validation, edge cases, and error states cleanly across the full user journey.",
                ],
                proof_item=spec["proof_live"],
                include_bonus_demo=True,
            )
            new_tasks.append(
                {
                    "level": 6,
                    "title": f"Major Project (3-Month Track): {l6_title}",
                    "description": l6_desc,
                    "deliverables": l6_deliv,
                    "estimated_hours": existing_l6.get("estimated_hours", 18),
                }
            )

        domain["tasks"] = new_tasks

    return seed_domains
