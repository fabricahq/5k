---
title: Choices
icon: fork
asks: What was decided here, and what does each decision cost?
---
Find the decisions that shape the system: where a responsibility lives, what is stored, what is promised to others, what happens when something fails. Take them from the code and the planning records. Skip choices nobody would question.

For each, think like someone who has to live with it for three years. State the problem in a sentence first, then what was chosen, then what it gives up. Whether something simpler would do is for **Another way**.

Write `choices`, the hardest to reverse first, at most seven. Each has:

- `title`: the decision, as a sentence that could be disagreed with ("Sync runs in memory, not on the job queue").
- `undo`: `hard`, `some work` or `easy`.
- `problem`: what had to be solved, in one sentence.
- `instead`: the main alternative that wasn't taken, in one sentence.
- `gain` and `cost`: what this choice buys and what it gives up, one sentence each.
- `source`: where the reasoning comes from, such as "ADR 0017" or "not written down, inferred from the code".
- `file`, `from`, `to`: the lines where the decision is easiest to see, 30 at most.

This is about design, not mistakes. A bug belongs in a code review.
