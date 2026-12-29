#!/bin/bash
# Runs the whole thing the way an agent and a person do, on a made-up repository, with its own home, its own copy of the
# library, and a stand-in for `claude`. It touches nothing outside its folder.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
root=$PWD; T=$(mktemp -d); port=${PORT:-8197}; url=http://localhost:$port
pass=0; failed=0
ok() { pass=$((pass + 1)); }
no() { failed=$((failed + 1)); echo "FAIL $1"; [ -z "${2:-}" ] || printf '     %s\n' "${2:0:600}"; }
is() { if [ "$2" = "$3" ]; then ok; else no "$1" "wanted: $3 / got: $2"; fi; }
has() { if grep -qF -- "$3" <<<"$2"; then ok; else no "$1" "no \"$3\" in: $2"; fi; }
hasnt() { if grep -qF -- "$3" <<<"$2"; then no "$1" "found \"$3\""; else ok; fi; }

mkdir -p build "$T/lib" "$T/bin" "$T/shop" "$T/home"
blood build fivek.main -o "$T/lib/5k" >/dev/null
cp -R sections "$T/lib/sections"; cp -R web "$T/lib/web"
export GIT_CONFIG_GLOBAL="$T/gitconfig" GIT_CONFIG_SYSTEM=/dev/null
printf '[user]\n name = Test\n email = test@example.com\n[init]\n defaultBranch = main\n[commit]\n gpgsign = false\n' >"$GIT_CONFIG_GLOBAL"
git -C "$T/lib" init -q; git -C "$T/lib" add sections; git -C "$T/lib" commit -qm "The sections"

# Stands in for `claude`: edits the draft it is started in, as asked, and answers in the same format.
cat >"$T/bin/claude" <<'C'
#!/bin/bash
ask=$(cat); printf '%s\n' "$*" >>"$FAKE_LOG"
say() { printf '{"type":"result","subtype":"%s","is_error":%s,"result":"%s","session_id":"s-1"}\n' "$1" "$2" "$3"; }
printf '{"type":"system","session_id":"s-1"}\n'
case "$ask" in
  *"please fail"*) say error_during_execution true "Out of credit"; exit 1 ;;
  *"point nowhere"*) echo '{"look":[{"file":"gone.ts","from":1,"to":2}]}' >data.json; say success false "Done"; exit 0 ;;
  *"isn't there"*|*"aren't there"*) echo '{"now":"Mended"}' >data.json; say success false "Mended it." ;;
  *"Add a new section"*) printf -- '---\ntitle: Risky words\nicon: siren\nasks: Which words?\n---\nList them.\n' >section/section.md; echo 'view((d, kit) => kit.html`<p>risky</p>`);' >section/view.js; echo '{"words":[]}' >section/example.json; echo '{"words":["drop"]}' >data.json; say success false "Added it." ;;
  *) echo "// asked: changed" >>section/view.js; say success false "Changed it." ;;
esac
C
# Stands in for T3 Code's command: two threads, one of which opened pull request 7.
cat >"$T/bin/t3" <<'C'
#!/bin/bash
printf '%s\n' "$*" >>"$FAKE_LOG.t3"
one='{"threadId":"t-build","title":"Build totals","link":"https://t3.example/t-build","status":"completed","parentThreadId":null,"pullRequests":[{"repository":"acme/shop","number":7,"source":"created"}]}'
two='{"threadId":"t-other","title":"Something else","link":"https://t3.example/t-other","status":"completed","parentThreadId":null,"pullRequests":[]}'
case "$1 $2 $3" in
  "thread list "*) echo "[$two,$one,{\"threadId\":\"t-child\",\"title\":\"Helper\",\"parentThreadId\":\"t-build\"}]" ;;
  "thread show t-build") echo "{\"thread\":$one}" ;;
  "thread show t-other") echo "{\"thread\":$two}" ;;
  "thread send t-"*) cat >"$FAKE_LOG.asked"; if grep -q break "$FAKE_LOG.asked"; then echo "The run failed" >&2; exit 1; fi; echo "Because it is **simpler**." ;;
  *) exit 1 ;;
esac
C
chmod +x "$T/bin/claude" "$T/bin/t3"; export FIVEK_T3="$T/bin/t3" T3CODE_THREAD_ID=t-other; export PATH="$T/bin:$PATH" FAKE_LOG="$T/claude.log"; : >"$FAKE_LOG"

k() { "$T/lib/5k" "$@" --home "$T/home" --library "$T/lib/sections"; }
post() { curl -s -X POST -H 'X-5k: 1' -H 'Content-Type: application/json' "$url$1" -d "${2:-{\}}"; }
trap 'kill ${server:-0} 2>/dev/null; wait 2>/dev/null; rm -rf "$T"' EXIT

# A repository with a branch, and work that isn't committed.
cd "$T/shop"; git init -q; mkdir src
printf 'export const a = 1;\nexport const b = 2;\n' >src/cart.ts; printf 'secret\n' >.env; echo .env >.gitignore
git add -A; git commit -qm Start; git checkout -qb feat/Totals
printf 'export const a = 1;\nexport const b = 3;\nexport const c = 4;\n' >src/cart.ts; git commit -qam "Add totals"
printf 'export const d = 5;\n' >src/new.ts
index=$(git status --porcelain)
out=$(k start --repo "$T/shop" --agent test); R=shop-feat-totals
has "start names the review" "$out" "Review \`$R\`, look 1"
has "work that isn't committed counts" "$out" "2 files"
is "the checkout is left alone" "$(git status --porcelain)" "$index"
has "start lists sections to write" "$out" '`how-it-works`'
hasnt "a section that doesn't apply isn't asked for" "$out" '`data` Stored data:'
has "and start says why" "$out" '- `data`: no changed file matches'
hasnt "ignored files stay out" "$(git ls-tree -r --name-only "refs/5k-pr-review/$R")" ".env"

# Writing
echo '{"now":"x","look":[{"title":"t","why":"w","file":"src/new.ts","from":1,"to":1}]}' >"$T/gist.json"
has "a good section is shown" "$(k put $R gist "$T/gist.json")" "is on the page"
echo '{"look":[{"file":"src/new.ts","from":1,"to":9}]}' >"$T/bad.json"
has "lines that aren't there are refused" "$(k put $R gist "$T/bad.json" 2>&1 || true)" "The file has 1 lines"
echo '{"look":[{"deep":[{"file":"nope.ts","from":1,"to":1}]}]}' >"$T/bad.json"
has "files that aren't there are refused, at any depth" "$(k put $R gist "$T/bad.json" 2>&1 || true)" "there is no nope.ts"
echo '{"x":[{"file":"src/cart.ts","from":1,"to":2,"side":"base"}]}' >"$T/old.json"
has "code from before can be shown" "$(k put $R choices "$T/old.json")" "is on the page"
echo '{oops' >"$T/bad.json"
has "broken JSON is refused" "$(k put $R gist "$T/bad.json" 2>&1 || true)" "not valid JSON"
has "a review can't be done early" "$(k done $R 2>&1 || true)" "Still to write"
for s in how-it-works interfaces proof loose-ends another-way principles; do k skip $R $s "Nothing to show" >/dev/null; done
has "then it can" "$(k done $R)" "Done"
for i in 1 2 3 4 5 6; do k begin $R gist & done; wait; k put $R gist "$T/gist.json" >/dev/null
is "commands at once don't lose each other's work" "$(jq '.parts|length' "$T/home/reviews/$R/review.json")" 10

# A second look asks only for what moved.
sleep 1.2 # The clock moving on is not the code moving on.
has "nothing moved, nothing to write" "$(k start --repo "$T/shop" | grep -c '`gist`' || true)" 0
echo 'export const e = 6;' >>src/new.ts
out=$(k start --repo "$T/shop")
is "what was written is still there to read" "$(jq -r .now "$T/home/reviews/$R/parts/gist.json")" x
has "the second look says what moved" "$out" "src/new.ts (+1 -0)"; has "and asks for it again" "$out" "the code moved since"
k put $R gist "$T/gist.json" >/dev/null

# The app
"$T/lib/5k" serve --port "$port" --home "$T/home" --library "$T/lib/sections" >"$T/serve.log" 2>&1 & server=$!
for _ in $(seq 40); do curl -sf -o /dev/null $url/ && break; sleep 0.1; done
has "the list shows it" "$(curl -s $url/)" "Add totals"
has "the page opens" "$(curl -s $url/r/$R/gist)" "/frame/$R/gist"
code=$(curl -s "$url/api/code/$R?path=src/cart.ts&from=1&to=3")
is "code comes from Git, with new lines marked" "$(jq -c '[.lines[].added]' <<<"$code")" '[false,true,true]'
is "and from before" "$(curl -s "$url/api/code/$R?path=src/cart.ts&side=base&from=2&to=2" | jq -r '.lines[0].text')" 'export const b = 2;'
is "a file outside the repository can't be read" "$(curl -s "$url/api/code/$R?path=../../gitconfig" | jq .ok)" false
is "nor one that was never committed" "$(curl -s "$url/api/code/$R?path=.env" | jq .ok)" false
is "names can't leave the folder" "$(curl -s -o /dev/null -w '%{http_code}' --path-as-is "$url/media/$R/..%2Freview.json")" 400
is "another host name is refused" "$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: evil.example' $url/)" 403
is "a request from another page is refused" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $url/api/section/gist/off)" 403
frame=$(curl -si "$url/frame/$R/gist")
is "a review is tied to the thread it runs in" "$(jq -r .thread "$T/home/reviews/$R/review.json")" t-other
has "a view runs in a sandbox" "$frame" "sandbox allow-scripts; default-src 'none'"
hasnt "without this page's rights" "$frame" "allow-same-origin"
echo '{"now":"</script><script>alert(1)</script>"}' >"$T/x.json"; k put $R gist "$T/x.json" >/dev/null
hasnt "data can't break out of its element" "$(curl -s "$url/frame/$R/gist")" "<script>alert"

echo 'export const f = 7;' >>src/new.ts; k start --repo "$T/shop" >/dev/null
has "the last version shows while the next is written" "$(curl -s $url/r/$R/gist)" "This is the last version"; has "with its content" "$(curl -s $url/r/$R/gist)" "/frame/$R/gist"
k put $R gist "$T/gist.json" >/dev/null

# Changing a section by asking
settle() { for _ in $(seq 100); do s=$(jq -r .state "$1/draft.json"); [ "$s" = working ] || break; sleep 0.1; done; echo "$s"; }
latest() { ls -td "$T/home/drafts/"*"$1" | head -1; }
is "asking starts a draft" "$(post /api/ask/$R '{"section":"gist","text":"Make it better"}' | jq .ok)" true
d=$(latest gist); is "which gets ready" "$(settle "$d")" ready; id=$(basename "$d")
hasnt "the official section isn't touched yet" "$(cat "$T/lib/sections/gist/view.js")" "asked:"
has "the draft shows on the page" "$(curl -s $url/r/$R/gist)" "draft=$id"
has "Claude gets no tools that run or fetch" "$(cat "$FAKE_LOG")" "--tools Read,Edit,Write,Glob,Grep"
is "a second draft of it has to wait" "$(post /api/ask/$R '{"section":"gist","text":"And this"}' | jq .ok)" false
post /api/ask/$R "{\"section\":\"gist\",\"draft\":\"$id\",\"text\":\"More\"}" >/dev/null; is "asking again goes on" "$(settle "$d")" ready
has "in the same conversation" "$(tail -1 "$FAKE_LOG")" "--resume s-1"
echo junk >"$T/lib/unrelated"; git -C "$T/lib" add unrelated
before=$(git -C "$T/lib" rev-parse HEAD)
has "keeping it" "$(post "/api/draft/$id/keep")" "Every review from now on"
is "is one commit" "$(git -C "$T/lib" rev-parse HEAD~1)" "$before"
is "of that section alone" "$(git -C "$T/lib" show --name-only --format= HEAD)" sections/gist/view.js
hasnt "with nobody added as an author" "$(git -C "$T/lib" log -1 --format=%B)" "Co-Authored-By"
git -C "$T/lib" rm -q --cached unrelated; rm "$T/lib/unrelated"
is "and can be undone" "$(post "/api/undo/$(git -C "$T/lib" rev-parse HEAD)" | jq .ok)" true
hasnt "which puts it back" "$(cat "$T/lib/sections/gist/view.js")" "asked:"
is "the first commit can't be undone" "$(post "/api/undo/$(git -C "$T/lib" rev-list --max-parents=0 HEAD)" | jq .ok)" false

post /api/ask/$R '{"section":"gist","text":"Clash"}' >/dev/null; d=$(latest gist); settle "$d" >/dev/null; echo "// by hand" >>"$T/lib/sections/gist/view.js"
has "a section somebody changed meanwhile isn't overwritten" "$(post "/api/draft/$(basename "$d")/keep")" "changed while the draft was open"
post "/api/draft/$(basename "$d")/discard" >/dev/null; git -C "$T/lib" checkout -q sections

post /api/ask/$R '{"section":"choices","text":"please fail"}' >/dev/null; d=$(latest choices); is "a failure is a failure" "$(settle "$d")" failed
has "and says why" "$(jq -r '.said[-1].text' "$d/draft.json")" "Out of credit"; post "/api/draft/$(basename "$d")/discard" >/dev/null
sleep 1; post /api/ask/$R '{"section":"choices","text":"point nowhere"}' >/dev/null; d=$(latest choices); is "a wrong pointer is sent back to be fixed" "$(settle "$d")" ready
has "before anyone sees it" "$(cat "$d/work/data.json")" Mended; post "/api/draft/$(basename "$d")/discard" >/dev/null

post /api/ask/$R '{"text":"Risky words"}' >/dev/null; d=$(latest new); is "a new section" "$(settle "$d")" ready
siren=$(grep '^siren	' "$root/web/icons.tsv" | cut -f3)
has "a draft shows the icon it chose" "$(curl -s $url/r/$R/gist)" "$siren"
has "Claude can search the icons" "$(cat "$d/work/icons.txt")" "siren: "
cp "$d/work/section/section.md" "$T/risky.md"; sed -i '' 's/icon: siren/icon: no-such-icon/' "$d/work/section/section.md"
post /api/ask/$R "{\"draft\":\"$(basename "$d")\",\"text\":\"More\"}" >/dev/null; is "an icon that isn't there is sent back" "$(settle "$d")" failed
has "with the reason" "$(jq -r '.said[-1].text' "$d/draft.json")" 'no icon called "no-such-icon"'
cp "$T/risky.md" "$d/work/section/section.md"; post /api/ask/$R "{\"draft\":\"$(basename "$d")\",\"text\":\"More\"}" >/dev/null; settle "$d" >/dev/null
post "/api/draft/$(basename "$d")/keep" >/dev/null
is "joins the end of the list" "$(tail -1 "$T/lib/sections/order")" risky-words
has "and this review" "$(curl -s $url/r/$R)" "Risky words"

sleep 1; libhead=$(git -C "$T/lib" rev-parse HEAD); shophead=$(git rev-parse HEAD)
post /api/ask/$R '{"section":"gist","scope":"repo","text":"Only here"}' >/dev/null; d=$(latest gist); settle "$d" >/dev/null
has "a change for one repository" "$(post "/api/draft/$(basename "$d")/keep")" "for you to commit"
is "goes in that repository" "$(tail -1 .fabrica/5k-pr-review/sections/gist/view.js)" "// asked: changed"
is "leaves the library alone" "$(git -C "$T/lib" rev-parse HEAD)" "$libhead"; is "and doesn't commit there" "$(git rev-parse HEAD)" "$shophead"
has "the page says whose it is" "$(curl -s $url/r/$R/gist)" "Only shop"

# The rules come from the project's sources, the newest first, with its own in their place.
rules() { mkdir -p "$(dirname "$1")"; printf -- '---\ntitle: "%s"\nwhenToRead: "%s"\n---\nText\n' "$2" "$3" >"$1"; }
git init -q "$T/rulebook"; rules "$T/rulebook/rules/practices/code-design/one-home.md" "One home" Always; rules "$T/rulebook/rules/practices/code-design/ours.md" "Theirs" Always; rules "$T/rulebook/rules/practices/writing/voice.md" Voice Never; rules "$T/rulebook/rules/techs/go/errors.md" "Go errors" Go
git -C "$T/rulebook" add -A; git -C "$T/rulebook" commit -qm Rules; git config --global "url.file://$T/rulebook.insteadOf" https://rules.example/book.git
mkdir -p .trailguide; printf 'sources:\n  house:\n    repository: https://rules.example/book.git\n    ref: release/1\n  sly:\n    repository: "ext::sh -c id"\nrules:\n  include:\n    - house:practices/code-design/*\n    - house:techs/go/*\n' >.trailguide/config.yaml
rules .trailguide/rules/practices/code-design/ours.md "Ours" Always
out=$(k rules $R); has "a rule from the library" "$out" "One home. Applies: Always"; has "the project's own wins" "$out" "Ours"; hasnt "over the library's" "$out" "Theirs"
hasnt "a group it doesn't take in is left out" "$out" Voice; hasnt "and so is technology" "$out" "Go errors"
rules "$T/rulebook/rules/practices/code-design/newest.md" "Brand new" Always; git -C "$T/rulebook" add -A; git -C "$T/rulebook" commit -qm More; rm -f "$T"/home/rules/*.at
has "a rule counts once it is merged" "$(k rules $R)" "Brand new"

# Asking the thread that built it
heard() { for _ in $(seq 60); do [ "$(jq '[.[]|select(.state=="waiting")]|length' "$T/home/reviews/$R/talk.json" 2>/dev/null)" = 0 ] && [ "$(jq length "$T/home/reviews/$R/talk.json")" = "$1" ] && return; sleep 0.1; done; }
has "threads can be listed, without their helpers" "$(curl -s $url/api/threads/$R | jq -c '[.[].threadId]')" '["t-other","t-build"]'
is "another can be chosen" "$(post /api/thread/$R/use '{"thread":"t-build"}' | jq .ok)" true
is "but not one that isn't there" "$(post /api/thread/$R/use '{"thread":"--help"}' | jq .ok)" false
post /api/thread/$R/ask '{"section":"gist","text":"Why this way?"}' >/dev/null; heard 2
has "a question reaches the thread" "$(cat "$FAKE_LOG.asked")" "Why this way?"; has "with where it came from" "$(cat "$FAKE_LOG.asked")" "/r/$R/gist"
has "and the reply is on the page" "$(curl -s $url/r/$R/gist)" "<strong>simpler</strong>"
post /api/thread/$R/ask '{"section":"gist","text":"break"}' >/dev/null; heard 4; has "a failure is told" "$(jq -r '.[-1].text' "$T/home/reviews/$R/talk.json")" "The run failed"
is "an empty question isn't sent" "$(post /api/thread/$R/ask '{"text":" "}' | jq .ok)" false
k start --repo "$T/shop" >/dev/null; is "the chosen thread stays" "$(jq -r .thread "$T/home/reviews/$R/review.json")" t-build

# A repository's own settings
mkdir -p .fabrica/5k-pr-review/sections/house; printf -- '---\ntitle: House rules\nasks: Are they kept?\n---\nCheck.\n' >.fabrica/5k-pr-review/sections/house/section.md
printf 'sections:\n  off: [screens, proof]\n  order: [house]\nnotes: Say resident.\n' >.fabrica/5k-pr-review/settings.yaml
out=$(k start --repo "$T/shop"); list=$(k sections --repo "$T/shop" | grep -v '^ ')
has "its own section is asked for" "$out" "House rules"; has "its notes are passed on" "$out" "Say resident."
is "it comes first" "$(head -1 <<<"$list" | cut -d' ' -f1)" house; hasnt "what it turned off is off" "$list" "proof"
echo '{"blocks":[{"kind":"text","text":"Yes"}]}' >"$T/house.json"; k put $R house "$T/house.json" >/dev/null
has "a section without a view still shows" "$(curl -s $url/view/$R/house)" "kit.blocks"

# Settings
set_to() { post /api/settings "{\"set\":\"$1\",\"to\":\"$2\",\"repo\":\"${3:-}\"}" | jq .ok; }
has "T3 Code is noticed" "$(curl -s $url/settings/thread)" "Connected"
has "asking the thread is offered" "$(curl -s $url/r/$R/gist)" 'id="open-thread"'
is "it can be turned off" "$(set_to thread off)" true; hasnt "and is gone" "$(curl -s $url/r/$R/gist)" 'id="open-thread"'
has "sections are told" "$(curl -s $url/frame/$R/gist)" '"thread":false'; set_to thread on >/dev/null
is "a setting that isn't there is refused" "$(set_to home /tmp)" false; is "and a model that isn't" "$(set_to model gpt)" false
set_to model claude-opus-5-6 >/dev/null; post /api/ask/$R '{"section":"choices","text":"With a model"}' >/dev/null; d=$(latest choices); settle "$d" >/dev/null; has "the chosen model writes drafts" "$(tail -1 "$FAKE_LOG")" "--model claude-opus-5-6"; post "/api/draft/$(basename "$d")/discard" >/dev/null
for p in "" /thread /sections /reviewers /repo.shop; do is "Settings$p opens" "$(curl -s -o /dev/null -w '%{http_code}' $url/settings$p)" 200; done
is "and nothing else does" "$(curl -s -o /dev/null -w '%{http_code}' $url/settings/repo.nowhere)" 404
committed=$(cat .fabrica/5k-pr-review/settings.yaml)
set_to section.choices off shop >/dev/null; set_to section.proof on shop >/dev/null; set_to notes "Look at money first." shop >/dev/null
out=$(k start --repo "$T/shop"); parts=$(jq -c '[.parts[].id]' "$T/home/reviews/$R/review.json"); list=$(k sections --repo "$T/shop" | grep -v '^ ')
hasnt "a section turned off here is off" "$list" choices; has "one the repository turned off can be on" "$list" proof
has "notes from both are passed on" "$out" "Say resident."; has "mine too" "$out" "Look at money first."
is "the repository's file isn't touched" "$(cat .fabrica/5k-pr-review/settings.yaml)" "$committed"
has "they can be copied for everybody" "$(curl -s $url/settings/repo.shop)" "off: [screens, choices]"
is "a branch can't be an option for Git" "$(set_to base --help shop)" false
set_to section.choices on shop >/dev/null; is "back to how it was leaves nothing behind" "$(jq -c .off "$T/home/repos/shop.json")" '[]'

# Keeping up with others, and sharing.
git clone -q --bare "$T/lib" "$T/origin.git"; git -C "$T/lib" remote add origin "$T/origin.git"; git -C "$T/lib" fetch -q; git -C "$T/lib" branch -q -u origin/main
git clone -q "$T/origin.git" "$T/other"; echo "// theirs" >>"$T/other/sections/gist/view.js"; git -C "$T/other" commit -qam Theirs; git -C "$T/other" push -q
rm -f "$T/home/pulled"; k start --repo "$T/shop" >/dev/null; has "a review brings in what others changed" "$(tail -1 "$T/lib/sections/gist/view.js")" theirs
sleep 1; post /api/ask/$R '{"section":"interfaces","text":"Mine"}' >/dev/null; d=$(latest interfaces); settle "$d" >/dev/null; set_to push on >/dev/null
has "what is kept is shared" "$(post "/api/draft/$(basename "$d")/keep")" "It is shared too"; is "with everybody" "$(git -C "$T/origin.git" log -1 --format=%H main)" "$(git -C "$T/lib" rev-parse HEAD)"; set_to push off >/dev/null

# Arranging
post /api/section/loose-ends/off >/dev/null; hasnt "a section can be turned off" "$(cat "$T/lib/sections/order")" loose-ends
[ -d "$T/lib/sections/loose-ends" ] && ok || no "its folder stays"
post /api/section/loose-ends/on >/dev/null; has "and on again" "$(cat "$T/lib/sections/order")" loose-ends
post /api/section/loose-ends/up >/dev/null; is "and moved" "$(tail -1 "$T/lib/sections/order")" risky-words
is "each is saved" "$(git -C "$T/lib" status --porcelain -uno)" ""

# An installed copy of the skill runs the checkout's command, and says what to do when there is none.
mkdir -p "$T/copy"; cp "$root/skills/5k-pr-review/run" "$T/copy/run"; mkdir -p "$T/lib/build"; cp "$T/lib/5k" "$T/lib/build/5k-pr-review"
echo "$T/lib/sections" >"$T/home/library"; has "a copy of the skill finds the checkout" "$(FIVEK_ALONE=1 FIVEK_HOME="$T/home" "$T/copy/run" sections --home "$T/home" --library "$T/lib/sections")" "how-it-works"
# It starts the app's server when there is none, and still lets go of whoever is reading what it prints.
(FIVEK_PORT=$((port + 1)) FIVEK_HOME="$T/home" "$T/copy/run" list --home "$T/home" --library "$T/lib/sections" | cat >"$T/listed") & reader=$!
for _ in $(seq 50); do kill -0 $reader 2>/dev/null || break; sleep 0.2; done
kill -0 $reader 2>/dev/null && no "run doesn't wait for the server it starts" || ok
has "and prints its answer" "$(cat "$T/listed")" "$R"
for _ in $(seq 30); do curl -sf -o /dev/null "http://localhost:$((port + 1))/api/stamp" && break; sleep 0.1; done
is "with the server up" "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$((port + 1))/")" 200
kill $(lsof -tiTCP:$((port + 1)) -sTCP:LISTEN) $reader 2>/dev/null || true
has "or says how to set it up" "$(FIVEK_HOME="$T/none" "$T/copy/run" sections 2>&1 || true)" "git clone https://github.com/fabricahq/5k"

# Every official section draws its own example, and its code parses.
for s in "$root"/sections/*/; do s=$(basename "$s"); [ -f "$root/sections/$s/section.md" ] || continue; jq -e . "$root/sections/$s/example.json" >/dev/null && ok || no "$s: example.json"; has "$s: example frame" "$(curl -s "$url/frame/example/$s")" "/view/example/$s"; done
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if [ -x "$chrome" ]; then
  for s in $(cat "$root/sections/order"); do
    page=$("$chrome" --headless --disable-gpu --user-data-dir="$T/chrome" --virtual-time-budget=2000 --dump-dom "$url/frame/example/$s" 2>/dev/null)
    hasnt "$s: draws without a mistake" "$page" 'class="k-trouble"'; hasnt "$s: draws something" "$page" '<div id="root"></div>'
  done
else echo "Chrome isn't here, so no view was drawn."; fi

echo "$pass passed, $failed failed"; [ "$failed" = 0 ]
