// The visualiser: the C program (in WebAssembly) produces the moves; the page
// replays them on two stacks drawn as bars, with play, step, speed and scrub.
import { runC, Stacks, shuffled, OPS } from "./stacksort";
import { WASM_BASE64 } from "./wasm.gen";

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const mod = new WebAssembly.Module(Uint8Array.from(atob(WASM_BASE64), (c) => c.charCodeAt(0)));

const canvas = $<HTMLCanvasElement>("canvas"), ctx = canvas.getContext("2d")!;
const sizeSel = $<HTMLSelectElement>("#size"), numsIn = $<HTMLInputElement>("#nums");
const play = $<HTMLButtonElement>("[data-play]"), scrub = $<HTMLInputElement>("#scrub"), speed = $<HTMLInputElement>("#speed");
const stat = $<HTMLElement>("[data-stat]"), errEl = $<HTMLElement>("[data-error]"), opsEl = $<HTMLElement>("[data-ops]");

let input: number[] = [], ops: string[] = [], step = 0, playing = false, stacks = new Stacks([]), seed = 1;
let finalOk = false;

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

function load(values: number[]) {
  input = values;
  const r = runC(mod, values.map(String));
  errEl.hidden = !r.error;
  errEl.textContent = r.error ? `the program printed "${r.error}" (exit ${r.code})` : "";
  ops = r.error ? [] : r.ops;
  const check = new Stacks(values);
  for (const op of ops) check.apply(op);
  finalOk = !r.error && check.sorted();
  scrub.max = String(ops.length);
  stacks = new Stacks(values); step = 0;
  seek(0);
  const counts = Object.fromEntries(OPS.map((o) => [o, 0]));
  for (const o of ops) counts[o]++;
  opsEl.replaceChildren(...OPS.filter((o) => counts[o]).map((o) => { const s = document.createElement("span"); s.textContent = `${o} ${counts[o]}`; return s; }));
  history.replaceState(null, "", values.length <= 12 ? `#nums=${values.join(",")}` : `#n=${values.length}&seed=${seed}`);
}

function seek(to: number) {
  to = Math.max(0, Math.min(ops.length, to));
  if (to < step) { stacks = new Stacks(input); step = 0; }
  while (step < to) stacks.apply(ops[step++]);
  scrub.value = String(step);
  draw();
}

function draw() {
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const n = input.length || 1, gap = 12, col = (w - gap) / 2, row = h / n;
  const sorted = [...input].sort((x, y) => x - y), rank = new Map(sorted.map((v, i) => [v, i]));
  const accent = css("--accent"), faint = css("--border"), fg = css("--fg");
  const drawStack = (s: number[], x0: number, label: string) => {
    ctx.fillStyle = faint; ctx.fillRect(x0, 0, 1, h);
    s.forEach((v, i) => {
      const r = rank.get(v)! / Math.max(1, n - 1);
      ctx.globalAlpha = 0.35 + 0.65 * r;
      ctx.fillStyle = accent;
      ctx.fillRect(x0 + 1, i * row + (row > 3 ? 0.5 : 0), Math.max(2, (col - 2) * (0.08 + 0.92 * r)), Math.max(1, row - (row > 3 ? 1 : 0)));
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg; ctx.font = "12px JetBrains Mono, ui-monospace, monospace"; ctx.textAlign = "right";
    ctx.fillText(label, x0 + col - 4, h - 6);
  };
  drawStack(stacks.a, 0, `a · ${stacks.a.length}`);
  drawStack(stacks.b, col + gap, `b · ${stacks.b.length}`);
  const done = step === ops.length;
  stat.textContent = `${step} / ${ops.length} moves${step ? ` · last ${ops[step - 1]}` : ""}${done ? (finalOk ? " · sorted ✓" : " · not sorted ✗") : ""}`;
  stat.dataset.sorted = String(done && finalOk);
}

let last = 0, carry = 0;
function frame(t: number) {
  if (playing) {
    const perSec = 2 ** Number(speed.value); // 2^speed moves per second
    carry += ((t - (last || t)) / 1000) * perSec;
    const k = Math.floor(carry);
    if (k) { carry -= k; seek(step + k); }
    if (step >= ops.length) setPlaying(false);
  }
  last = t;
  requestAnimationFrame(frame);
}
function setPlaying(on: boolean) {
  if (on && step >= ops.length) seek(0);
  playing = on; carry = 0; last = 0;
  play.textContent = on ? "Pause" : "Play";
  play.setAttribute("aria-pressed", String(on));
}

function newRandom() {
  seed = (Math.random() * 2 ** 31) | 0;
  numsIn.value = "";
  load(shuffled(Number(sizeSel.value), seed));
}

play.addEventListener("click", () => setPlaying(!playing));
$("[data-step]").addEventListener("click", () => { setPlaying(false); seek(step + 1); });
$("[data-back]").addEventListener("click", () => { setPlaying(false); seek(step - 1); });
$("[data-shuffle]").addEventListener("click", () => { newRandom(); setPlaying(true); });
scrub.addEventListener("input", () => { setPlaying(false); seek(Number(scrub.value)); });
sizeSel.addEventListener("change", () => { newRandom(); setPlaying(true); });
$<HTMLFormElement>("#own").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = numsIn.value.trim().split(/[\s,]+/).filter(Boolean);
  const r = v.map(Number);
  if (v.length && r.every(Number.isFinite)) { load(r); setPlaying(true); }
  else { const res = runC(mod, v); errEl.hidden = false; errEl.textContent = `the program printed "${res.error || "nothing"}" (exit ${res.code})`; }
});
$("[data-share]").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); $("[data-share]").textContent = "Link copied"; }
  catch { $("[data-share]").textContent = "Link in address bar"; }
  setTimeout(() => { $("[data-share]").textContent = "Share"; }, 2000);
});
addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement).tagName === "INPUT" && (e.target as HTMLInputElement).type !== "range") return;
  if (e.key === " ") { e.preventDefault(); setPlaying(!playing); }
  else if (e.key === "ArrowRight") { setPlaying(false); seek(step + 1); }
  else if (e.key === "ArrowLeft") { setPlaying(false); seek(step - 1); }
  else if (e.key === "r") { newRandom(); setPlaying(true); }
});
new ResizeObserver(draw).observe(canvas);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);

const hash = new URLSearchParams(location.hash.slice(1));
if (hash.get("nums")) { numsIn.value = hash.get("nums")!.replaceAll(",", " "); load(hash.get("nums")!.split(",").map(Number)); }
else {
  const n = Number(hash.get("n")) || 100;
  if ([...sizeSel.options].some((o) => o.value === String(n))) sizeSel.value = String(n);
  seed = Number(hash.get("seed")) || 42;
  load(shuffled(Number(sizeSel.value), seed));
}
setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
requestAnimationFrame(frame);
(globalThis as { stacksort?: unknown }).stacksort = { runC: (a: string[]) => runC(mod, a), get ops() { return ops; }, get step() { return step; }, seek };
document.body.dataset.ready = "true";
