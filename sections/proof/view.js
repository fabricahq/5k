view((data, kit) => {
  const { html, words } = kit;
  const claims = data.claims ?? [], checks = data.checks ?? [];
  const groups = [["unproven", "Not shown"], ["partly", "Shown in part"], ["proven", "Shown by a test"]].map(([s, title]) => ({ s, title, list: claims.filter((c) => c.state === s) })).filter((g) => g.list.length);
  const failed = checks.filter((c) => c.result === "fail");
  return html`<style>${css}</style>
    <div class="head"><p class="big"><strong>${claims.filter((c) => c.state === "proven").length} of ${claims.length}</strong> things it has to get right are shown by a test.</p>
      ${claims.length > 0 && html`<div class="bar" aria-hidden="true">${claims.map((c) => c.state).sort((a, b) => order(a) - order(b)).map((s) => html`<i class=${s}></i>`)}</div>`}</div>
    ${failed.length > 0 && html`<div class="card pad fails">${failed.map((c) => html`<p><strong class="removed">${c.name} failed.</strong> ${words(c.note ?? "")} ${c.caused === false ? html`<span class="soft">Not caused by this change.</span>` : c.caused ? "This change caused it." : null}</p>`)}</div>`}
    <div class="stack">${groups.map((g) => html`<section><div class="title"><h2>${g.title} <span class="soft num">${g.list.length}</span></h2>${g.s === "unproven" && html`<button type="button" class="k-link small" data-focus="ask" onclick=${() => kit.ask(`Nothing shows these yet. Please add a test for each, or say why it can't be tested.\n\n${g.list.map((c, n) => `${n + 1}. ${c.says}. ${c.gap ?? ""}`).join("\n")}`)}>Ask the thread for tests</button>`}</div><div class="card">${g.list.map((c, n) => {
      const key = `${g.s}-${n}`, [open, set] = kit.state(key, false), can = c.by?.some((b) => b.file);
      return html`<article><button type="button" class="row" data-focus=${key} disabled=${!can} aria-expanded=${can ? String(open) : false} onclick=${() => set(!open)}><i class=${g.s}></i><span><span>${words(c.says)}</span>${c.gap && html`<span class="soft small">${words(c.gap)}</span>`}</span>${can && html`<span class="soft small">${c.by.filter((b) => b.file).length === 1 ? "1 test" : `${c.by.filter((b) => b.file).length} tests`}</span>`}</button>${open && html`<div class="more">${c.by.map((b) => (b.file ? kit.code(b) : html`<p>${words(b.name)}</p>`))}</div>`}</article>`;
    })}</div></section>`)}
    ${checks.length > 0 && html`<section><h2>Checks on the latest commit</h2><ul class="checks">${checks.map((c) => html`<li class=${c.result}><i></i>${c.name}${c.result === "skipped" && html`<span class="soft"> skipped</span>`}</li>`)}</ul></section>`}</div>
    ${data.limits && html`<p class="soft small limits">${words(data.limits)}</p>`}`;
  function order(s) { return ["proven", "partly", "unproven"].indexOf(s); }
});
const css = `
.title { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; }
.head { margin-bottom: 22px; } .big { font-size: 16px; }
.bar { display: flex; gap: 3px; margin-top: 10px; max-width: 520px; } .bar i { flex: 1; height: 7px; border-radius: 2px; }
i.proven { background: var(--new); } i.partly { background: color-mix(in srgb, var(--changed) 65%, var(--card)); } i.unproven { background: var(--card); box-shadow: inset 0 0 0 1.5px var(--gone); }
.fails { margin-bottom: 24px; display: grid; gap: 6px; max-width: 90ch; }
article + article { border-top: 1px solid var(--line); }
.row { width: 100%; text-align: left; border: 0; background: none; padding: 11px 16px; display: grid; grid-template-columns: 9px minmax(0, 1fr) auto; gap: 12px; align-items: baseline; cursor: pointer; border-radius: 12px; }
.row:disabled { cursor: default; } .row:hover:not(:disabled) { background: var(--wash); }
.row > i { width: 9px; height: 9px; border-radius: 50%; } .row > span:nth-child(2) { display: grid; }
.more { padding: 0 16px 16px 37px; display: grid; gap: 10px; }
.checks { display: flex; flex-wrap: wrap; gap: 6px 20px; } .checks li { display: flex; align-items: center; gap: 7px; } .checks i { width: 8px; height: 8px; border-radius: 50%; background: var(--line); } .checks .pass i { background: var(--new); } .checks .fail i { background: var(--gone); }
.limits { margin-top: 24px; max-width: 74ch; }
`;
