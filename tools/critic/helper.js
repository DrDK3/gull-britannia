/* eslint-disable @typescript-eslint/no-unused-expressions -- page source, read as text by mk.cjs and evaluated in the page: its last expression is the value */
const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 until(src, max) { g.frozen = true; const f = new Function('g','m','return (' + src + ');'); let n = 0; while (n < max*60 && !f(g, g.mission)) { g.step(1/60); n++; } return { ok: !!f(g, g.mission), t: n/60 }; },
 hud() { const q = (s) => [...document.querySelectorAll(s)].map(e => e.innerText.trim()).join(' | '); return { gate: g.state.gate, screen: g.state.screen, prompt: q('[data-hud="prompt"]'), radio: q('[data-hud="radio"]'), orders: q('[data-hud="orders"]'), toast: q('.gb-toast') }; },
 face() { const m = g.mission; const t = m.currentTarget(); m.gull.yaw = Math.atan2(t.e - m.gull.pos.e, t.n - m.gull.pos.n); return true; }
}; 'ok'
