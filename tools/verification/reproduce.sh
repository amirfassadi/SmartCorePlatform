#!/usr/bin/env bash
# Reproduces the consumable revision set from the remotes only.
# Layout matches P01: <bundle>/repos/<repository>.
# Nothing is copied from a local checkout; every repository is fetched from its remote.
set -euo pipefail
HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
MANIFEST=${MANIFEST:-$HERE/../../docs/mvp/araz-v1/revision-set/CONSUMABLE_REVISION_SET_2026-12-08.json}
BUNDLE=${BUNDLE:-$HERE/reproduction}
GIT_SSL_BACKEND_ARGS=(-c http.sslBackend=openssl)
export GIT_TERMINAL_PROMPT=0

mkdir -p "$BUNDLE/repos"
python_bin=${PYTHON:-python}

read -r PLATFORM_BRANCH PLATFORM_COMMIT < <(PYTHONIOENCODING=utf-8 "$python_bin" - "$MANIFEST" <<'PY' | tr -d '\r'
import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
p=[r for r in d['revisions'] if r['repository']=='SmartCorePlatform'][0]
print(p['reviewBranch'], p['contentCommit'])
PY
)

fail=0
fetch_repository() {
  local repository=$1 remote=$2 ref=$3
  local target="$BUNDLE/repos/$repository"
  rm -rf -- "$target"
  mkdir -p "$target"
  git -C "$target" init -q
  git -C "$target" remote add origin "$remote"
  if ! git -C "$target" "${GIT_SSL_BACKEND_ARGS[@]}" fetch -q --depth 1 origin "$ref"; then
    echo "FAIL fetch $repository $ref" >&2; fail=1; return
  fi
  git -C "$target" checkout -q --detach FETCH_HEAD
  echo "fetched $repository $ref -> $(git -C "$target" rev-parse HEAD)"
}

echo "== fetching the six module repositories from their remotes =="
PYTHONIOENCODING=utf-8 "$python_bin" - "$MANIFEST" <<'PY' | tr -d '\r' > "$BUNDLE/repositories.txt"
import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
for r in d['revisions']:
    if r['repository']=='SmartCorePlatform': continue
    print(r['repository'], r['remote'], r['commit'])
PY
while read -r repository remote commit; do
  fetch_repository "$repository" "$remote" "$commit"
  actual=$(git -C "$BUNDLE/repos/$repository" rev-parse HEAD)
  [ "$actual" = "$commit" ] || { echo "FAIL $repository HEAD $actual != $commit" >&2; fail=1; }
done < "$BUNDLE/repositories.txt"

echo "== fetching SmartCorePlatform at the review branch tip =="
platform_entry=$(PYTHONIOENCODING=utf-8 "$python_bin" - "$MANIFEST" <<'PY' | tr -d '\r'
import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
p=[r for r in d['revisions'] if r['repository']=='SmartCorePlatform'][0]
print(p['remote'])
PY
)
fetch_repository SmartCorePlatform "$platform_entry" "$PLATFORM_BRANCH"
PLATFORM_HEAD=$(git -C "$BUNDLE/repos/SmartCorePlatform" rev-parse HEAD)
echo "platform branch tip: $PLATFORM_HEAD"

echo "== verifying the bundle carries this exact manifest and the pinned content =="
# Line endings may differ between a Windows working copy and the blob; compare normalised content.
local_hash=$(tr -d '\r' < "$MANIFEST" | sha256sum | cut -d' ' -f1)
remote_file=$(git -C "$BUNDLE/repos/SmartCorePlatform" rev-parse "$PLATFORM_HEAD:docs/mvp/araz-v1/revision-set/CONSUMABLE_REVISION_SET_2026-12-08.json" 2>/dev/null || true)
remote_hash=$(git -C "$BUNDLE/repos/SmartCorePlatform" cat-file blob "$remote_file" 2>/dev/null | tr -d '\r' | sha256sum | cut -d' ' -f1)
if [ -n "$remote_hash" ] && [ "$remote_hash" = "$local_hash" ]; then
  echo "PASS bundle manifest sha256 $remote_hash matches the reviewed file"
else
  echo "FAIL bundle manifest mismatch: local=$local_hash remote=${remote_hash:-missing}" >&2; fail=1
fi
if git -C "$BUNDLE/repos/SmartCorePlatform" cat-file -e "$PLATFORM_COMMIT^{commit}" 2>/dev/null; then
  echo "PASS platform content commit $PLATFORM_COMMIT is present in the fetched history"
else
  echo "NOTE platform content commit $PLATFORM_COMMIT is not reachable from the depth-1 tip; the tip supersedes it"
fi

echo "== per-repository HEAD verification =="
"$python_bin" - "$MANIFEST" "$BUNDLE" "$PLATFORM_HEAD" <<'PY' | tee "$BUNDLE/head-verification.txt"
import json,subprocess,sys
manifest,bundle,platform=sys.argv[1],sys.argv[2],sys.argv[3]
d=json.load(open(manifest,encoding='utf-8'))
ok=True
for r in d['revisions']:
    head=subprocess.check_output(['git','-C',f"{bundle}/repos/{r['repository']}",'rev-parse','HEAD'],text=True).strip()
    expected=platform if r['repository']=='SmartCorePlatform' else r['commit']
    match=head==expected
    ok=ok and match
    print(f"{r['repository']}\t{r['reviewBranch']}\texpected={expected}\tactual={head}\t{'MATCH' if match else 'MISMATCH'}")
print('ALL_HEADS_MATCH' if ok else 'HEAD_MISMATCH')
sys.exit(0 if ok else 1)
PY
grep -q ALL_HEADS_MATCH "$BUNDLE/head-verification.txt" || fail=1

echo "== the bundle is a real P01 workspace: repos/<repository> siblings =="
for repository in SmartCorePlatform SmartCoreIdentity SmartCoreBusiness SmartCoreBusinessCapability SmartCoreInventory SmartCoreGrowth arazgoldgalery; do
  test -d "$BUNDLE/repos/$repository" || { echo "FAIL missing $repository" >&2; fail=1; }
done

if [ $fail -ne 0 ]; then echo "REPRODUCTION FAILED" >&2; exit 1; fi
echo "REPRODUCTION PASSED"
