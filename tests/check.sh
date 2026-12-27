#!/bin/bash
# Runs every check on the app. The pre-push hook runs this; a push only goes through if it passes.
#   bash tests/check.sh          everything (about 5 minutes)
#   bash tests/check.sh quick    build + lint only (seconds)
set -u
cd "$(dirname "$0")/.."
FAIL=0; RESULTS=()
step(){ echo; echo "== $1"; }
record(){ if [ "$2" = 0 ]; then RESULTS+=("  ok    $1"); else RESULTS+=("  FAIL  $1"); FAIL=1; fi; }

step "index.html matches src/"; node tools/build.js --check; record "build up to date" $?
step "lint"; node tools/lint.js; record "lint" $?
step "files the app links to"; node tools/links.js; record "links and icons" $?
if [ "${1:-}" = quick ]; then printf '%s\n' "${RESULTS[@]}"; exit $FAIL; fi

[ -d tests/node_modules/chart.js ] || (cd tests && npm install --silent)
python3 tests/make-preview.py >/dev/null
# local servers: the app (8765), the sample-data preview (8766), a stand-in for Supabase (8790)
for p in 8765 8766 8790; do pkill -f "http.server $p" 2>/dev/null; pkill -f "mock-supabase.py $p" 2>/dev/null; done; sleep 0.3
python3 -m http.server 8765 --directory . >/dev/null 2>&1 &
python3 -m http.server 8766 --directory tests/out/preview >/dev/null 2>&1 &
python3 tests/mock-supabase.py 8790 >/dev/null 2>&1 &
trap 'for p in 8765 8766 8790; do pkill -f "http.server $p"; pkill -f "mock-supabase.py $p"; done 2>/dev/null' EXIT
sleep 1

run(){ # name, command...  (browser checks get one retry, so a timing hiccup isn't mistaken for a bug; a real bug fails twice)
  local name=$1; shift; step "$name"
  local out; out=$("$@" 2>&1); local rc=$?
  if [ $rc != 0 ]; then echo "$out" | grep -E "✗|debug|Error" | head -20; echo "  (failed, trying once more)"; curl -s localhost:8790/_reset >/dev/null; out=$("$@" 2>&1); rc=$?; [ $rc = 0 ] && name="$name (passed on retry)"; fi
  echo "$out" | grep -E "✗|PASSED|FAILED|passed|No problems|problem" | tail -12
  record "$name" $rc
}
curl -s localhost:8790/_reset >/dev/null
run "accounts" node tests/accounts.js
curl -s localhost:8790/_reset >/dev/null
run "admin app" node tests/admin.js
run "bug hunt" node tests/hunt.js
run "screens with sample data" node tests/regress.js http://localhost:8766/play.html
run "screens on an empty app" node tests/regress.js http://localhost:8765/index.html

# screens compared with the live version (origin/main): not a pass/fail check, just a list of what will look different
step "screens that look different from the live version"
LIVE=tests/out/live; rm -rf $LIVE; mkdir -p $LIVE/prev
if git show origin/main:index.html > $LIVE/index.html 2>/dev/null; then
  cp manifest.webmanifest icon-*.png $LIVE/ 2>/dev/null
  python3 - "$LIVE" <<'PY'
import sys,os
L=sys.argv[1];src=open('tests/make-preview.py').read().replace("os.path.join(ROOT,'index.html')",repr(os.path.join(L,'index.html'))).replace("out=os.path.join(ROOT,'tests/out/preview')","out="+repr(os.path.join(L,'prev')))
exec(compile(src,'make-preview','exec'),{'__file__':os.path.abspath('tests/make-preview.py')})
PY
  python3 -m http.server 8775 --directory $LIVE >/dev/null 2>&1 & S1=$!
  python3 -m http.server 8776 --directory $LIVE/prev >/dev/null 2>&1 & S2=$!
  sleep 1
  APP=http://localhost:8775/index.html PREV=http://localhost:8776/play.html node tests/screens.js tests/out/screens-live >/dev/null 2>&1
  node tests/screens.js tests/out/screens-new >/dev/null 2>&1
  kill $S1 $S2 2>/dev/null
  python3 tests/compare.py tests/out/screens-live tests/out/screens-new | grep -v "^  same\|^  tiny" | sed 's/IDENTICAL/  no visible changes/'
else echo "  (no live version to compare with)"; fi

echo; echo "== summary"; printf '%s\n' "${RESULTS[@]}"
[ $FAIL = 0 ] && echo "ALL CHECKS PASSED" || echo "CHECKS FAILED"
exit $FAIL
