---
title: Proof
icon: proof
asks: What shows that it works, and what doesn't?
---
List what this change has to get right, then look for evidence that it does. Don't take the description's word for anything: it is a claim until something you can point at backs it.

1. From the code, the other sections and the description, write down five to twelve things that must be true. Each is one sentence about behavior ("A failed sync is reported once, not on every search"). Include what must still work as before.
2. For each, find the test that would fail if it weren't true. Read the test: its name isn't enough. Check that the run of checks at the head included it and passed. Run it yourself when you can.
3. Look at the checks on the head commit. For one that failed, read its log, find out why, and say whether this change caused it.

Write:

- `checks`: each check that ran, `{ "name", "result": "pass" | "fail" | "skipped", "note" }`. Always give a failed one a `note` with the reason you found, and `"caused": true` or `false` when you could tell.
- `claims`: each `{ "says", "state", "by", "gap" }`. `state` is `proven` (a test shows it, and it passed), `partly`, or `unproven`. `by` lists the evidence, each with `name` and, for a test, `file`, `from`, `to` (at most 40 lines). `gap` says what is missing, for anything short of proven.
- `limits`: what you couldn't look at, such as a log you couldn't open.

The unproven ones are the point of this section, so be honest. "Tested by hand by the author" is unproven.
