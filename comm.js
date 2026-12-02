/* TEXO – Communication & Confidence: speaking practice, grammar check, vocabulary, group-discussion topics, daily challenge, confidence exercises.
 * Checks run on your device. Speech is turned into text by your browser's own voice recognition; nothing is recorded or stored as audio. */

ICONS.comm = '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>';
NAV.splice(NAV.findIndex(n => n[0] === "skills"), 0, ["comm", "Communication", "comm"]);
NAV_SHORT.comm = "Speak";

const CM_PROMPTS = {
  "Introduce yourself": ["Tell me about yourself in 1–2 minutes.", "Introduce yourself to a new classmate.", "Why did you choose your course?"],
  "Interview": ["What are your strengths and one weakness you are working on?", "Describe a project you are proud of. What was your role?", "Tell me about a time you worked in a team and faced a disagreement.", "Where do you see yourself in 3 years?", "Why should we pick you for this internship?"],
  "Opinion": ["Should mobile phones be allowed in classrooms?", "Is online learning better than classroom learning?", "Social media: more good or more harm for students?", "Should coding be taught from school?"],
  "Describe": ["Describe your favourite place in your city.", "Describe a person who inspires you.", "Explain a topic from your syllabus to a 10-year-old."]};
const CM_FILLERS = ["um", "uh", "umm", "uhh", "er", "ah", "like", "you know", "basically", "actually", "i mean", "kind of", "sort of", "so yeah", "literally"];
const CM_GRAMMAR = [   // [pattern, problem, fix(optional safe auto-fix)]
  [/\bi\b(?![’'])/g, "Write “I” with a capital letter.", "I"], [/\bdont\b/gi, "“don’t” needs an apostrophe.", "don't"], [/\bdoesnt\b/gi, "“doesn’t” needs an apostrophe.", "doesn't"], [/\bcant\b/gi, "“can’t” needs an apostrophe.", "can't"], [/\bwont\b/gi, "“won’t” needs an apostrophe.", "won't"],
  [/\bim\b/gi, "“I’m” needs an apostrophe.", "I'm"], [/\balot\b/gi, "“a lot” is two words.", "a lot"], [/\bthier\b/gi, "Spelling: “their”.", "their"], [/\bteh\b/gi, "Spelling: “the”.", "the"], [/\brecieve\b/gi, "Spelling: “receive”.", "receive"], [/\bdefinately\b/gi, "Spelling: “definitely”.", "definitely"],
  [/\b(\w+)\s+\1\b/gi, "A word is repeated.", null], [/ {2,}/g, "Extra spaces.", " "], [/\s+([,.!?;:])/g, "No space before punctuation.", "$1"],
  [/\b(he|she|it) (are|were|have|do)\b/gi, "Check the verb: he/she/it → is, was, has, does.", null], [/\b(we|they|you) (is|was|has)\b|\bi (is|has)\b/gi, "Check the verb: I am/was, you/we/they are/were/have.", null],
  [/\b(a) (?!uni|use|usu|eu|one|once|ura|uro)([aeiou][a-z]+)/g, "Use “an” before a vowel sound (an apple, an hour).", null], [/\b(an) (?!hour|honest|honou?r|heir)([bcdfgjklmnpqrstvwxyz][a-z]+)/g, "Use “a” before a consonant sound (a book).", null],
  [/\bmore better\b|\bmore easier\b|\bmore faster\b/gi, "Use either “more” or “-er”, not both.", null], [/\bdiscuss about\b/gi, "“Discuss” needs no “about”: discuss the topic.", "discuss"], [/\bemphasize on\b|\bemphasise on\b/gi, "“Emphasize” needs no “on”.", null],
  [/\bi am agree\b/gi, "Say “I agree”.", "I agree"], [/\bmy self\b/gi, "Say “I” or “myself”: “Myself Ravi” should be “I am Ravi”.", null], [/\byour (welcome|going|doing|right|wrong)\b/gi, "Check your/you’re: “you’re” = you are.", null],
  [/\bits\b (a|an|the|very|so|not|been|going)\b/gi, "Check its/it’s: “it’s” = it is.", null], [/\bless (people|students|books|friends)\b/gi, "Use “fewer” with countable nouns (fewer people).", null]];
const CM_VOCAB = [["meticulous", "very careful about details", "She is meticulous about checking her code."], ["pragmatic", "practical, focused on what works", "Take a pragmatic approach to the project."], ["articulate", "able to express ideas clearly", "An articulate speaker keeps the audience engaged."], ["collaborate", "work together with others", "We collaborate on the hackathon project."],
  ["resilient", "able to recover quickly from difficulty", "Resilient students learn from failure."], ["initiative", "starting something on your own without being told", "She took the initiative to organise the workshop."], ["proficient", "skilled and competent", "He is proficient in Python."], ["concise", "short but clear", "Keep your answer concise."],
  ["scrutinize", "examine very carefully", "Scrutinize every offer letter before accepting."], ["leverage", "use something to get an advantage", "Leverage your internship to build contacts."], ["adaptable", "able to adjust to new situations", "Adaptable employees thrive in startups."], ["mitigate", "reduce the bad effect of something", "Backups mitigate the risk of data loss."],
  ["facilitate", "make a process easier", "Teachers facilitate discussions."], ["empathy", "understanding another person's feelings", "Good leaders show empathy."], ["ambiguous", "unclear, having more than one meaning", "The question was ambiguous."], ["diligent", "hard-working and careful", "A diligent student revises every day."],
  ["benchmark", "a standard to compare against", "Use last year's score as a benchmark."], ["feasible", "possible to do", "Is the plan feasible in two weeks?"], ["prioritize", "decide what is most important first", "Prioritize tasks by deadline."], ["credible", "believable, trustworthy", "Cite credible sources."],
  ["elaborate", "explain in more detail", "Could you elaborate on your answer?"], ["inevitable", "certain to happen", "Mistakes are inevitable while learning."], ["rigorous", "thorough and strict", "Rigorous testing finds bugs early."], ["versatile", "able to do many different things", "A versatile developer works on front and back end."],
  ["constructive", "helpful and meant to improve", "Give constructive feedback."], ["tenacity", "determination, not giving up", "Her tenacity got her the offer."], ["synthesize", "combine ideas into one whole", "Synthesize the research into a summary."], ["catalyst", "something that causes change", "The hackathon was a catalyst for his career."],
  ["viable", "able to work successfully", "Is this a viable business idea?"], ["negotiate", "discuss to reach an agreement", "Negotiate your stipend politely."], ["plausible", "seems reasonable or likely", "That is a plausible explanation."], ["cohesive", "well connected and unified", "A cohesive team shares goals."], ["streamline", "make simpler and more efficient", "Streamline your study routine."],
  ["integrity", "being honest and having strong moral principles", "Integrity matters more than marks."], ["perseverance", "continuing despite difficulty", "Perseverance pays off in placements."], ["comprehensive", "complete, covering everything", "Prepare a comprehensive revision plan."], ["advocate", "publicly support an idea", "She advocates for open-source learning."], ["substantial", "large in amount or importance", "He made substantial progress."]];
const CM_GD = ["Artificial intelligence: job creator or job destroyer?", "Should college attendance be compulsory?", "Is a degree still necessary to get a good job?", "Social media and student mental health", "Work from home vs. work from office", "Should exams be replaced by projects?", "Is India ready for electric vehicles?", "Startups vs. stable jobs for freshers", "Is cryptocurrency the future of money?", "Reservation in education: need and impact", "Should homework be banned?", "Online privacy: how much should we share?", "Is competitive exam coaching necessary?", "Single-use plastic ban: practical or not?", "Gap year: wise or wasteful?", "Impact of mobile games on students", "Should coding be compulsory in schools?", "Smart cities: boon or burden?", "Should students be allowed to use AI tools for assignments?", "Cashless economy: pros and cons"];
const CM_DAILY = ["Speak for 60 seconds about your day without saying “um” or “like”.", "Learn 3 new words and use each in a sentence out loud.", "Introduce yourself to someone new today (or to the mirror) in 3 sentences.", "Summarise a news item in exactly 5 sentences.", "Ask one question in class or in a group today.", "Give one sincere compliment to a classmate.", "Read a page aloud slowly, with clear pauses at full stops.", "Explain what you studied today to a friend in 2 minutes.", "Record a 30-second voice note about your goals and listen to it once.", "Write 5 sentences about your weekend with no spelling mistakes.", "Practise “Tell me about yourself” twice and improve the second version.", "Disagree politely with an opinion: “I see your point, however…”", "Speak at a slower pace for a full minute — pause instead of filling gaps.", "Watch a short talk and note 3 techniques the speaker used.", "Say one thing you're proud of, out loud, without adding “but”."];
const CM_CONF = ["Power pause: stop for 2 seconds before answering — it makes you sound confident.", "Stand tall, shoulders back, feet apart for 1 minute before a talk.", "Replace “I think maybe…” with “I believe…” in your next three answers.", "Make eye contact with one person for a full sentence, then move to another.", "Breathe in for 4, out for 6, three times before you speak.", "Write 3 things that went well today.", "Say “Thank you” instead of “Sorry” when someone waits for you.", "Volunteer for the first turn in your next discussion."];

function CM() {
  const a = v => Array.isArray(v) ? v : [], c = S.comm && typeof S.comm === "object" && !Array.isArray(S.comm) ? S.comm : (S.comm = {});
  c.sessions = a(c.sessions).slice(-80).map(x => ({ d: ISO_DAY.test(String(x.d)) ? x.d : today(), kind: str(x.kind, 20), score: num(x.score, 0, 100, 0), wpm: num(x.wpm, 0, 400, 0), fillers: num(x.fillers, 0, 1000, 0), words: num(x.words, 0, 20000, 0) }));
  c.vocab = c.vocab && typeof c.vocab === "object" ? Object.fromEntries(Object.entries(c.vocab).filter(([k]) => CM_VOCAB.some(v => v[0] === k)).map(([k, v]) => [k, { box: num(v?.box, 0, 4, 0), due: ISO_DAY.test(String(v?.due)) ? v.due : today() }])) : {};
  c.done = c.done && typeof c.done === "object" ? Object.fromEntries(Object.entries(c.done).filter(([k, v]) => ISO_DAY.test(k) && v === true).slice(-120)) : {};
  c.conf = c.conf && typeof c.conf === "object" ? Object.fromEntries(Object.entries(c.conf).filter(([k, v]) => /^\d{1,2}$/.test(k) && v === true)) : {};
  return c;
}
/* ---------- on-device speech analysis ---------- */
function speechStats(text, seconds = 0) {
  const t = String(text || "").trim(), words = t.toLowerCase().match(/[a-z']+/g) || [], n = words.length, low = " " + words.join(" ") + " ";
  const fillers = CM_FILLERS.reduce((a, f) => a + (low.match(new RegExp(" " + f + " ", "g")) || []).length, 0);
  const sentences = Math.max(1, (t.match(/[.!?]+(\s|$)/g) || []).length || Math.ceil(n / 15)), uniq = new Set(words).size, long = words.filter(w => w.length >= 7).length;
  const wpm = seconds >= 10 ? Math.round(n / seconds * 60) : 0, fr = n ? fillers / n : 0, tips = []; let score = 70;
  if (n < 25) { tips.push("Say a bit more — aim for at least 60–100 words so the check is meaningful."); score -= 15; }
  if (wpm) { if (wpm < 100) { tips.push(`Pace ${wpm} words/min is slow — aim for 120–150 with short pauses.`); score -= 10; } else if (wpm > 170) { tips.push(`Pace ${wpm} words/min is fast — slow down, breathe, and pause at full stops.`); score -= 10; } else score += 8; }
  if (fr > 0.05) { tips.push(`${fillers} filler words (${Math.round(fr * 100)}%) — replace “um/like/you know” with a silent pause.`); score -= Math.min(25, Math.round(fr * 200)); } else if (n >= 25) score += 8;
  if (n >= 25 && uniq / n < 0.5) { tips.push("You repeat many words — try synonyms (see the Vocabulary tab)."); score -= 8; } else if (n >= 25) score += 5;
  if (n / sentences > 28) { tips.push("Your sentences are very long — split them; one idea per sentence."); score -= 6; }
  if (n >= 25 && long / n > 0.1) score += 4;
  return { words: n, wpm, fillers, sentences, unique: uniq, avgSentence: Math.round(n / sentences), score: Math.max(0, Math.min(100, score)), tips: tips.length ? tips : ["Good — clear, steady and varied. Keep practising with a new prompt."] };
}
function grammarCheck(text) {
  const issues = [], t = String(text || "");
  for (const [re, msg] of CM_GRAMMAR) { re.lastIndex = 0; let m, k = 0; while ((m = re.exec(t)) && k++ < 5) { if (m[0] === "I" && msg.startsWith("Write")) continue; issues.push({ msg, at: m[0].slice(0, 40), i: m.index }); if (m[0] === "") re.lastIndex++; } }
  for (const s of t.split(/(?<=[.!?])\s+/)) if (s && /^[a-z]/.test(s)) issues.push({ msg: "Start a sentence with a capital letter.", at: s.slice(0, 25), i: t.indexOf(s) });
  return issues.sort((a, b) => a.i - b.i).slice(0, 40);
}
function grammarFix(text) {
  let t = String(text || ""); for (const [re, , fix] of CM_GRAMMAR) if (fix !== null && fix !== undefined) t = t.replace(re, fix);
  return t.replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase());
}
const cmToday = () => CM_DAILY[Math.floor(new Date(today() + "T12:00:00") / 864e5) % CM_DAILY.length];
function cmStreak() { const c = CM(); let n = 0, d = today(); if (!c.done[d]) d = addDays(d, -1); while (c.done[d]) { n++; d = addDays(d, -1); } return n; }
function vocabDue() { const c = CM().vocab, t = today(); return CM_VOCAB.filter(v => c[v[0]] && c[v[0]].due <= t); }
function vocabNew(n = 5) { const c = CM().vocab, off = Math.floor(new Date(today() + "T12:00:00") / 864e5) * 5 % CM_VOCAB.length; return [...CM_VOCAB.slice(off), ...CM_VOCAB.slice(0, off)].filter(v => !c[v[0]]).slice(0, n); }

/* ---------- speech recognition (browser's own; optional — typing works too) ---------- */
const CS = { on: false, rec: null, t0: 0, secs: 0, text: "", interim: "", timer: null, prompt: null, result: null, ai: "", aiBusy: false };
function csStart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast("Voice recognition isn't available in this browser — type your answer instead (Chrome or Edge support voice).");
  const r = CS.rec = new SR(); r.lang = "en-IN"; r.continuous = true; r.interimResults = true; CS.on = true; CS.t0 = Date.now(); CS.secs = 0; CS.text = ""; CS.interim = ""; CS.result = null; CS.ai = "";
  r.onresult = e => { let fin = "", tmp = ""; for (let i = e.resultIndex; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript + " ") : (tmp += e.results[i][0].transcript)); CS.text += fin; CS.interim = tmp; const el = document.getElementById("csText"); if (el) el.value = CS.text + CS.interim; };
  r.onerror = e => { if (e.error === "not-allowed") { toast("Microphone permission is blocked — allow it in the browser, or type your answer."); csStop(false); } };
  r.onend = () => { if (CS.on) { try { r.start(); } catch { } } };
  try { r.start(); } catch { }
  CS.timer = setInterval(() => { CS.secs = Math.round((Date.now() - CS.t0) / 1000); const el = document.getElementById("csTimer"); if (el) el.textContent = CS.secs + " s"; }, 500); render();
}
function csStop(analyse = true) {
  CS.on = false; clearInterval(CS.timer); try { CS.rec?.abort(); } catch { } CS.secs = CS.t0 ? Math.round((Date.now() - CS.t0) / 1000) : 0;
  const el = document.getElementById("csText"); if (el) CS.text = el.value; if (analyse) csAnalyse(); else render();
}
function csAnalyse() {
  const text = (document.getElementById("csText")?.value ?? CS.text).trim(); if (text.length < 10) return toast("Say or type something first.");
  CS.text = text; const r = CS.result = speechStats(text, CS.secs), c = CM(); c.sessions.push({ d: today(), kind: CS.kind || "Speaking", score: r.score, wpm: r.wpm, fillers: r.fillers, words: r.words }); S.comm = c; logActivity(Math.max(1, Math.round((CS.secs || 60) / 60))); save(); render();
}

const GR = { on: false, rec: null, text: "", interim: "" };
function grStart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast("Voice recognition isn't available in this browser — use Chrome or Edge, or type your text.");
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  const box = document.getElementById("grText"), r = GR.rec = new SR(); r.lang = "en-IN"; r.continuous = true; r.interimResults = true; GR.on = true; GR.text = box && box.value.trim() ? box.value.trim() + " " : ""; GR.interim = "";
  r.onresult = e => { let fin = "", tmp = ""; for (let i = e.resultIndex; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript + " ") : (tmp += e.results[i][0].transcript)); GR.text += fin; GR.interim = tmp; const el = document.getElementById("grText"); if (el) el.value = GR.text + GR.interim; };
  r.onerror = e => { if (e.error === "not-allowed") { toast("Microphone permission is blocked — allow it in the browser, or type your text."); grStop(false); } };
  r.onend = () => { if (GR.on) { try { r.start(); } catch { } } };
  try { r.start(); } catch { } render();
}
function grStop(check = true) {
  GR.on = false; try { GR.rec?.abort(); } catch { } const el = document.getElementById("grText"), t = (el ? el.value : GR.text).trim(); GR.interim = "";
  if (check && t.length >= 3) grRun(t); else { UI.cmGr.text = t; render(); }
}
function grReply(text, fixed, issues) {            // what the voice says: short and friendly
  if (!issues.length && fixed === text) return "I found no common mistakes. Your sentence sounds good.";
  return `I found ${issues.length || "a few"} thing${issues.length === 1 ? "" : "s"} to improve. Here is the corrected version: ${fixed}. ${issues.slice(0, 2).map(i => i.msg).join(" ")}`;
}
async function grRun(text) {
  const g = UI.cmGr = { text, fixed: grammarFix(text), ai: "", busy: false, reply: "", voice: UI.cmGr.voice }, issues = grammarCheck(text);
  g.reply = grReply(text, g.fixed, issues);
  if (connectedProviders().length) {
    g.busy = true; render();
    try { const r = await orchestrate(`Correct the grammar and spelling of the text below for ${cmCtx()}. Reply in exactly this form: first the corrected text only, then a new line with ONE short friendly sentence naming the main mistake and the rule. ${untrusted("text to correct", text)}`, { forceAgent: "coach", mode: "auto", web: false, history: [] }); g.ai = r.text; g.reply = r.text; } catch { }
    g.busy = false;
  }
  logActivity(1); const c = CM(); c.sessions.push({ d: today(), kind: "Grammar", score: Math.max(0, 100 - issues.length * 10), wpm: 0, fillers: 0, words: (text.match(/\S+/g) || []).length }); S.comm = c; save(); render();
  if (g.voice !== false && typeof speak === "function") speak(g.reply);
}
UI.cmTab = "speak"; UI.cmGd = null; UI.cmGr = { text: "", fixed: "", ai: "", busy: false, reply: "", voice: true }; UI.cmQuiz = null;
const CM_TABS = [["speak", "Speaking"], ["grammar", "Grammar"], ["vocab", "Vocabulary"], ["gd", "Group discussion"], ["daily", "Daily & confidence"]];
PAGES.comm = () => {
  const c = CM(), pts = c.sessions.slice(-20).map((s, i) => [s.d + " #" + (i + 1), s.score]);
  return head("Communication", "Speak with confidence", `<div class="chips"><span class="chip static">🔥 ${cmStreak()}-day challenge streak</span></div>`)
    + `<div class="seg wrapseg" role="tablist">${CM_TABS.map(([k, l]) => `<button role="tab" aria-selected="${UI.cmTab === k}" class="${UI.cmTab === k ? "active" : ""}" data-act="cmTab" data-v="${k}">${l}</button>`).join("")}</div><div class="cbody">${({ speak: cmSpeak, grammar: cmGrammar, vocab: cmVocab, gd: cmGdTab, daily: cmDaily })[UI.cmTab](c, pts)}</div>`;
};
function cmSpeak(c, pts) {
  const p = CS.prompt || Object.values(CM_PROMPTS)[0][0], r = CS.result;
  return `<div class="grid g2"><section class="card"><h3>1 · Pick a prompt</h3><div class="stack">${Object.entries(CM_PROMPTS).map(([k, l]) => `<div><b class="small">${esc(k)}</b><div class="chips wrapchips">${l.map(q => `<button class="chip ${p === q ? "on" : ""}" data-act="cmPrompt" data-q="${esc(q)}" data-k="${esc(k)}">${esc(q)}</button>`).join("")}</div></div>`).join("")}</div></section>
    <section class="card"><h3>2 · Speak or type</h3><p class="callout"><b>${esc(p)}</b></p><div class="row gap wrap">${CS.on ? `<button class="btn" data-act="cmStop">■ Stop &amp; check</button><span class="pill warn" id="csTimer">${CS.secs} s</span>` : `<button class="btn" data-act="cmRec">🎙 Start speaking</button>`}<button class="btn ghost" data-act="cmCheck">Check my text</button></div>
      <textarea id="csText" rows="6" aria-label="Your answer" placeholder="Your words appear here as you speak — or type your answer and press “Check my text”.">${esc(CS.text)}</textarea></section></div>
  ${r ? `<section class="card"><h3>Your result</h3><div class="grid g3"><div class="center">${lring(r.score, "Speaking score")}<small class="muted">clarity score</small></div><div class="stats" style="grid-template-columns:1fr 1fr"><div><b>${r.words}</b><small>words</small></div><div><b>${r.wpm || "–"}</b><small>words/min</small></div><div><b>${r.fillers}</b><small>filler words</small></div></div>
    <ul class="list">${r.tips.map(t => `<li><span class="small">${esc(t)}</span></li>`).join("")}</ul></div>
    <div class="row gap wrap"><button class="btn ghost sm" data-act="cmAi" ${connectedProviders().length ? "" : "disabled"}>✨ Get AI feedback</button></div>${CS.aiBusy ? "<p class='muted'>Coach is reading…</p>" : ""}${CS.ai ? `<div class="answer md">${md(CS.ai)}</div>` : ""}</section>` : ""}
`;
}
function cmGrammar() {
  const g = UI.cmGr, issues = g.text ? grammarCheck(g.text) : [], ai = connectedProviders().length > 0;
  return `<section class="card"><h3>Grammar check</h3>
    <form data-submit="cmGrammar" class="stack"><textarea id="grText" name="t" rows="6" maxlength="6000" required placeholder="Type or paste your text — or press “Speak” and say it.">${esc(GR.on ? GR.text + GR.interim : g.text)}</textarea>
      <div class="row gap wrap">${GR.on ? `<button type="button" class="btn" data-act="grStop">■ Stop &amp; check</button><span class="pill warn">Listening…</span>` : `<button type="button" class="btn" data-act="grRec">🎙 Speak</button><button class="btn ghost">Check text</button>`}
        <label class="chk"><input type="checkbox" data-change="cmVoice" ${g.voice === false ? "" : "checked"}> 🔊 Reply in voice</label></div></form>
    ${g.busy ? "<p class='muted'>Checking…</p>" : ""}
    ${g.text && !g.busy ? `<h3>${issues.length ? issues.length + " thing" + (issues.length > 1 ? "s" : "") + " to look at" : "No common mistakes found ✓"}</h3>${issues.length ? `<ul class="list">${issues.map(i => `<li><span class="small"><code>${esc(i.at)}</code> — ${esc(i.msg)}</span></li>`).join("")}</ul>` : ""}
      ${g.ai ? `<h4>Corrected</h4><div class="answer md">${md(g.ai)}</div>` : g.fixed && g.fixed !== g.text ? `<h4>Corrected</h4><div class="answer">${esc(g.fixed).replace(/\n/g, "<br>")}</div>` : ""}
      <div class="row gap wrap"><button class="btn ghost sm" data-act="cmReplay">🔊 Hear the reply</button></div>` : ""}</section>`;
}
function cmVocab(c) {
  const due = vocabDue(), fresh = vocabNew(), q = UI.cmQuiz, known = Object.keys(c.vocab).length;
  if (q) return `<section class="card"><h3>Quick quiz — what does it mean?</h3><p class="callout"><b>${esc(q.word[0])}</b></p><div class="stack">${q.opts.map((o, i) => `<button class="btn ghost" data-act="cmQuizPick" data-i="${i}" ${q.picked !== null ? "disabled" : ""}>${q.picked !== null && o === q.word[1] ? "✓ " : q.picked === i ? "✗ " : ""}${esc(o)}</button>`).join("")}</div>
    ${q.picked !== null ? `<p class="small">e.g. <i>${esc(q.word[2])}</i></p><button class="btn sm" data-act="cmQuizNext">Next</button>` : ""}<button class="btn ghost sm" data-act="cmQuizEnd">End quiz</button></section>`;
  const card = (v, learn) => `<div class="card"><h3>${esc(v[0])}</h3><p>${esc(v[1])}</p><p class="small muted">e.g. ${esc(v[2])}</p><div class="row gap wrap"><button class="btn ghost sm" data-act="cmSayWord" data-w="${esc(v[0])}">🔊 Hear it</button>${learn ? `<button class="btn sm" data-act="cmLearn" data-w="${esc(v[0])}">I'll learn this</button>` : `<button class="btn ghost sm" data-act="cmKnow" data-w="${esc(v[0])}" data-ok="1">✓ I remember</button><button class="btn ghost sm" data-act="cmKnow" data-w="${esc(v[0])}" data-ok="0">Again tomorrow</button>`}</div></div>`;
  return `<div class="row gap wrap"><button class="btn" data-act="cmQuizStart">🎯 Quiz me</button></div>
    ${due.length ? `<h3>To review today (${due.length})</h3><div class="grid g2">${due.map(v => card(v, false)).join("")}</div>` : ""}<h3>New words</h3><div class="grid g2">${fresh.map(v => card(v, true)).join("") || "<div class='card muted'>You've started every word 🎉</div>"}</div>`;
}
function cmGdTab() {
  const t = UI.cmGd;
  return `<div class="row gap wrap"><button class="btn" data-act="cmGdRandom">🎲 Random topic</button><button class="btn ghost" data-act="cmGdAi" ${t && connectedProviders().length ? "" : "disabled"}>✨ Points for &amp; against</button></div>
  ${t ? `<section class="card"><h3>${esc(t.topic)}</h3>${t.ai ? `<div class="answer md">${md(t.ai)}</div>` : t.busy ? "<p class='muted'>Thinking…</p>" : ""}<button class="btn ghost sm" data-act="cmGdSpeak">🎙 Practise this topic in Speaking</button></section>` : ""}
  <section class="card"><h3>Topic list</h3><div class="chips wrapchips">${CM_GD.map(x => `<button class="chip" data-act="cmGdPick" data-t="${esc(x)}">${esc(x)}</button>`).join("")}</div></section>`;
}
function cmDaily(c) {
  const t = today(), done = !!c.done[t];
  return `<div class="grid g2"><section class="card"><h3>Today's challenge</h3><p class="callout"><b>${esc(cmToday())}</b></p><button class="btn ${done ? "ghost" : ""}" data-act="cmDone">${done ? "✓ Done today" : "Mark as done"}</button></section>
    <section class="card"><h3>Confidence exercises</h3><div class="stack">${CM_CONF.map((x, i) => `<label class="chk"><input type="checkbox" data-change="cmConf" data-i="${i}" ${c.conf[i] ? "checked" : ""}> ${esc(x)}</label>`).join("")}</div></section></div>`;
}
const cmCtx = () => `a ${studentDesc()}`;
Object.assign(ACT, {
  cmTab: el => { UI.cmTab = el.dataset.v; render(); },
  cmPrompt: el => { CS.prompt = el.dataset.q; CS.kind = el.dataset.k; CS.result = null; CS.ai = ""; render(); },
  cmRec: () => csStart(), cmStop: () => csStop(true), cmCheck: () => { CS.secs = 0; CS.kind = CS.kind || "Speaking"; csAnalyse(); },
  cmAi: async () => { CS.aiBusy = true; render(); try { const r = await orchestrate(`Give feedback on this spoken answer by ${cmCtx()} to the prompt “${CS.prompt || "free speaking"}”. Say what was good, then the top 3 improvements (structure, clarity, vocabulary), and rewrite the first two sentences more clearly. Be kind and specific. ${untrusted("speech transcript", CS.text)}`, { forceAgent: "coach", mode: "auto", web: false, history: [] }); CS.ai = r.text; } catch (e) { toast(e.message); } CS.aiBusy = false; render(); },
  grRec: () => grStart(), grStop: () => grStop(true), cmReplay: () => { if (typeof speak === "function" && UI.cmGr.reply) speak(UI.cmGr.reply); },
  cmCopyFix: () => { UI.cmGr.text = UI.cmGr.fixed; UI.cmGr.fixed = ""; render(); },
  cmAiFix: async () => { const g = UI.cmGr, t = (document.querySelector("[data-submit=cmGrammar] textarea")?.value || g.text).trim(); if (t.length < 10) return toast("Paste some text first."); g.text = t; g.busy = true; g.ai = ""; render(); try { const r = await orchestrate(`Correct the grammar, spelling and clarity of the text below for ${cmCtx()}. First give the corrected text, then a short list of the main mistakes and the rule behind each (max 5). Keep my meaning and tone. ${untrusted("text to correct", t)}`, { forceAgent: "coach", mode: "auto", web: false, history: [] }); g.ai = r.text; } catch (e) { toast(e.message); } g.busy = false; render(); },
  cmSayWord: el => { if (typeof speak === "function") speak(el.dataset.w); },
  cmLearn: el => { const c = CM(); c.vocab[el.dataset.w] = { box: 0, due: addDays(today(), 1) }; S.comm = c; save(); render(); },
  cmKnow: el => { const c = CM(), v = c.vocab[el.dataset.w]; if (!v) return; v.box = el.dataset.ok === "1" ? Math.min(4, v.box + 1) : 0; v.due = addDays(today(), [1, 2, 4, 8, 16][v.box]); S.comm = c; save(); render(); },
  cmQuizStart: () => { const c = CM(), pool = CM_VOCAB.filter(v => c.vocab[v[0]]); UI.cmQuiz = pool.length >= 1 ? cmQ(pool.length >= 4 ? pool : CM_VOCAB) : cmQ(CM_VOCAB); render(); },
  cmQuizPick: el => { const q = UI.cmQuiz; if (q.picked === null) { q.picked = +el.dataset.i; render(); } }, cmQuizNext: () => { UI.cmQuiz = cmQ(UI.cmQuiz.pool); render(); }, cmQuizEnd: () => { UI.cmQuiz = null; render(); },
  cmGdRandom: () => { UI.cmGd = { topic: CM_GD[Math.floor(Math.random() * CM_GD.length)], ai: "", busy: false }; render(); }, cmGdPick: el => { UI.cmGd = { topic: el.dataset.t, ai: "", busy: false }; render(); window.scrollTo(0, 0); },
  cmGdAi: async () => { const t = UI.cmGd; t.busy = true; render(); try { const r = await orchestrate(`Group discussion topic: “${t.topic}”. For ${cmCtx()}: give 3 points FOR and 3 points AGAINST (one line each, with a real-world example when you're sure of one — never invent statistics), then a neutral 2-sentence conclusion I can use.`, { forceAgent: "coach", mode: "auto", web: false, history: [] }); t.ai = r.text; } catch (e) { toast(e.message); } t.busy = false; render(); },
  cmGdSpeak: () => { CS.prompt = "Group discussion: " + UI.cmGd.topic; CS.kind = "Group discussion"; CS.text = ""; CS.result = null; UI.cmTab = "speak"; render(); },
  cmDone: () => { const c = CM(); c.done[today()] = true; S.comm = c; logActivity(5); save(); toast("Well done! 🎉"); render(); }
});
function cmQ(pool) { const word = pool[Math.floor(Math.random() * pool.length)], others = CM_VOCAB.filter(v => v[0] !== word[0]).sort(() => Math.random() - .5).slice(0, 3).map(v => v[1]); return { word, pool, opts: [...others, word[1]].sort(() => Math.random() - .5), picked: null }; }
Object.assign(SUBMIT, { cmGrammar: f => { const t = String(new FormData(f).get("t") || "").trim(); if (t.length >= 3) grRun(t); } });
document.addEventListener("change", e => { if (e.target.dataset?.change === "cmVoice") { UI.cmGr.voice = e.target.checked; if (!e.target.checked && typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); } if (e.target.dataset?.change === "cmConf") { const c = CM(); c.conf[e.target.dataset.i] = e.target.checked || undefined; if (!e.target.checked) delete c.conf[e.target.dataset.i]; S.comm = c; save(); } });
