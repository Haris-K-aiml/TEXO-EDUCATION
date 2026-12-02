/* TEXO – "Your week" summary. Calculated on this device from the student's own activity. Friendly, never a ranking, never punishes a quiet week. */

function weekSummary(endDay = today()) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(endDay, -i)), inWeek = d => days.includes(d);
  const tasks = S.tasks.filter(t => t.done && inWeek(t.date)).length;
  const minutes = days.reduce((a, d) => a + (S.activity[d] || 0), 0);
  const active = days.filter(d => (S.activity[d] || 0) > 0).length;
  const quizzes = S.interviews.filter(i => inWeek(i.date)).length;
  const avgQuiz = quizzes ? Math.round(S.interviews.filter(i => inWeek(i.date)).reduce((a, i) => a + i.score, 0) / quizzes) : null;
  const badges = Object.entries(L().badges || {}).filter(([, d]) => inWeek(d)).map(([id]) => BADGES.find(b => b[0] === id)).filter(Boolean);
  const change = typeof trend === "function" ? trend(7) : null;
  const cats = lifeScore().cats.slice().sort((a, b) => a[1] - b[1]);
  return { days, tasks, minutes, hours: Math.round(minutes / 6) / 10, active, quizzes, avgQuiz, badges, change, weakest: cats[0] };
}
function weekText(w) {
  const lines = [`My TEXO week: ${w.active}/7 days active · ${w.hours} h studied · ${w.tasks} task${w.tasks === 1 ? "" : "s"} done`];
  if (w.quizzes) lines.push(`${w.quizzes} practice quiz${w.quizzes === 1 ? "" : "zes"} (average ${w.avgQuiz}%)`);
  if (w.badges.length) lines.push(`New badge${w.badges.length > 1 ? "s" : ""}: ${w.badges.map(b => b[2]).join(", ")} 🏅`);
  return lines.join("\n");
}
function weekCard(w) {
  const msg = w.active === 0 ? "A quiet week is fine. Pick one small thing for today — even 10 minutes counts."
    : w.active >= 5 ? "Great consistency this week. Keep the rhythm going."
    : w.active >= 3 ? "Good progress. Aim for one more active day next week." : "A good start. Try to add one more active day next week.";
  const tip = w.weakest && w.weakest[1] < 60 ? `Next focus: ${w.weakest[0]} (${w.weakest[1]}). ${w.weakest[2]}.` : "";
  return `<section class="card weekcard"><div class="row between wrap"><h3>📅 Your week</h3><button class="btn ghost sm" data-act="weekCopy">Copy summary</button></div>
    <div class="stats weekstats"><div><b>${w.active}/7</b><small>active days</small></div><div><b>${w.hours} h</b><small>studied</small></div><div><b>${w.tasks}</b><small>tasks done</small></div><div><b>${w.quizzes}</b><small>quizzes${w.avgQuiz !== null ? ` · ${w.avgQuiz}%` : ""}</small></div></div>
    <p>${esc(msg)}</p>${w.change !== null ? `<p class="small muted">Life Score ${w.change >= 0 ? "up" : "down"} ${Math.abs(w.change)} points compared with last week.</p>` : ""}
    ${w.badges.length ? `<p class="small">🏅 New: ${w.badges.map(b => esc(b[2])).join(", ")}</p>` : ""}${tip ? `<p class="small muted">${esc(tip)}</p>` : ""}</section>`;
}
ACT.weekCopy = () => { const text = weekText(weekSummary()); navigator.clipboard?.writeText(text).then(() => toast("Summary copied ✓"), () => toast(text.split("\n")[0])); };
const _dashWeek = PAGES.dashboard;
PAGES.dashboard = () => {
  const h = _dashWeek(); if (!S.profile.name) return h;
  const w = weekSummary(), card = weekCard(w);
  return h.includes('<div class="grid g3">') ? h.replace('<div class="grid g3">', () => card + '<div class="grid g3">') : h + card;
};
