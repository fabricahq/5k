---
title: Stored data
icon: data
asks: What is kept differently, and what happens to the rows already there?
when: [migrations/, migration, .sql, schema.prisma, schema.rb, /models.py]
---
Work from a real database, not from reading migrations: apply every migration to an empty database at the base and at the head, dump both schemas, and compare the dumps. If you can't run one, say so in `limits`.

Write:

- `tables`: every table that is new, changed or removed. Each has a `name`, a `status`, `row` (what one row is, in a few words: "One payment of a plan"), and `columns`: each `{ "name", "type", "status", "means", "was" }`, with `was` for what a changed or renamed column used to be. List every new, changed and removed column, and only those others a reader needs to make sense of them, as `same`. `rules` lists what the database itself refuses or guarantees, in plain words, with who may read or write rows if that is restricted.
- For each table, `rows`: one to three realistic rows that show the new columns doing their job. Insert them into the head database first, and keep only what it accepts. The same people and ids should appear in the other sections' examples.
- `existing`: what happens to rows already stored, when a migration rewrites them: `{ "table", "before", "after", "note" }`, from a row you put in at the base and then migrated.
- `undo`: one sentence on what going back would lose, or that it loses nothing.
- `file`, `from` and `to` on a table: the lines of the migration that make it.
