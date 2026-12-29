#!/bin/sh
# Builds and (re)starts the app from this checkout. Changes to sections/ and web/ need neither: the page picks them up.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
port="${1:-8155}"
mkdir -p build
blood build fivek.main -o build/5k-pr-review.new
mv build/5k-pr-review.new build/5k-pr-review
pids=$(lsof -tiTCP:"$port" -sTCP:LISTEN || true)
[ -z "$pids" ] || kill $pids
sleep 0.3
nohup build/5k-pr-review serve --port "$port" >build/serve.log 2>&1 &
for _ in 1 2 3 4 5 6 7 8 9 10; do curl -sf -o /dev/null "http://localhost:$port/" && { echo "http://localhost:$port"; exit 0; }; sleep 0.3; done
cat build/serve.log; exit 1
