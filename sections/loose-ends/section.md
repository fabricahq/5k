---
title: Loose ends
icon: loose
asks: What did this leave behind?
---
Look for what the change left lying around. Only what this change caused counts: compare the head with the base, and leave out what was already so.

- **Unused**: code, exports, settings, styles, translations or files that nothing uses any more. Run the language's own tools at both commits and compare (`knip` for TypeScript, `deadcode` and `staticcheck -checks U1000` for Go). Check each by hand: code reached by reflection, generation or build tags isn't unused.
- **Twice**: something this change defines that already exists, or defines more than once. Copies that only look alike don't count.
- **Promised**: a TODO, a temporary allowance, a skipped test, a flag to remove later, or a document that now says something untrue.

Write `items`, each with a `kind` (`unused`, `twice`, `promised`), a `title` in a few words, `says` in one or two sentences, `fix` in one sentence, and `places`: each `{ "file", "from", "to" }`, at most 20 lines and four places. Put the ones worth fixing before merging first, with `"now": true`.

Write `looked`: one line for each way you looked and what it can't see. When you find nothing, `items` is empty and `looked` says why that can be believed.
