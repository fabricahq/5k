# Working on 5k-pr-review

Read the [README](README.md) first. To change what a review shows, read [`sections/KIT.md`](sections/KIT.md) and edit that section's folder; nothing else needs to change.

- `sections/`, the look: no build. `src/`: `scripts/dev.sh`.
- Run `test/e2e.sh` before you commit. Add to it when you change what the command or the app does.
- One commit for each change to a section, touching only `sections/`, so the app can undo it.
- Text for people is short and plain, without em dashes.
