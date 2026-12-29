---
title: In short
icon: gist
asks: What can people do now, and where should you spend your time?
---
Write this section last, when you know the change.

Read the title, the description, the commits and the planning records it touches. If a description claims something the code doesn't do, trust the code.

Write:

- `now`: one sentence a user of the product would understand, saying what is different for them. For a change with nothing to see, say what is different for the people who work on it.
- `points`: two to five short lines, each one thing that is now possible, faster, safer or gone. Name a persona from the repository's settings when it matters to particular people; otherwise say "people".
- `attention`: how closely to read it, `skip`, `skim`, `read` or `study`, with `minutes` (a number) and `why` in one sentence. Judge it by what a mistake would cost, not by size. These call for `study`: stored data is rewritten or dropped, access rules or money change, or something others already rely on changes shape. A large move of code with no change in what it does is `skim`, except for the places where it does change.
- `look`: the two to five places most worth reading, the most important first. Each has a `title`, a `why` in one sentence, and either `file`, `from` and `to` (at most 60 lines) or the `section` that shows it.
- `skim`: what can safely be skimmed, one line each, with the reason.

Never report a bug here as if you had confirmed it. If something looks wrong, say what to check in `look`.
