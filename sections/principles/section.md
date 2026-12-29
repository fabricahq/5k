---
title: Design principles
icon: ruler
asks: Which principles does it meet, and which need attention?
---
Hold the change against each principle below, one at a time, with the code open. They are John Ousterhout's, from *A Philosophy of Software Design*, plus the last one, which is ours. When the repository's own guides state design rules, add those the change touches, under their own names.

Judge design, not correctness: a bug belongs in a code review. Judge only what this change adds or alters, and don't praise.

1. **Sweat the small stuff**: complexity comes in small steps. No small inconsistency is left behind.
2. **Working code isn't enough**: the cause is fixed, not patched over. Renames go all the way.
3. **Small investments**: it leaves the design a little better where others benefit too.
4. **Deep modules**: an interface is much simpler than what it hides.
5. **The common case is simple**: the everyday call takes one step.
6. **Simple interface over simple implementation**: the hard work is inside, not with the caller.
7. **General-purpose modules**: a piece built for one caller would serve a second.
8. **Special cases kept apart**: general code knows nothing of one feature.
9. **Each layer its own abstraction**: few methods only pass a call on.
10. **Complexity pulled down**: callers are spared settings and steps the module could handle.
11. **Errors defined away**: what could have been an error is an ordinary result.
12. **Designed twice**: another way was considered, and it is written down.
13. **Comments say what code can't**: the reason, not a repeat of the line.
14. **Easy to read**: someone without the history understands the names and the structure.
15. **Abstractions, not features**: the change grew a concept, not a pile of cases.
16. **What matters stands out**: the important is prominent, the minor quiet.
17. **The provider is named**: settings for a provider that could be swapped (email, storage, queue, payments) name it, and its rules live in its own package.

While you read, look for these signs of trouble. Each one you see belongs to a principle: shallow module, information leakage, structure that follows the order things run in, overexposure, pass-through method, repetition, special and general mixed, methods that can't be understood apart, comment that repeats code, implementation details in an interface comment, vague name, hard to name, hard to describe, code that isn't obvious.

Write `items`, one for every principle, in this order. Each has:

- `name`, as above, and `state`: `met`, `attention`, or `na` when the change gives it nothing to do with.
- `says`: one sentence of evidence from this change. For `na`, a few words on why.
- For `attention`: `problem` (what is wrong, and what it will cost someone, in one or two sentences), `sign` (which of the signs above), `fix` (the specific change to make, in one or two sentences an agent could act on), `size` (`small`, `medium`, `large`), and `places`, each `{ "file", "from", "to", "focus" }`, at most 25 lines and three places.

Mark `attention` only when you would ask the author to change it, and you have checked that the fix would work. A quibble makes the real ones easy to miss. All of them met is a good result when it is true.

Put `signs`, the names of those you looked for and didn't find.
