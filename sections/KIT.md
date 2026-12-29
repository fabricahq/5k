# What a section is made of

A section is a folder:

- `section.md`: front matter, then the steps an agent follows to write the section.
- `view.js`: draws what the agent wrote.
- `example.json`: a small, made-up example of it.

```yaml
---
title: How it works        # two or three plain words
icon: timer                # any name from https://lucide.dev, one that says what the section is about and no other section has
asks: What happens when it runs, and what is different from before?
when: [migrations/, .sql]  # optional: applies only when a changed path contains one of these
---
```

## Drawing

`view.js` calls `view` once with a function that turns the data into elements. It runs again whenever a choice changes.

```js
view((data, kit) => {
  const { html, words } = kit;
  return html`<style>${css}</style><h2>${data.title}</h2><p>${words(data.about)}</p>`;
});
const css = `h2 { margin-bottom: 8px; }`;
```

It is a plain script: no imports, no network, no storage. Anything it needs is in `data` or `kit`.

| | |
| --- | --- |
| `` html`...` `` | Builds elements. Values are always text, elements or lists of them, never markup. `onclick=${fn}` works, and `disabled=${false}` leaves the attribute out. Quote an attribute that mixes text and values. |
| `kit.words(text)` | A sentence, with `` `code` `` and `**strong**` shown as such |
| `kit.tabs(key, [[id, label, count]])` | `{ bar, on }`: put `bar` on the page and draw what `on` names |
| `kit.choice(key, [[id, label]])` | The same for two or three ways to show one thing |
| `kit.state(key, first)` | `[value, set]`, remembered while the page is open |
| `kit.code({ file, from, to, focus, side }, { title, onlyFocus })` | Lines from the repository, with the ones this change added marked. `focus` lists the lines that matter, as numbers or `[from, to]`. `side: "base"` reads them as they were before. In examples, give `text` instead. |
| `kit.diff(path)` | A file's whole change |
| `kit.value(now, before)` | JSON, with what `before` didn't have standing out |
| `kit.map({ layers, parts, links, on, pick })` | Parts in their layers, joined by arrows. A part has `id`, `name`, `layer` and `status`; a link has `from`, `to` and `status`. |
| `kit.fields(list, { key, same })` | Columns or fields, read like a diff: a sign, a tint, and the old name or type. Each has `name`, `type`, `status`, `was`, `ref` and `means`. `same` is how many others didn't change. |
| `kit.tally(list)` | How many of a list are new, changed, renamed and removed |
| `kit.mark(status)` | The word New, Changed, Renamed, Removed or Moved, in its color |
| `kit.count(added, removed)`, `kit.file(path)` | Lines changed; a file's name, then its folder |
| `kit.media(name, about)` | A screenshot or recording the agent added |
| `kit.link(section, label)` | Opens another section of the review |
| `kit.ask(text)` | Opens Ask the thread with this text in it, for the person to read, change and send to the thread that built the change. Where there is no thread, it copies the text. Start the button's label with `kit.verb`, which says which |
| `kit.keys({ ArrowRight: fn })` | Keys, while the section has focus |
| `kit.files` | Every changed file: `path`, `was`, `added`, `removed`, `status` (new, changed, removed, moved), `kind` (code, test, docs, generated) |
| `kit.review` | `title`, `repo`, `branch`, `base`, `url`, `pull` |

Give a control that is drawn again a `data-focus` of its own, so it keeps the keyboard's place, and something that scrolls sideways a `data-keep`.

## Looking right

Ready to use: `.card`, `.pad`, `.stack` (sections one under another), `.soft`, `.small`, `.num`, `.k-table` (inside `.k-wide`), `.k-row`, and `<details>`. Colors are variables, and follow light and dark mode: `--ink --soft --line --wash --card --paper --pick`, and `--new --changed --gone`, each with a `-wash`.

- Color means something: green is new, amber is changed, red is gone or wrong. Nothing else is colored.
- Say it once, in the plainest words. The page already shows the section's title and question.
- No decoration that carries no information: no icons beside every line, no badges for their own sake, no boxes in boxes.
- Show the real thing, such as the code, the value or the screen, rather than a description of it.
- It must read well at 360 pixels wide and at 1200, in light and in dark.

## Pointing at code

Every `{ "file", "from", "to" }` in the data, at any depth, is looked up in Git before the section is accepted. Paths start at the repository's root, lines are the ones at the head, and `"side": "base"` means the version before the change.
