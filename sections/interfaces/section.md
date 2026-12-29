---
title: Interfaces
icon: plug
asks: What do other code, services and people build on that is different now?
---
Find everything this change adds, alters or removes that something else calls, reads or stores: API operations, exported types and functions that other modules use, events, settings, command-line flags, file formats. Leave out what only its own module uses.

For each, find who relies on it by searching the code at the head, not by guessing.

Write `groups`, each with a `title` in the system's own words and `items`. An item has:

- `name`, `kind` (operation, type, function, component, module, setting, event, command), `status`, and `what` it is for, in one sentence.
- `breaks`: only when someone who relied on the old version has to do something, saying what. An optional field added to a response breaks nothing.
- `fields`: for a type, an operation's input or output, or a setting: each `{ "name", "type", "status", "means" }`, with `was` for the old name of a `renamed` one or the old type of a `changed` one. List all that are new, changed, renamed or removed, and say in `same` how many others there are.
- `used`: who relies on it, each with `file`, `from`, `to` (at most 12 lines) and `by`, the name of the thing that uses it. At most four; put the number of others in `more`.
- `file`, `from` and `to`: where it is defined.
- `example`: a realistic value, for something that is sent or stored.

At most five items in a group. When a change moves code without altering what it offers, one item for the move is enough.
