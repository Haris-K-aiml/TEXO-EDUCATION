/* TEXO – Privacy notice page (#/privacy). A DRAFT until a lawyer has reviewed it: fill the placeholders in [brackets] first. */

const PRIVACY_DRAFT_DATE = "2026-12-02";
const PRIVACY_OPERATOR = "Haris";
const PRIVACY_CONTACT = "haris2008sece@gmail.com";

PAGES.privacy = () => `${head("Privacy", "Privacy notice", "")}
  <div class="callout"><b>Draft — not yet reviewed by a lawyer.</b> Last updated ${PRIVACY_DRAFT_DATE}. Please read it carefully; it explains what TEXO stores and why.</div>

  <section class="card"><h3>1. Who runs TEXO</h3>
    <p>TEXO is run by ${esc(PRIVACY_OPERATOR)}. To ask about your data, contact ${esc(PRIVACY_CONTACT)}.</p></section>

  <section class="card"><h3>2. What stays on your device</h3>
    <p>Your study data is saved in your browser on this device: your profile, exams and plan, notes, syllabus files, flashcards, quiz results, chats with the AI, your journal, and your settings. <b>This never leaves your device</b> unless you turn on cloud backup, or use an AI feature that sends a question to an AI service (see section 4). API keys you enter are kept on this device and are never uploaded to TEXO.</p>
    <p>Clearing your browser's site data, or using <b>Settings → Erase all data on this device</b>, removes it.</p></section>

  <section class="card"><h3>3. What is stored on the TEXO server</h3>
    <p>Only if you create a TEXO account (Settings → Account) or use the Community, classes or cloud backup:</p>
    <ul class="list">
      <li><b>Account:</b> your ID, display name, your email address and phone number (used to send your verification codes and to keep one account per person), a password stored only as a salted hash, your date of birth <i>only</i> to work out whether you are under 18 (the date itself is not kept), the college or school you enter, course, skills, interests, bio, and who may message you.</li>
      <li><b>Verification codes:</b> a 6-digit code is sent by email and by SMS. Codes are stored only as one-way hashes and expire after 10 minutes. After five wrong attempts the sign-up must be started again.</li>
      <li><b>Community:</b> posts, comments, messages, group chats, friend requests and your friends list. Anyone signed in can see your public profile details.</li>
      <li><b>Classes:</b> if you join a class, your teacher sees only the four progress numbers you choose to share. You can stop sharing at any time.</li>
      <li><b>Cloud backup:</b> a copy of your study data, sent only when you press Back up or when automatic backup is on for a paid or trial plan. API keys are never included.</li>
      <li><b>Plan and usage:</b> your plan, trial dates and a daily count of AI messages, so limits can be applied.</li>
    </ul>
    <p>Moderators can see reported posts and messages, and student accounts with their college and post count. They use this only to keep the Community safe.</p></section>

  <section class="card"><h3>4. Third parties</h3>
    <ul class="list">
      <li><b>Email and SMS providers:</b> your email address and phone number are sent to the provider that delivers your verification codes.</li>
      <li><b>AI services (Google Gemini, Groq, OpenRouter):</b> when you use an AI feature, your question and any file you attach (such as a photo or a syllabus) is sent to the AI service you chose. If you use your own key, the request goes straight from your browser to that service. If you use TEXO's managed AI, it goes through the TEXO server to the AI provider, and your name is not sent.</li>
      <li><b>Picture maker:</b> your description is sent to a free online picture service through the TEXO server. Do not put personal details in it.</li>
      <li><b>Search and video links:</b> opening these links takes you to those websites, which have their own privacy policies.</li>
    </ul>
    <p>AI services may keep what you send. Do not share passwords, OTPs, bank details, ID numbers or other personal details in AI chats or the Community.</p></section>

  <section class="card"><h3>5. Students under 18</h3>
    <p>TEXO is used by school students. If your date of birth shows you are under 18, your account can read but cannot post, chat, join groups or classes, or send friend requests until a parent or guardian confirms in the app. The parent or guardian gives their name, relationship and a contact number, and ticks an agreement box. <b>This confirmation is recorded as the parent's agreement; TEXO does not check the parent's identity.</b> Please ask a parent or teacher to help you with this step.</p></section>

  <section class="card"><h3>6. Your choices and rights</h3>
    <ul class="list">
      <li><b>See your community data:</b> Settings → Account → Download my community data.</li>
      <li><b>Stop sharing progress:</b> open Classes and turn off sharing.</li>
      <li><b>Delete your account and community data:</b> Settings → Account → Delete community account. This removes your posts, comments and messages.</li>
      <li><b>Delete data on this device:</b> Settings → Erase all data on this device.</li>
      <li><b>Other requests</b> (correction, copy of your data, questions): contact ${esc(PRIVACY_CONTACT)}.</li>
    </ul></section>

  <section class="card"><h3>7. Keeping data safe</h3>
    <p>Passwords and verification codes are stored only as salted or one-way hashes. Keys and sessions are kept private, and the moderator tools are open only to the server computer. No system is perfectly secure, so please use a strong password and do not reuse one from another site.</p></section>

  <section class="card"><h3>8. Changes to this notice</h3>
    <p>If this notice changes, the date at the top changes and the main changes are described in the app before they take effect.</p>
    <a class="btn ghost sm" href="#/settings">← Back to Settings</a></section>`;

/* a link to the notice from Settings */
const _settingsPriv = PAGES.settings;
PAGES.settings = () => {
  const h = _settingsPriv();
  const card = `<section class="card privacylink"><h3>Privacy</h3><p class="small muted">What TEXO stores, what leaves your device, and your rights.</p><a class="btn ghost sm" href="#/privacy">Read the privacy notice</a></section>`;
  const i = h.lastIndexOf("</div>");
  return i > 0 ? h.slice(0, i) + card + h.slice(i) : h + card;
};
