---
title: Screens
icon: screen
asks: What do people see that is new or different?
when: [.tsx, .jsx, .vue, .svelte, .css, .html, .swift, templates/]
---
Show the real thing. Get pictures in this order, and stop at the first that works:

1. The project's own component catalog, storybook or preview. The repository's settings may describe it (`catalog` or `demos` in `.fabrica/5k-pr-review/settings.yaml`); if not, look for one.
2. Recordings or screenshots made for this change: in the pull request, its comments, or its checks' artifacts.
3. The app itself, run from a scratch copy at the head with made-up data.

Take each picture at the head, at a width people use, with realistic content and no debugging tools in view. Add the files with `media REVIEW FILE...`, which prints the names to use. Never use a picture from an older commit without saying so in its `about`.

Write `screens`, grouped the way a person moves through the product, not by component. Each has:

- `title`: what the person is doing or looking at ("Searching while tenants are still loading").
- `status`, and `says`: one to three short lines on what is different here. For a changed screen say what it was like before.
- `shots`: each `{ "name", "about" }`. For a changed screen, one with `"side": "base"` taken before the change makes it easiest to see. The page labels it "Before", so don't repeat that in `about`.
- `parts`: the components that draw it, each `{ "name", "status", "file", "from", "to" }`, at most five.

When you can't get a picture, leave `shots` out and say why in `limits`. Then draw nothing instead: a made-up picture is worse than none.
