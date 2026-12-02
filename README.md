# TEXO — all-in-one student co-pilot

One app instead of eight: study planner, career roadmap, notes hub, doubt solver and interview coach, with syllabus PDFs, public question papers, reminders, a voice assistant and a team of AI agents.

## Run it

```powershell
cd C:\Users\Hari\PYTHON\texo
python server.py
```

Then open **http://localhost:8765**. You only need Python; there's nothing to install. Use Chrome or Edge, which support voice.

- If port 8765 is busy, run `$env:PORT="8800"; python server.py`.
- **Share with classmates on the same Wi-Fi:** run `$env:HOST="0.0.0.0"; python server.py`, then they open `http://<your-PC-IP>:8765`.
- **Read user feedback:** run `$env:TEXO_ADMIN_KEY="choose-a-secret"; python server.py`, then go to Settings → Feedback inbox and enter the same key. Feedback is also stored in `community/feedback.json`.

You can also open `index.html` directly, but then question papers and feedback stay on that device, and voice may not work.

## Install it as an app

Open TEXO in **Chrome or Edge** at http://localhost:8765. Then click **⬇ Install TEXO app** in the sidebar, or use the browser menu: **Install app** on a PC, or **Add to Home screen** on a phone.

TEXO then opens in its own window with an icon, keeps working offline, and shows reminder notifications.

## Features

| # | Page | What it does |
|---|------|--------------|
| 01 | **Study Planner** | Has two tabs. **Exams & tests:** you enter each upcoming exam or test with its subject, type, date, topics, difficulty and how prepared you are. TEXO gives you a prep plan: countdowns, hours needed vs. available, an on track / tight / overloaded verdict, a suggested number of hours per day, today's focus, a day-by-day topic schedule ending in revision and a mock test, an AI strategy, and print or save as PDF. **Weekly plan:** a 7-day timetable built from those exams. |
| 02 | **Career Roadmap** | **16 careers** with step-by-step paths, free resources and progress tracking: Web, Data Analyst, AI/ML, Mobile, Cybersecurity, UI/UX, Software Engineer (SDE), Python, Java, Cloud & DevOps, Software Tester (QA), Embedded & IoT, Data Engineer, Game Developer, Business Analyst and Digital Marketing. Also a scam checker for internship and job offers. |
| 04 | **Notes Hub** | **Notes:** add, edit, tag, search and sort; import from a PDF, a photo of handwritten notes (Gemini) or a text file; export or print; read aloud and dictate. **Study:** flashcards with daily spaced-repetition review (cards come back after 1, 2, 4, 8 and 16 days), a quiz on any note, plus AI quick actions (explain simply, viva questions, summarise). **Syllabus tool:** upload your syllabus and TEXO checks it, ranks the important topics, and makes notes and a printable cheat sheet. **Question papers:** fill in your college, subject, exam type and year and TEXO searches the shared library, opens web searches with your details, and can ask Gemini to search Google for you. Everything works without AI except photo/scan reading and the AI search. |
| 05 | **Doubt Solver** | A team of 6 AI agents with a smart router and Council mode, plus a hands-free **voice assistant** and read-aloud for answers. **Separate chat threads:** New chat, chat list grouped by date, search, rename, delete. Titles come from your first question, and the AI only remembers the chat you're in. Chats are saved only on your device. |
| 08 | **Interview Coach** | **Multiple-choice mock interviews** for 13 jobs (Software Engineer, Web, Python, Java, SQL, Data Analyst, AI/ML, Mobile, Cloud & DevOps, Cybersecurity, Software Tester, UI/UX, Aptitude & HR). 104 built-in questions, a score and explanation after every answer, and a list of what you missed. With a connected AI you can add more questions. **Resume review** accepts a **PDF or a photo**: text PDFs are read on your device, and photos and scanned PDFs are read by Gemini (free key). You get an ATS checklist plus AI suggestions. |
| — | Reminders | Your own reminders, which can repeat daily or weekly. Also sends automatic alerts 3 days before, 1 day before and on the morning of each exam, plus a daily plan reminder and desktop notifications. |
| — | Home | Readiness score, focus timer, streaks, today's plan and launchers for every feature. |
| — | Feedback | A 💬 button on every page opens a panel where users rate the app and send ideas or bug reports. |

## AI setup (free, optional)

TEXO uses only **free** AI services. Go to **Settings → AI models**, paste a free key, and click **Test**. Connect two or more, and TEXO switches to the next one when a free limit runs out. Two or more also unlock Council mode.

| AI | Free key | Good for |
|---|---|---|
| **Gemini** (Google) | https://aistudio.google.com/apikey | Best all-rounder, **Google web search**, reads scanned PDFs |
| **Groq** | https://console.groq.com/keys | Very fast answers from Llama and other open models |
| **OpenRouter** | https://openrouter.ai/settings/keys | Many `:free` models, about 50 requests/day free |

- **Model "auto":** TEXO asks each service which free models it offers right now and picks one. Clicking **Test** loads the full list so you can choose a different one. If a model is retired, TEXO picks a new one automatically.
- **Smart route** sends each question to the right agent and falls back to the next AI if one fails. **Council** asks every connected AI and merges the best answer.
- **Live web search** (Gemini) answers with Google Search and cites sources.

Without any key, TEXO still works in offline mode. The planner, flashcards, interview scoring, scam checker and syllabus outlines all run on-device.

> Free tiers have daily limits that the providers change from time to time. Keys stay in your browser and pass through TEXO's own server only to the provider you choose.

## Backups, tests and sharing

- **Automatic backups:** when TEXO is opened through `python server.py`, it saves a copy of your data to the `backups/` folder every few minutes (API keys are never saved). If the browser is cleared, the welcome screen offers to restore it. You can also restore from **Settings → Backup & restore**.
- **Tests:** run `node --test tests/app.test.js tests/syllabus.test.js tests/notes.test.js tests/school.test.js tests/life.test.js tests/scholar.test.js tests/intern.test.js tests/media.test.js tests/skills.test.js tests/comm.test.js tests/hub.test.js tests/account.test.js` for the app logic (90 tests) and `python tests/test_server.py` for the server (19 tests). The server tests start their own copy on a spare port and never touch your real data.
- **Sharing with classmates and moderating papers:** see [HOSTING.md](HOSTING.md).
- **Dark mode:** Settings → Appearance (Auto follows your device).

## Security & privacy

- **Keys:** they stay in your browser and pass only to the AI service you choose. Backups leave them out unless you tick the box.
- **Server only accepts TEXO's own page:** requests from other websites (CSRF) and DNS-rebinding tricks are blocked.
- **Rate limits:** AI calls, paper uploads, feedback and deletes are each limited per device.
- **Fixed list of AI services:** the AI pass-through connects only to Gemini, Groq and OpenRouter.
- **Browser lockdown:** a Content-Security-Policy allows **only TEXO's own files** to run, with no outside scripts at all, and network calls only to those services. The page can't be framed by another site.
- **pdf.js is bundled:** the PDF reader (Mozilla pdf.js 4.10.38, Apache-2.0) is in `vendor/pdfjs/`. It was downloaded from npm and checked against the registry's published sha512 checksum (details in `vendor/pdfjs/README.txt`), so PDF reading works offline and no code loads from a CDN.
- **Hidden instructions in shared files:** notes, syllabi, shared question papers, resumes and job offers reach the AI inside `<document>` fences, along with rules not to follow instructions found in them and never to ask for passwords, OTPs, or bank or ID details.
- **Safe AI answers:** answers are shown as plain formatted text. Scripts and `javascript:` links never run, and every link shows its real website next to it.
- **Personal data:** your name is never sent to the AI, and your college is shared only if you allow it. Free AI tiers may keep or learn from what you type, so don't put personal details in chats.
- **Sharing on Wi-Fi:** set `$env:TEXO_HOSTNAMES="<your PC's IP>"` as well as `HOST=0.0.0.0`.

## Files

- `index.html`, `styles.css`: the page and its clean, minimal design
- `data.js`: roadmaps, interview questions and starter notes
- `agents.js`: the multi-agent orchestrator and the free AI connectors (Gemini, Groq, OpenRouter)
- `app.js`: dashboard, planner, roadmap, notes, chat, interview and settings
- `features.js`: syllabus PDFs, question papers, reminders, voice assistant and feedback
- `server.py`: serves the app, the public paper and feedback APIs, and a locked-down pass-through to the free AI services (`community/` holds the uploads)

## School mode

TEXO works for **school students (Class 6–12)** too. Pick **School student** on the welcome screen or in Settings → Profile and the whole app adapts: Class/Board/Stream instead of Semester, 9 school career paths (Engineering/JEE, Medicine/NEET, Commerce/CA, Law/CLAT, Defence/NDA, Civil Services, Arts, Teaching, and an *Explore* path), school exam types (unit test, half-yearly, board, entrance, olympiad), a **Practice Quiz** with 8 school subjects (your class's questions come first), school starter notes, and AI answers pitched at your class. College students get a built-in list of ~400 colleges to pick from (you can always type any other name).

## Profile, readiness and journal

- **Profile:** a read-only page with your information (name, college or school, class or semester, goal, study time, community ID), your level and XP, streak and badges, your Student Life Score with its five categories and the next steps to improve it. Everything comes from real activity; nothing is lost on days you skip. You can't edit anything here — changes are made in Settings.
- **Placement Readiness:** an *estimate* (not a hiring prediction) from technical, communication, aptitude, resume and interview criteria, with missing skills and next steps.
- **Journal:** a private journal card on the Home page (plus a support-line reminder). Never used in any score.
- The AI assistant knows your scores and can explain them.

## Student Community

Open **Community** in the sidebar (needs `python server.py` running). Make a free account with an **ID** (username) and password — no email or phone — and your **college or school**. Tabs: **Feed** (posts in 7 categories: questions, project ideas, teammate requests, resources; comment, like, save, report), **Chat** (a chat-app layout: the **Public room** for everyone on the server, your **college group** — every student who enters the same college, even typed slightly differently like “Anna University” and “anna university, chennai”, is put in one group automatically and moves if they change college — your **study groups** with their own chat, and **friends**), **Groups** (create or join study groups), **People** (search by ID, name, skill, college or course; add friend, message) and **Me** (profile, who can message you: everyone, friends only or no one, copy your ID, download or delete your data). Add a friend by typing their ID; they accept the request and can then message you privately. New messages appear within a few seconds. Safety: passwords are stored as PBKDF2 hashes, blocks and DM privacy are enforced on the server, duplicate / link-stuffed / easy-money messages are rejected, every action is rate-limited, public-room messages reported by 3 students are hidden, and a group nobody belongs to disappears. Data lives in `community/community.json` on the machine running the server — share it on your Wi-Fi (see HOSTING.md) so classmates can join. Set `TEXO_ADMIN_KEY` to moderate posts.

## Scholarships

**Scholarships** in the sidebar is a tracker, not a listing site: TEXO does not hold scholarship data of its own because it changes and must come from the official source. It links to official portals (National Scholarship Portal, AICTE, UGC, INSPIRE, Ministry of Education), and students add the scholarships they find, with deadline, official link, a document checklist and status (Planning → Applied → Awarded). A personal eligibility check compares your marks, family income, category, state and course with the rules you copy from the official notice. Deadlines within 14 days show on the Home page, and reminders are created for 3 days and 1 day before. A reminder that fees are never charged by genuine scholarships is shown on the page.

## Internships (driven by your resume)

**Internships** in the sidebar reads your resume (upload a PDF or photo here or in Interview Coach, or paste the text) and finds the skills you list. It ranks 11 domains by fit, tells you which skills to add, and opens real search pages (Internshala and Google, LinkedIn Jobs, Indeed, AICTE portal) for your best domains, filterable by Remote/Hybrid/On-site. You add internships you find, TEXO compares their required skills with your resume, runs the scam checker on any offer text you paste, tracks status (Saved → Applied → Test → Interview → Offer) and sets follow-up reminders. Applications also earn badges. TEXO holds no internship listings of its own, so it never invents companies or openings. Only the skill list is saved, not your resume text.

## Images & media (Doubt Solver)

The Doubt Solver has a **Chat** tab and an **Images & media** tab: **Ask about a photo** (Gemini explains a photographed question, diagram or handwriting; save the answer to Notes), **Diagram maker** (the AI draws a flowchart, concept map, cycle, timeline or labelled diagram as SVG that TEXO strips of anything unsafe, or an offline mind map from your own branches; save to a gallery or download), **Picture maker** (optional free AI illustrations through TEXO's server, opt-in, filtered prompts, rate limited, clearly labelled as not for facts), and **Videos & references** (search links to YouTube, Khan Academy, Wikipedia, Wikimedia Commons, plus NCERT/DIKSHA for school or NPTEL/freeCodeCamp for college). TEXO never invents a video or link.

## Skill Gap

**Skill Gap** in the sidebar: pick a target domain (11 to choose from), rate each core skill from Not yet to Confident (skills found in your resume start at Basics), and TEXO shows your match score, the gaps ranked by size, a learning roadmap with search links to free resources, project ideas, practice sites and a chart of your progress over time. A button asks the AI for a 4-week plan. The required-skills lists are TEXO's simplified view for freshers — always compare with the real posting. Ratings are self-assessed and stay on this device.

## Communication

**Communication** in the sidebar: **Speaking** (pick an introduction, interview, opinion or describe prompt, speak using your browser's voice recognition or type, and get an on-device check of pace, filler words, sentence length and variety, plus optional AI feedback), **Grammar** (type, paste or press Speak — TEXO lists the mistakes, shows the corrected text and reads the reply back in voice; with an AI connected the AI writes the correction), **Vocabulary** (40 useful words with meaning, example, spaced review and a quiz), **Group discussion** (20 topics, a structure to follow, AI for/against points), and **Daily & confidence** (a daily challenge with a no-penalty streak plus confidence exercises). Scores are a simple on-device estimate, not a judgement of your English. TEXO does not record audio; voice recognition runs in Chrome/Edge. Sessions earn XP and the Clear Speaker badge.

## Info Hub

**Info Hub** in the sidebar: a directory of about 35 trusted places to find free courses and certifications, hackathons and competitions, tech events and workshops, student communities and education news/exam notices (shown for your level — school or college, official bodies marked), a tracker for opportunities **you** find (type, date, official link, status) with reminders 3 and 1 day before, a dashboard banner for what is coming up, a trust check on every link (government/university domain, known platform, shortened or chat links, http and look-alike domains), and a 6-point “before you register” checklist. TEXO does not publish its own events list — dates change daily and cannot be verified here — so it never shows an event it can't stand behind.

## Home: More

The Home page keeps the first screen simple. Press **More** to open the extra dashboard: your Student Life Score, quick links to every page, and the private journal. It remembers whether you left it open.

## Settings

**Settings** is the one place where things change: **Profile** (name, college or school, class, goal, study time — changing your college also moves you to the right college group in the Community), **Appearance**, **Community account** (display name, course, skills, bio, who can message you, **change password** — which signs out your other devices —, sign out, download or delete your community data), **Notifications** (exam alerts and the daily plan reminder), **Help & feedback** (send feedback to the TEXO box), **Reset** (erase everything on this device, with two confirmations), plus Free AI helpers, Backup & restore and chat privacy. The Profile page and the Community “Me” tab only show your information.

## Moderator screen

Start the server with a key you choose — PowerShell: `$env:TEXO_ADMIN_KEY="your-secret"; python server.py` — then open **Settings → Moderator → Open moderator tools** (`#/admin`) and paste the key. You can review reported or hidden Community posts and public-room messages (Restore or Delete), see counts, and **Ban/Unban** students (banned students are signed out and can't log in). The key is kept only in that browser tab, is checked on the server with a constant-time comparison, and wrong guesses are rate-limited. Without `TEXO_ADMIN_KEY` set, the screen stays locked.

## Accounts (Settings)

Settings → **Account** lets a student create a free TEXO account or sign in (ID and password, no email). Signed in, it shows the account, sign-out and cloud backup. The subscription card has been removed; plan rules still apply to AI and sync.
## Plans: AI and cloud sync

On the **Free** plan, AI features (Doubt Solver, AI notes, quizzes, resume review, feedback, and any AI call) are locked and show a message to start the trial. **Trial and TEXO Pro** unlock AI and **cloud backup and sync** (Settings → Subscription → Back up now / Restore from cloud). Sync is enforced on the server (free accounts get 402). API keys are never uploaded. Note: AI lock is enforced in the browser only, because AI calls go straight to the AI service with the student's key; treat it as a product gate, not a security control.

## Managed AI (TEXO's own AI key)

Trial and Pro students can use AI **without their own key**. The AI key lives only on the server, in the environment variable `TEXO_MANAGED_GROQ_KEY`; it is never sent to browsers. Limits per student per day: `TEXO_MANAGED_DAILY_TRIAL` (default 20) and `TEXO_MANAGED_DAILY_PRO` (default 200). Only one model is allowed (`TEXO_MANAGED_MODEL`, default `allam-2-7b`), and replies are capped in length. Students who bring their own free key keep using it. If the key isn't set, the status screen says managed AI is not set up yet. Start the server like this (PowerShell): `$env:TEXO_MANAGED_GROQ_KEY="gsk_..."; python server.py`.

## Automatic sync

For trial and Pro students, TEXO backs up a few seconds after each change. Before uploading, it checks the cloud copy: if another device has backed up newer data, automatic backup pauses on this device and Settings → Subscription asks whether to use the cloud copy or keep this device's copy. Nothing is overwritten without that choice. Free accounts never sync.

## Classes (school dashboard)

**Teachers** are switched on by a moderator in the admin screen (students can't claim it). A teacher creates a class and gets a **join code**. Students join with the code in **Classes**, then choose whether to **share progress**. When they share, their teacher sees only four numbers: tasks done, streak, life score and focus hours. Turning sharing off removes them at once. Students can also see assignments. Teachers add assignments and see who is sharing. Journal, chats and notes are never shared.

## Your week

The Home page shows **Your week**: active days, hours studied, tasks done, quizzes and their average, new badges and the change in your Life Score. It's calculated on your device and only ever encouraging. **Copy summary** puts a short text on the clipboard to share. A quiet week gets a gentle note, not a penalty.

## Teachers

Anyone can **request teacher access** in Settings → Teacher access. A moderator approves it in the admin screen. Approved teachers can create classes, share **notes** and **assignments** with class members, and see the progress that students choose to share. Students can save a shared note into their own Notes Hub.
**Teachers can access:** their own classes, the notes and assignments they add, and the four progress numbers of students who turn sharing on. **Teachers cannot access:** journal entries, chats, messages, notes students keep to themselves, or students outside their class.

The moderator screen now has a **Teacher requests** list with Approve and Decline, and a **Teachers** list where you can remove teacher access.

## Privacy notice

Settings → Privacy opens the privacy notice (`#/privacy`). It is a **draft**: fill in the operator name and contact email in `privacy.js` (`PRIVACY_OPERATOR`, `PRIVACY_CONTACT`), then have a lawyer review it before launch. It states that under-18 parental consent is not yet in place.
