---
title: Design principles
icon: ruler
asks: Which principles does it meet, and which need attention?
---
Hold the change against the rules agents build by, so that building and reviewing never disagree. `rules REVIEW`, with the same command you use for the rest, lists them: each rule's id, title, when it applies, and the file to read. They are the newest there are, with the project's own versions in place of the library's.

1. Take every rule under `practices/code-design/`, and every other rule whose "Applies" fits this change. Leave out rules about prose, READMEs and tests, which have their own places.
2. Read each of those files in full, exceptions and Validation too. Never judge a rule by its title.
3. Go through the change once for each rule, with the code open.
4. Then ask these three, which may not be rules yet. When the list has a rule for one, judge by the rule instead:
   - **General code stays general**: a piece that serves many knows nothing of one feature, and a second caller could use it as it is.
   - **Another way was weighed**: what else was considered, and why it wasn't chosen, is written down.
   - **The provider is named**: settings for a provider that could be swapped, such as email, storage or payments, name it, and its rules live in its own package.

Judge design, not correctness: a bug belongs in a code review. Judge only what this change adds or alters, and don't praise.

Write `items`, one for every rule you took and each of the three. Each has:

- `name`: the rule's title, and `rule`: its id. Leave `rule` out for the three.
- `state`: `met`, `attention`, or `na` when you read the rule and the change gives it nothing to do with.
- `says`: one sentence of evidence from this change. For `na`, a few words on why.
- `new`: true when the list says the rule is newer than the release the project builds by. Whoever built this may not have seen it, so don't hold it against them; say what it asks.
- For `attention`: `problem` (what is wrong, and what it will cost someone, in one or two sentences), `fix` (the specific change to make, in one or two sentences an agent could act on), `size` (`small`, `medium`, `large`), and `places`, each `{ "file", "from", "to", "focus" }`, at most 25 lines and three places.

Mark `attention` only when the rule itself, read in full, calls it a violation, none of its exceptions fits, and you have checked that the fix would work. A quibble makes the real ones easy to miss. All of them met is a good result when it is true.
