# TEXO: full test report (pros and cons)

**Tested on:** 30 Nov 2026. TEXO was run in the browser with **several AI providers at once** (Gemini, Groq, OpenRouter, plus Ollama, which was later removed), plus three independent AI reviewers: student experience, bug hunting, and security & privacy.

> **Limitation:** no real AI keys were available on the test PC, so every AI reply in these tests was **simulated**. The tests prove that TEXO's multi-AI logic is correct: routing, model picking, fallback, Council merging, error handling, and safety fencing. They do **not** measure how good real Gemini, Groq or Llama answers are.

## What was tested

| Area | Result |
|---|---|
| Smart routing: 6 question types sent to the right specialist agent | ✅ 6/6 |
| Model auto-pick from each provider's live list (Groq, OpenRouter `:free`, Ollama) | ✅ |
| Fallback when an AI fails (limit hit, bad key, no credit, down), across a chain of 3 failures | ✅ |
| Council mode: 4 AIs answer and one merges; still works when 2 of 4 fail | ✅ |
| Gemini + Google web search with sources | ✅ |
| Scanned PDFs sent only to Gemini | ✅ |
| On-device answers with zero AI calls (today's plan, exam countdown) | ✅ |
| Offline mode (no keys): tips and on-device flashcards | ✅ |
| Doubt Solver threads, flashcards, exam strategy, AI interview questions and coaching, resume review, scam checker | ✅ all through the real buttons |
| Planner, exams engine, roadmap, notes, public question papers (upload, view, delete), reminders, focus timer, backup | ✅ |
| Phone layout: every page fits 375 px | ✅ |
| Security: cross-site requests, DNS rebinding, rate limits, CSP, free-only OpenRouter, safe AI output, malformed requests | ✅ attack tests blocked |

## Bugs found and fixed during testing (24)

**Multi-AI**
- Questions containing "whats" went to the Resume Reviewer, and "Steve Jobs" went to the Career Mentor. Routing now matches whole words only.
- "example" triggered the exam countdown, and "today's date" triggered today's plan. Local shortcuts now only answer short planner questions.
- A rate-limit error silently replaced the student's chosen model.
- Ollama could pick a vision model, because every Ollama model name ends in `:latest`.
- Empty AI answers were treated as success, even when a good answer was available.
- When every AI failed, the message named only the last one. It now explains what happened with each AI and what to do next.

**Planner and reminders**
- Regenerating the plan could double-book a day (360 minutes against a 180-minute budget).
- An exam *today* showed "Overloaded, study 8.5 h/day".
- Exam reminders disappeared after an exam date was moved.
- A new repeating reminder rang immediately.

**Server**
- Two malformed requests crashed the server's reply.
- An unusual character in the admin key crashed the reply, and the key could be guessed without limit.
- An empty AI request was reported as "too large".

**Security**
- Paid OpenRouter add-ons could slip past the free-only check. The server now rebuilds every AI request from an allowlist of safe fields.
- Shared paper details and scanned PDFs reached the AI outside the safety fence.
- A tampered backup file could inject fake buttons into the page.
- Wi-Fi sharing could run without the safety address set.
- Stalled connections could pile up (slowloris).
- The rate-limit table grew without limit.

**Display**
- Links with brackets broke (for example, Wikipedia links).
- Bold formatting appeared inside code snippets.
- A line starting "2024." turned into a numbered list.
- Offline tips named pages that don't exist.
- The papers page could crash on a server error.

## ✅ Pros

1. **All in one, and actually connected.** The planner, exams, roadmap, notes, syllabus, question papers, doubt solving, interview prep and reminders share one profile. The AI knows your exams and topics.
2. **Exam planner gives real value without AI.** It shows hours needed vs. available, an on-track / tight / overloaded verdict, a one-click fix, and a day-by-day plan that ends in revision and a mock test.
3. **Many free AIs instead of one.** Smart routing to 6 specialist agents, automatic fallback when a free limit runs out, and Council mode that merges answers from several AIs.
4. **Free and robust.** It uses only free providers and picks models automatically, so retired model names don't break it. It also works fully offline with Ollama.
5. **Works with no AI at all.** The planner, flashcards, interview scoring, scam checker, syllabus outlines and reminders run on the device.
6. **Built for Indian students.** It handles semesters, Internal/CAT exams, university syllabus PDFs, shared question papers, and fake-internship detection (fees, WhatsApp-only, Aadhaar/OTP requests).
7. **Strong security for a student project.**
   - CSP lockdown, CSRF and DNS-rebinding protection, rate limits, and no outside scripts.
   - The checksum-verified PDF reader is bundled with the app.
   - Shared files are fenced so the AI won't follow instructions hidden in them.
   - Every AI link shows its real website.
8. **Private by default.** Data stays on your device, your name is never sent to the AI, keys are left out of backups, and chats are separate.
9. **Easy to run and install.** It needs only Python, with no packages or build step, and it installs as a phone or PC app.

## ⚠️ Cons

**Product and user experience**
1. **Setting up AI keys is still technical.** Words like "API key", "model auto", "Council" and "Ollama pull" will confuse first-year students. A guided "get a free Gemini key in 2 minutes" flow would help most.
2. **The welcome screen leads with AI marketing** ("Council mode", "agents") instead of a simple first step such as "Add your next exam".
3. **The feature numbers 01/02/04/05/08** follow the original feature list. To a new student they look like missing pages.
4. **The phone menu has 8 items**, so Reminders and Settings sit off-screen and need a sideways swipe. The voice "Talk" button is hidden on phones.
5. **Accessibility gaps:** several inputs have only a placeholder and no visible label, and the pop-ups don't trap keyboard focus. There's also no dark mode.

**AI**

6. **Free tiers are limited and change often.**
   - OpenRouter allows about 50 requests a day.
   - Mistral and Cerebras turned out not to be free for this account, so they were removed.
   - The quality of real answers was **not** tested, only the logic around them.
7. **Privacy trade-off.** Free AI tiers may keep or learn from prompts. Council mode and fallback send the same question (with your subjects and tasks) to every connected AI.
8. **Only Gemini can read scanned PDFs and search the web.**

**Technical**

9. **Data lives in one browser.** There are no accounts or cloud sync, and clearing the browser loses data unless you've downloaded a backup.
10. **"Public" question papers are only as public as your server.** Sharing works on your PC or Wi-Fi; putting it on the internet would need HTTPS, logins and moderation.
11. **Code maintainability.** The code has long one-line functions, global state, and no automated test suite. Each fix in this report was tested by hand or with scripts.
12. **Reminders only ring while TEXO is open in a browser tab.**

## Recommended next steps
1. Add a guided free-key setup and a simple 3-step welcome screen.
2. Move Reminders and Settings into a "More" menu on phones.
3. Add visible labels to every input and a dark mode.
4. Add an automated test suite covering the planner maths, routing and server errors.
5. Test real answer quality once Gemini and Groq keys are connected.
