#!/usr/bin/env bash
# Reproduces the consumable revision set from the remotes only.
# Layout matches P01: <bundle>/repos/<repository>.
# Nothing is copied from a local checkout; every repository is fetched from its remote.
#
# Pinning: every repository, including SmartCorePlatform, is fetched at a full external SHA
# from the manifest. The Platform pin therefore does not depend on the branch that carries
# this script, and no commit has to name its own hash.
set -euo pipefail
HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
MANIFEST=${MANIFEST:-$HERE/../../docs/mvp/araz-v1/revision-set/CONSUMABLE_REVISION_SET_2026-12-08.json}
BUNDLE=${BUNDLE:-$HERE/reproduction}
GIT_SSL_BACKEND_ARGS=(-c http.sslBackend=openssl)
export GIT_TERMINAL_PROMPT=0

mkdir -p "$BUNDLE/repos"
python_bin=${PYTHON:-python}

manifest_field() {
  # manifest_field <repository> <field>
  PYTHONIOENCODING=utf-8 "$python_bin" - "$MANIFEST" "$1" "$2" <<'PY' | tr -d '\r'
import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
r=[x for x in d['revisions'] if x['repository']==sys.argv[2]]
print(r[0][sys.argv[3]] if r and sys.argv[3] in r[0] else '')
PY
}

fail=0
fetch_repository() {
  local repository=$1 remote=$2 ref=$3
  local target="$BUNDLE/repos/$repository"
  case "$target" in
    "$BUNDLE"/repos/?*) ;;
    *) echo "refusing to remove $target (outside $BUNDLE/repos)" >&2; return 1 ;;
  esac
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

echo "== fetching SmartCorePlatform at its pinned full SHA =="
PLATFORM_PIN=$(manifest_field SmartCorePlatform commit)
PLATFORM_EARLIER_PIN=$(manifest_field SmartCorePlatform contentCommit)
PLATFORM_REMOTE=$(manifest_field SmartCorePlatform remote)
if ! printf '%s' "$PLATFORM_PIN" | grep -Eq '^[0-9a-f]{40}$'; then
  echo "FAIL SmartCorePlatform must be pinned to a full 40-character SHA; found '${PLATFORM_PIN}'" >&2
  exit 1
fi
fetch_repository SmartCorePlatform "$PLATFORM_REMOTE" "$PLATFORM_PIN"
PLATFORM_HEAD=$(git -C "$BUNDLE/repos/SmartCorePlatform" rev-parse HEAD)
if [ "$PLATFORM_HEAD" != "$PLATFORM_PIN" ]; then
  echo "FAIL SmartCorePlatform HEAD $PLATFORM_HEAD != pinned $PLATFORM_PIN" >&2
  fail=1
else
  echo "PASS SmartCorePlatform is at the pinned external SHA $PLATFORM_PIN"
fi
if [ -n "$PLATFORM_EARLIER_PIN" ]; then
  echo "NOTE the manifest also records contentCommit $PLATFORM_EARLIER_PIN (the revision that introduced the manifest)"
fi

echo "== verifying the manifest carried by the pinned Platform tree =="
# The pin is external, so the consumed tree cannot contain the revision of the manifest that
# records it. What is checked instead: the pinned tree carries a manifest, and its six module
# pins are exactly the pins of the reviewed manifest in this checkout.
manifest_check=$(PYTHONIOENCODING=utf-8 "$python_bin" - "$MANIFEST" "$BUNDLE/repos/SmartCorePlatform" "$PLATFORM_PIN" <<'PY'
import hashlib,json,os,sys
reviewed_path,bundle,platform_pin=sys.argv[1],sys.argv[2],sys.argv[3]
rel=os.path.join('docs','mvp','araz-v1','revision-set','CONSUMABLE_REVISION_SET_2026-12-08.json')
fetched=os.path.join(bundle,rel)

def normalised_hash(path):
    with open(path,'rb') as f:
        return hashlib.sha256(f.read().replace(b'\r\n',b'\n')).hexdigest()

print(f"reviewed manifest sha256: {normalised_hash(reviewed_path)}")
if not os.path.exists(fetched):
    print('FAIL the pinned Platform tree does not carry the consumable manifest')
    sys.exit(1)
print(f"manifest in the pinned tree sha256: {normalised_hash(fetched)}")

reviewed=json.load(open(reviewed_path,encoding='utf-8'))
carried=json.load(open(fetched,encoding='utf-8'))
reviewed_pins={r['repository']:r.get('commit') for r in reviewed['revisions'] if r['repository']!='SmartCorePlatform'}
carried_pins={r['repository']:r.get('commit') for r in carried['revisions'] if r['repository']!='SmartCorePlatform'}
ok=True
for repository in sorted(reviewed_pins):
    expected=reviewed_pins[repository]
    actual=carried_pins.get(repository)
    match=expected==actual
    ok=ok and match
    print(f"{repository}\treviewed={expected}\tcarried={actual}\t{'MATCH' if match else 'MISMATCH'}")
print(f"platform\treviewed={platform_pin}\tcarried={carried_pins.get('SmartCorePlatform','(absent)')}\toutside the tree by design")
print('MANIFEST_PINS_MATCH' if ok else 'MANIFEST_PINS_MISMATCH')
sys.exit(0 if ok else 1)
PY
) || fail=1
printf '%s\n' "$manifest_check"
grep -q MANIFEST_PINS_MATCH <<<"$manifest_check" || fail=1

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
