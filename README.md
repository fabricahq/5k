# 5k

Tools for building software with agents, from [Fabrica](https://fabricahq.com). They have one app on your Mac and one checkout, so a change you make to one is in use everywhere at once.

**You need a Mac with Apple silicon.**

| Tool | |
| --- | --- |
| [5k-pr-review](skills/5k-pr-review/SKILL.md) | See what a change does before you read its lines |

`5k-code-review`, `5k-retro` and `5k-grill-me` still live in [Fabrica's public library](https://github.com/fabricahq/public-library) and will move here.

## 5k-pr-review

See what a change does before you read its lines. Ask your agent for a review of a pull request, a branch, or work you haven't committed yet, and read it in a local app while it is written. When a section doesn't help you, say what should be different, and it is, for every review from then on.

Written in [Blood](https://blood-lang.org).

| Section | The question it answers |
| --- | --- |
| In short | What can people do now, and where should you spend your time? |
| How it works | What happens when it runs, and what is different from before? |
| Stored data | What is kept differently, and what happens to the rows already there? |
| Interfaces | What do other code, services and people build on that is different now? |
| Screens | What do people see that is new or different? |
| Choices | What was decided here, and what does each decision cost? |
| Another way | If someone started fresh, would they build it like this? |
| Design principles | Which principles does it meet, and which need attention? |
| Proof | What shows that it works, and what doesn't? |
| Loose ends | What did this leave behind? |

## Start

You need a Mac with Apple silicon (macOS 15 or later), Blood 0.0.26, the Xcode Command Line Tools, `git`, `gh` and `claude`.

```sh
git clone https://github.com/fabricahq/5k ~/.5k
~/.5k/scripts/build-app.sh --install    # the app, and the skill in ~/.claude/skills
```

Then, in any repository, ask for `/5k-pr-review`. Without `--install` it only builds `build/5k-pr-review.app`, which runs from here. Without the app, `build/5k-pr-review serve` shows the same pages at http://localhost:8155.

## Change it

**From the app.** Open a section in a review, press **Change this section** and say what you want. Claude changes a copy, and the page shows the copy on the review you are reading. Switch between **Now** and **Draft**, ask for more, then keep or discard it. **Add a section** works the same way. Under Sections you can move them, turn them off, and undo what you kept.

**From any agent.** Tell it what you want. A section is a folder of three files, [`sections/KIT.md`](sections/KIT.md) describes them, and an open page follows every edit within two seconds.

What you keep is a commit in this checkout, and every review on this Mac uses it from then on. Push it to share it, and pull to get what others changed.

## Ask the thread

**Ask the thread** sends a question to the [T3 Code](https://t3.codes) thread that built the change, and shows its reply on the page. That agent has the whole history, so it can say why. Design principles, Another way, Proof and Loose ends each have a link that writes the message for you. Nothing is sent until you press Send.

A review finds its thread by itself: the one that opened the pull request, or the one the review runs in. This needs T3 Code's `t3` command. Without it, copy the question instead.

## Settings

- **General**: get the newest sections before each review, and share what you keep as soon as you keep it.
- **Ask the thread**: on when T3 Code is installed, unless you turn it off.
- **Changing sections**: which Claude model writes drafts.
- **Another way**: which of the three reviewers take part. It shows which ones this Mac has.
- **Each repository**: which sections it shows, what branches are compared with, and notes for whoever writes a review. These are yours, on this Mac. **Copy the file** gives you the same as a `settings.yaml` to commit for everybody.

## The rules it checks

Design principles holds a change against the same rules agents build by: the ones a project takes in with [Trail Guide](https://trailguide.fabricahq.com), or [Fabrica's public library](https://github.com/fabricahq/public-library) where it takes in none. A review reads the newest rules on the library's main branch, with the project's own versions in place of the library's. So a rule counts in reviews from the day it is merged, and in building from the release that has it.

## For one repository

```
.fabrica/5k-pr-review/
  settings.yaml            sections to turn off, their order, the base branch, and notes for whoever writes reviews
  sections/<id>/           a section of its own, or only the files of an official one that should differ
```

In the app, choose **Only this repository** when you ask for a change. The files are left for you to commit.

## How it works

**An agent writes facts, and a view draws them.** The agent follows each section's steps and writes JSON. It points at code by file and line, and every pointer is looked up in Git before the section is accepted, so a page can't show code that isn't there. The code on the page comes from Git too, never from the agent.

**The skill hardly says anything.** It tells an agent to ask the command what to write, and the command reads the sections as they are now. That is why a change counts at once, everywhere, with nothing to install again.

**A review follows a branch.** Asking again keeps what still holds and lists only what the new code or a changed section makes due. Uncommitted work is read through a commit that no branch has, kept under `refs/5k-pr-review/`.

**There is no database.** Reviews are folders in `~/Library/Application Support/5k-pr-review`. Delete one and it is gone.

**A section's view is treated as somebody else's code,** because it can come from the repository under review. It runs in a frame without network, storage or access to the page. The app listens on this Mac only, and refuses requests from other pages.

**Claude can't do more than edit a draft.** When it changes a section it can read and write files, and nothing that runs or fetches anything. It writes in the draft's folder, and reads a copy of the committed code, so files like `.env` aren't in it.

```
sections/   the official sections, and the list of those in use
src/        the command and the app's server
web/        the app's own look, and the kit that views are drawn with
desktop/    the Mac window
skills/     what an agent reads
tools/      the skeptic: three models that look for a simpler way
test/       the end-to-end test
```

## Work on it

```sh
scripts/dev.sh      # build and restart the app at http://localhost:8155
test/e2e.sh         # about ten seconds; it uses its own folder and a stand-in for claude
```

Sections and everything in `web/` need no build. The icons in `web/icons.tsv` are [Lucide](https://lucide.dev)'s, under the license beside them; `scripts/icons.sh VERSION` fetches a newer set.

## Limits

- **Blood is an early release** and changes without notice. `package.blood` pins the version.
- **Only Claude writes drafts** from inside the app. Any agent can write reviews and edit sections.
- **Pages stay on this Mac.** Nothing is published, and nobody else can open them.

## License

[MIT](LICENSE.md). The icons are Lucide's, under [their own](web/icons.LICENSE).
