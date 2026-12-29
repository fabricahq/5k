// Pages come finished from the server. This keeps them current, hands each section's frame the code it asks for, and
// sends the few requests that change something.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let toastTimer;
function toast(text) {
  if (!text) return;
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), Math.max(2600, text.length * 60));
}

async function post(url, body = {}) {
  const r = await fetch(url, { method: "POST", headers: { "X-5k": "1", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const answer = await r.json().catch(() => ({ ok: false, message: "5k-pr-review did not answer." }));
  if (!answer.ok) throw new Error(answer.message);
  return answer;
}

// The section's frame. It has an origin of its own and no network, so everything it knows arrives here.
const review = location.pathname.startsWith("/r/") ? location.pathname.split("/")[2] : "";
let showing = "draft";

function frame() {
  const f = $("#view");
  if (!f) return;
  const { src, draft } = f.dataset;
  const want = (showing === "draft" && draft) || src || draft;
  if (want && f.getAttribute("src") !== want) f.setAttribute("src", want);
  $("#stage")?.classList.toggle("drafted", !!draft && want === draft);
  for (const b of $$("[data-show]")) b.setAttribute("aria-pressed", String(draft ? (want === draft) === (b.dataset.show === "draft") : false));
}

const asks = {
  code: async ({ file, from, to, side }) => (await fetch(`/api/code/${review}?${new URLSearchParams({ path: file, from: from ?? 1, to: to ?? "", side: side ?? "" })}`)).json(),
  diff: async ({ file, was }) => ({ text: await (await fetch(`/api/diff/${review}?${new URLSearchParams({ path: file, was: was ?? "" })}`)).text() }),
};
addEventListener("message", async (e) => {
  const f = $("#view");
  if (!f || e.source !== f.contentWindow || typeof e.data !== "object" || !e.data) return;
  const m = e.data;
  if (m.ask && Object.hasOwn(asks, m.ask) && review) {
    let answer;
    try { answer = await asks[m.ask](m); } catch { answer = { ok: false, message: "The code could not be read." }; }
    f.contentWindow?.postMessage({ id: m.id, answer }, "*");
  } else if (m.open && /^[\w.-]+$/.test(m.open) && review) location.href = `/r/${review}/${m.open}`;
  else if (typeof m.copy === "string") copy(m.copy);
  // A section can suggest what to ask. Only the person can send it.
  // Without a thread to ask, the message is copied, to be pasted wherever the agent is.
  else if (typeof m.thread === "string" && !$("#thread-text")) copy(m.thread);
  else if (typeof m.thread === "string") { panel(true, "thread"); $("#thread-text").value = m.thread.slice(0, 8000); }
  // A view that fails says so itself. The request to mend it is one click away.
  else if (typeof m.trouble === "string" && $("#ask-text") && !$("#ask-text").value) $("#ask-text").value = `The section doesn't draw: ${m.trouble.slice(0, 300)}. Fix it.`;
});

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(`Copied ${text.length > 60 ? "it" : text}`); } catch { toast("Copying isn't allowed here."); }
}

// Keeping the page current. Only parts that changed are replaced, and what was typed or opened stays.
const seen = new Map($$("[data-live]").map((el) => [el.id, el.outerHTML]));
let stamp = document.body.dataset.stamp;
async function refresh() {
  const r = await fetch(location.href);
  const page = new DOMParser().parseFromString(await r.text(), "text/html");
  if (!r.ok) return;
  stamp = page.body.dataset.stamp;
  document.title = page.title;
  for (const now of $$("[data-live]", page)) {
    const old = document.getElementById(now.id);
    const html = now.outerHTML;
    if (!old || seen.get(now.id) === html) continue;
    seen.set(now.id, html);
    const typed = $$("textarea[id]", old).map((t) => [t.id, t.value]);
    const open = $$("details[id]", old).filter((d) => d.open).map((d) => d.id);
    const scope = $("input[name=scope]:checked", old)?.value;
    const focused = old.contains(document.activeElement) ? document.activeElement.id : "";
    old.replaceWith(now);
    for (const [id, text] of typed) { const t = document.getElementById(id); if (t && text) t.value = text; }
    if (scope) { const same = $(`input[name=scope][value=${scope}]`); if (same) same.checked = true; }
    for (const id of open) { const d = document.getElementById(id); if (d) d.open = true; }
    if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  }
  const stage = $("#stage"), next = $("#stage", page);
  if (stage && next) {
    const f = $("#view", stage), g = $("#view", next);
    if (f && g) { if (!f.dataset.draft && g.dataset.draft) showing = "draft"; f.dataset.src = g.dataset.src; f.dataset.draft = g.dataset.draft; }
    else if (stage.innerHTML !== next.innerHTML) stage.replaceChildren(...next.childNodes);
  }
  const panel = $("#change"), other = $("#change", page);
  if (panel && other) panel.dataset.state = other.dataset.state;
  frame();
}
async function check() {
  if (!document.hidden && stamp) {
    try {
      const at = encodeURIComponent(location.pathname.split("/").length > 3 || !review ? location.pathname : `${location.pathname}/${$(".side nav [aria-current=page]")?.href.split("/").pop() ?? ""}`);
      const now = await (await fetch(`/api/stamp?at=${at}`)).text();
      if (now !== stamp) await refresh();
    } catch { /* the app is restarting */ }
  }
  setTimeout(check, 1500);
}
setTimeout(check, 1500);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh().catch(() => {}); });

// One panel at a time: changing the section, or asking the thread.
function panel(open, which = "change") {
  for (const id of ["change", "thread"]) {
    const p = document.getElementById(id), mine = open && id === which;
    if (!p) continue;
    p.hidden = !mine;
    $(`#open-${id}`)?.setAttribute("aria-expanded", String(mine));
    if (mine) $("textarea", p)?.focus();
  }
  if (open && which === "thread" && $("#pick")?.open) pick();
}

async function pick() {
  const at = $("#pick-list");
  if (!at || at.childElementCount) return;
  at.textContent = "Asking T3 Code…";
  const list = await (await fetch(`/api/threads/${review}`)).json().catch(() => []);
  at.textContent = list.length ? "" : "T3 Code isn't running here, or this project has no threads.";
  for (const t of list.slice(0, 12)) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t.title;
    b.onclick = async () => { try { await post(`/api/thread/${review}/use`, { thread: t.threadId }); await refresh(); $("#thread-text")?.focus(); } catch (err) { toast(err.message); } };
    at.append(b);
  }
}

async function tell(form) {
  const box = $("#thread-text");
  if (!box.value.trim()) { box.focus(); return; }
  const button = $("button[type=submit]", form);
  button.disabled = true;
  try { await post(`/api/thread/${review}/ask`, { text: box.value, section: form.dataset.section }); box.value = ""; await refresh(); } catch (err) { toast(err.message); }
  button.disabled = false;
}

async function send(form) {
  const text = $("#ask-text", form).value.trim();
  if (!text) { $("#ask-text", form).focus(); return; }
  const button = $("button[type=submit]", form);
  button.disabled = true;
  try {
    const { go } = await post(`/api/ask/${review}`, { section: form.dataset.section, draft: form.dataset.draft, scope: $("input[name=scope]:checked", form)?.value ?? "library", text });
    if (go) location.href = go;
    else { $("#ask-text", form).value = ""; await refresh(); }
  } catch (err) { toast(err.message); button.disabled = false; }
}

// Settings. Each choice is saved as it is made.
async function choose(el, to) {
  try { await post("/api/settings", { set: el.dataset.set, to, repo: $("#repo")?.dataset.repo ?? "" }); await refresh(); } catch (err) { toast(err.message); await refresh(); }
}
document.addEventListener("change", (e) => { if (e.target.matches("[data-set]:not(button)")) choose(e.target, e.target.value); });
if ($(".side.set")) {
  // The way back leads to where Settings was opened from.
  try { const from = sessionStorage.getItem("from"); if (from) $("#back").href = from; } catch { /* a private window */ }
} else { try { sessionStorage.setItem("from", location.pathname); } catch { /* a private window */ } }

document.addEventListener("submit", (e) => { if (e.target.id === "ask") { e.preventDefault(); send(e.target); } if (e.target.id === "thread-form") { e.preventDefault(); tell(e.target); } });
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && /^(ask|thread)-text$/.test(e.target.id)) { e.preventDefault(); e.target.form.requestSubmit(); }
  if (e.key === "Escape" && $("#open-change")) panel(false);
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.classList.contains("switch")) choose(b, b.getAttribute("aria-checked") === "true" ? "off" : "on");
  else if (b.id === "open-change") panel($("#change").hidden);
  else if (b.id === "open-thread") panel($("#thread").hidden, "thread");
  else if (b.id === "close-thread") panel(false);
  else if (b.id === "thread-copy") copy($("#thread-text").value);
  else if (b.id === "close-change") { if ($("#open-change")) panel(false); else location.href = `/r/${review}`; }
  else if (b.id === "add-section") location.href = `/r/${review}/new`;
  else if (b.dataset.show) { showing = b.dataset.show; frame(); }
  else if (b.dataset.copy) copy(b.dataset.copy);
  else if (b.dataset.post) {
    b.disabled = true;
    try {
      const { message, go } = await post(b.dataset.post);
      if (message) sessionStorage.setItem("said", message);
      if (go && go !== location.pathname) location.href = go;
      else { await refresh(); toast(message); sessionStorage.removeItem("said"); if (b.dataset.post.endsWith("/keep") || b.dataset.post.endsWith("/discard")) { showing = "draft"; frame(); } }
    } catch (err) { toast(err.message); }
    b.disabled = false;
  }
});
document.addEventListener("toggle", async (e) => {
  if (e.target.id === "pick" && e.target.open) pick();
  const at = e.target.matches?.("details.files") && e.target.open ? $("[data-diff]", e.target) : null;
  if (!at || at.childElementCount) return;
  const pre = document.createElement("pre");
  for (const line of (await (await fetch(at.dataset.diff)).text()).split("\n")) {
    const s = document.createElement("span");
    s.className = line.startsWith("=== ") ? "file" : line.startsWith("+") ? "plus" : line.startsWith("-") ? "minus" : line.startsWith("@@") ? "at" : "";
    s.textContent = line.startsWith("=== ") ? line.slice(4) : line || " ";
    if (!line.startsWith("\\")) pre.append(s);
  }
  at.append(pre);
}, true);

try { toast(sessionStorage.getItem("said")); sessionStorage.removeItem("said"); } catch { /* a private window */ }
if ($("#change")?.dataset.state) panel(true);
frame();
