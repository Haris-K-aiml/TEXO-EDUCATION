const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = () => make("2026-11-30T10:00:00", { profile }, { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true, account: true, classes: true, weekly: true, privacy: true });
test("privacy notice: draft label, placeholders, honest about under-18 consent and third parties", () => {
  const { run } = mk(); const h = run("PAGES.privacy()");
  assert.match(h, /Draft — not yet reviewed by a lawyer/); assert.match(h, /haris2008sece@gmail.com/); assert.ok(!/\[your contact email\]/.test(h));
  assert.match(h, /TEXO does not check the parent/); assert.match(h, /Verification codes/); assert.match(h, /never leaves your device/); assert.match(h, /Google Gemini, Groq, OpenRouter/);
  assert.ok(!/parent or guardian must agree/.test(h));
});
test("privacy notice is linked from Settings and no unescaped text appears", () => {
  const { run } = mk(); assert.match(run("PAGES.settings()"), /#\/privacy/);
  assert.ok(!/<script/.test(run("PAGES.privacy()")));
});
