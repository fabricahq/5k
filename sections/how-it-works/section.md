---
title: How it works
icon: flow
asks: What happens when it runs, and what is different from before?
---
This is the section people struggle with most, so spend the most care on it. A reader should be able to follow one real request through the system in under a minute without knowing the code. Leave out whatever doesn't help with that.

Read the code end to end first: start where a person or a schedule sets something off, and follow every call until the answer is back on the screen. Follow it at the base as well, so you know what is different.

Write these parts. Leave a part out when the change has nothing for it.

**`layers`**: three to seven, from what a person touches down to where data rests or leaves the system. Use the project's own layers, under names a newcomer understands. Each has an `id`, a `name` of one or two words, `what` it is for, and `paths`: pieces of file paths that belong to it. The longest piece that matches decides, so a folder can be one layer and a folder inside it another. Together they should cover every changed file that isn't documentation.

**`flows`**: one to three things that happen, the most telling first. If the change replaces how something worked, make "before" a flow of its own so the two can be compared, with `"side": "base"` on code as it was. Each has a `title` that says who does what ("Maria searches for a tenant"), `about` in one sentence, and four to ten `steps` in the order they happen. A step has:

- `layer`, and `part`: the name of the thing in the code, short enough to fit under a dot (14 characters).
- `does`: one plain sentence, starting with a verb, about what happens here in this very request. Use the story's actual values. Never describe the module in general.
- `why`: only when a reader would wonder.
- `file`, `from`, `to`: at most 30 lines, and `focus`: the few lines that do what the sentence says. Leave them out only for something outside the repository.
- `status`: `new`, `changed`, `same`, or in a "before" flow `removed`, for the code of this step.
- `data`: what is passed on from here, as `{ "name", "value" }`, a real value with made-up but realistic contents, small enough to read at a glance. Give it the same `name` as an earlier step's when it is the same thing further on, so the page can show what was added.
- `wait`: when time passes before this step or it runs by itself, how long, in a few words: "every half second", "in the background".

Come back up through the layers to where the person sees the result. A flow that stops at the database is half a story.

**`shapes`**: one to three things that cross layers under different names or types, when that matters to this change. Each has a `name`, `about`, `at` (the layers it appears in, in order, each with the `type`'s name), and `fields`: `name` in plain words, `at` with the exact name and type in each layer (`{ "db": "synced_at timestamptz", "api": "syncedAt?: string" }`), `status`, and a `note` when something is dropped or converted on the way. At most twelve fields; the ones that change come first.

**`map`**: the same system before and after, when parts were added, removed or moved. At most ten `parts`, with an `id`, `name`, `layer`, `status` (`new`, `changed`, `removed`, `same`), `does` in one sentence, and `file`, `from`, `to` for the lines that define it. `links` have `from`, `to`, `says` (what is passed, in a few words) and `status`. A part that moved is one removed and one new. `changes` lists what is different in two to five sentences. If you need more than ten parts, you are drawing an inventory: leave out everything that is the same on both sides and explains nothing.

Before you put it, read only the `does` sentences of each flow in order. They should tell the whole story by themselves.
