view((data, kit) => {
  const { html, words } = kit;
  const who = data.reviewers ?? [], ran = who.filter((r) => r.ran), ideas = data.ideas ?? [];
  const agree = (by) => (ran.length > 1 ? html`<span class="agree" title=${(by ?? []).join(", ")}>${ran.map((r) => html`<i class=${by?.includes(r.name) ? "on" : ""}></i>`)}<span>${by?.length ?? 0} of ${ran.length}</span></span>` : null);
  const rows = (list, other) => { const had = new Set((other ?? []).flat()); return html`<ul class="flow">${(list ?? []).map((r) => html`<li>${r.map((x, i) => (i % 2 ? html`<span class="soft">${x}</span>` : html`<b class=${had.has(x) ? "" : "only"}>${x}</b>`))}</li>`)}</ul>`; };
  const ask = (i) => kit.ask(`${ran.length > 1 ? `${i.by?.length} of ${ran.length} fresh reviewers` : "A fresh reviewer"} suggested a simpler approach to part of this change. Is there a reason it is the way it is? If not, make the change.\n\n${i.title}\nToday: ${i.problem}\nInstead: ${i.instead}\nIt would remove: ${(i.removes ?? []).join("; ")}\nIt would cost: ${i.cost ?? "nothing they could see"}`);
  return html`<style>${css}</style>
    <div class="lead"><p class="big">${words(data.verdict ?? "")}</p><p class="soft">${words(data.problem ?? "")}</p></div>
    <div class="stack">
    ${ideas.length > 0 && html`<section><h2>Simpler ways</h2><div class="ideas">${ideas.map((i, n) => html`<article class="card"><header><h3>${words(i.title)}</h3>${agree(i.by)}</header>
      <p>${words(i.problem)} <strong>${words(i.instead)}</strong></p>
      ${i.before && i.after && html`<div class="pair"><div><h4>Today</h4>${rows(i.before, i.after)}</div><div><h4>Instead</h4>${rows(i.after, i.before)}</div></div>`}
      <dl>${i.removes?.length > 0 && html`<dt>Goes away</dt><dd>${i.removes.map((x, k) => html`${k > 0 && "; "}${words(x)}`)}</dd>`}${i.cost && html`<dt>Costs</dt><dd>${words(i.cost)}</dd>`}</dl>
      <footer><button type="button" class="k-link" data-focus=${`ask-${n}`} onclick=${() => ask(i)}>Ask the thread about this</button><span class="soft small">${i.do === "now" ? "Clearly better, and cheap to take now" : "Simpler, at a cost worth weighing"}</span></footer></article>`)}</div></section>`}
    ${data.holds?.length > 0 && html`<section><h2>As simple as it can be</h2><div class="card">${data.holds.map((h) => html`<div class="k-row hold"><div><strong>${words(h.title)}</strong><p class="soft">${words(h.why)}</p></div>${agree(h.by)}</div>`)}</div></section>`}
    ${who.length > 0 && html`<section><h2>What each would have built</h2><div class="card">${who.map((r) => html`<div class="k-row who"><strong>${r.name}</strong><span class=${r.ran ? "" : "soft"}>${words(r.ran ? r.sketch ?? "" : `Didn't run. ${r.why ?? ""}`)}</span></div>`)}</div></section>`}
    </div>`;
});
const css = `
.lead { margin-bottom: 26px; display: grid; gap: 4px; max-width: 80ch; } .big { font-size: 17px; font-weight: 550; text-wrap: pretty; }
.ideas { display: grid; gap: 14px; }
article { padding: 16px 18px; display: grid; gap: 12px; } article header { display: flex; justify-content: space-between; gap: 16px; align-items: baseline; } article h3 { font-size: 15px; } article > p { max-width: 86ch; } article strong { font-weight: 550; }
.agree { display: inline-flex; gap: 3px; align-items: center; font-size: 13px; color: var(--soft); white-space: nowrap; font-variant-numeric: tabular-nums; } .agree i { width: 8px; height: 8px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--line); } .agree i.on { background: var(--ink); box-shadow: none; } .agree span { margin-left: 5px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } .pair > div { background: var(--wash); border-radius: 10px; padding: 10px 14px 12px; } h4 { font-size: 13px; font-weight: 500; color: var(--soft); margin-bottom: 7px; }
.flow { display: grid; gap: 7px; } .flow li { display: flex; flex-wrap: wrap; gap: 4px 7px; align-items: center; font-size: 13px; } .flow b { font-weight: 500; background: var(--card); border: 1px solid var(--line); border-radius: 6px; padding: 1px 8px; }
.pair > div:first-child .only { border-color: var(--gone); background: var(--gone-wash); } .pair > div:last-child .only { border-color: var(--new); background: var(--new-wash); }
dl { margin: 0; display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 4px 12px; } dt { color: var(--soft); } dd { margin: 0; }
footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; }
.hold { grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; } .hold strong, .who strong { font-weight: 550; } .who { grid-template-columns: 150px minmax(0, 1fr); }
@media (max-width: 720px) { .pair, .who { grid-template-columns: minmax(0, 1fr); } }
`;
