/* Loads TEXO's browser code into a sandbox (no browser needed) for the automated tests.
 * make(nowIso, savedState, { fetch, features }) → { run(code), log, ctx } */
const vm = require("vm"), fs = require("fs"), path = require("path");
const APP = path.join(__dirname, "..");

function make(nowIso = "2026-11-30T10:00:00", store = null, opts = {}) {
  const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, innerHTML: "", textContent: "",
    style: {}, value: "", dataset: {}, querySelector() { return el(); }, querySelectorAll() { return []; }, focus() {} });
  const ls = { _d: store ? { texo_v1: typeof store === "string" ? store : JSON.stringify(store) } : {},
    getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
  const log = { toasts: [], fired: [] };
  const ctx = {
    console, localStorage: ls, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    location: { protocol: "http:", hash: "", hostname: "localhost", href: "http://localhost:8765/" }, URL, Blob: class {},
    fetch: opts.fetch || (async () => { throw new Error("no network in tests"); }),
    document: { createElement: () => el(), querySelector: () => el(), querySelectorAll: () => [], addEventListener() {}, body: el(), title: "", documentElement: { dataset: {} }, activeElement: null },
    window: { addEventListener() {}, scrollTo() {} }, navigator: {}, confirm: () => true, prompt: () => null,
    __now: new Date(nowIso).getTime(), __log: log
  };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  // freeze "now" so date-based tests are repeatable
  vm.runInContext("const _D = Date; class FD extends _D { constructor(...a) { if (!a.length) super(globalThis.__now); else super(...a); } static now() { return globalThis.__now; } }; globalThis.Date = FD;", ctx);
  for (const f of ["data.js", "agents.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(APP, f), "utf8"), ctx, { filename: f });
  if (opts.features) {
    const src = fs.readFileSync(path.join(APP, "features.js"), "utf8").replace(/\/\* ---------- start ---------- \*\/[\s\S]*$/, "");
    vm.runInContext(src, ctx, { filename: "features.js" });
  }
  if (opts.life) vm.runInContext(fs.readFileSync(path.join(APP, "life.js"), "utf8"), ctx, { filename: "life.js" });
  if (opts.community) vm.runInContext(fs.readFileSync(path.join(APP, "community.js"), "utf8"), ctx, { filename: "community.js" });
  if (opts.scholar) vm.runInContext(fs.readFileSync(path.join(APP, "scholar.js"), "utf8"), ctx, { filename: "scholar.js" });
  if (opts.intern) vm.runInContext(fs.readFileSync(path.join(APP, "intern.js"), "utf8"), ctx, { filename: "intern.js" });
  if (opts.media) vm.runInContext(fs.readFileSync(path.join(APP, "media.js"), "utf8"), ctx, { filename: "media.js" });
  if (opts.skills) vm.runInContext(fs.readFileSync(path.join(APP, "skills.js"), "utf8"), ctx, { filename: "skills.js" });
  if (opts.comm) vm.runInContext(fs.readFileSync(path.join(APP, "comm.js"), "utf8"), ctx, { filename: "comm.js" });
  if (opts.hub) vm.runInContext(fs.readFileSync(path.join(APP, "hub.js"), "utf8"), ctx, { filename: "hub.js" });
  if (opts.account) vm.runInContext(fs.readFileSync(path.join(APP, "account.js"), "utf8"), ctx, { filename: "account.js" });
  if (opts.admin) vm.runInContext(fs.readFileSync(path.join(APP, "admin.js"), "utf8"), ctx, { filename: "admin.js" });
  if (opts.classes) vm.runInContext(fs.readFileSync(path.join(APP, "classes.js"), "utf8"), ctx, { filename: "classes.js" });
  if (opts.weekly) vm.runInContext(fs.readFileSync(path.join(APP, "weekly.js"), "utf8"), ctx, { filename: "weekly.js" });
  if (opts.privacy) vm.runInContext(fs.readFileSync(path.join(APP, "privacy.js"), "utf8"), ctx, { filename: "privacy.js" });
  vm.runInContext("toast = m => __log.toasts.push(m);", ctx);
  return { ctx, log, run: code => vm.runInContext(code, ctx) };
}

/* Fake AI providers: behaviour = { gemini: "text" | {status} | "", groq: ..., ... } */
function fakeAI(behaviour, calls = []) {
  return async (url, opt = {}) => {
    const u = String(url);
    const prov = u.includes("generativelanguage") ? "gemini" : (u.match(/api\/llm\/(\w+)/) || [])[1];
    const body = opt.body ? JSON.parse(opt.body) : {};
    calls.push({ prov, url: u, body });
    const res = (status, json) => ({ ok: status === 200, status, json: async () => json });
    if (u.endsWith("/models")) return res(200, { data: [{ id: "llama-3.3-70b-versatile" }, { id: "meta-llama/llama-3.3-70b-instruct:free" }, { id: "llava:latest" }, { id: "llama3.2:latest" }] });
    const b = behaviour[prov];
    if (b && typeof b === "object") return res(b.status, { error: { message: b.message || "simulated" } });
    const sys = body.messages?.[0]?.content || body.systemInstruction?.parts?.[0]?.text || "";
    const text = /council chair/.test(sys) ? (behaviour.chair ?? "MERGED") : (b ?? `${prov} answer`);
    return prov === "gemini" ? res(200, { candidates: [{ content: { parts: [{ text }] } }] }) : res(200, { choices: [{ message: { content: text } }] });
  };
}
module.exports = { make, fakeAI };
