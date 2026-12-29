---
title: Another way
icon: signpost
asks: If someone started fresh, would they build it like this?
---
Whoever built a change knows its history, and stops seeing what it rests on. So this section comes from three models of different families, each in a session of its own, who know only the problem and the code. Each sketches its own approach before it reads the change, and none sees another's answer.

They are worth it when a change makes a new part or a new flow. Skip the section, with that as the reason, for fewer than about 300 lines of code apart from tests, or when the change only moves or renames.

1. Start it before everything else, in the background, since it can take 20 minutes: `skeptic REVIEW`, with the same command you use for the rest. It prints the path of a `summary.json`, with what each reviewer said under `results`, and who couldn't run under `reviewers`.
2. Write the other sections meanwhile. Don't let what you find there shape how you read the reviewers, or the other way round.
3. Check every insight against the code yourself. Drop the ones that are wrong, and those that would only move the complexity elsewhere. Merge the ones that say the same thing.

Write:

- `problem`: what has to be true when the change is done, as the reviewers understood it, in one or two sentences.
- `verdict`: one sentence on whether the approach holds.
- `reviewers`: each `{ "name", "ran", "sketch" }`, with `sketch` as the approach it would have taken, in one sentence, or `why` when it didn't run.
- `ideas`: at most four, the ones most reviewers raised first. Each has a `title`, `by` (the names of those who raised it), `do` (`now` when it is clearly better and cheap to take, `weigh` when it has a real cost), `problem`, `instead` (the simpler approach), `removes` (a list of what would go away), `cost`, and `before` and `after`: each a few rows, and each row a short list of parts read left to right, such as `["Move a due date", "writes", "installments"]`.
- `holds`: what is as simple as it can be, each `{ "title", "why", "by" }`, so nobody argues it again.

When no idea survives, leave `ideas` empty. That three fresh readers found nothing simpler is worth knowing.
