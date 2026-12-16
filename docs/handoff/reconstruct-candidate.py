#!/usr/bin/env python3
"""Rebuild the exact ARAZ-01 tested candidate from the nine GitHub review branches.

Usage:
  git clone --branch review/araz-01-cloud-handoff https://github.com/amirfassadi/<repo>.git <candidate>/repos/<repo>
  for all nine repositories in docs/handoff/araz-revisions.codex-managed-panels.json

The script accepts clones with LF or CRLF line endings (it normalizes first).
  python reconstruct-candidate.py <candidate-dir>

The script reads the ledger and line-ending manifest next to this file, restores
the tested candidate line endings, copies the ledger to <candidate>/ and verifies
all 644 file SHA-256 hashes for all 9 modules.
"""
import hashlib
import importlib.util
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
LEDGER_NAME = "araz-revisions.codex-managed-panels.json"
MANIFEST = HERE / "araz-01-line-endings.json"
LEDGER = HERE / LEDGER_NAME


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def restore(data: bytes, rule) -> bytes:
    if rule == "binary":
        return data
    data = data.replace(b"\r\n", b"\n")
    if b"\r" in data:
        raise ValueError("Unexpected standalone CR in text file")
    parts = data.split(b"\n")
    if rule == "lf":
        pattern = "0" * (len(parts) - 1)
    elif rule == "crlf":
        pattern = "1" * (len(parts) - 1)
    else:
        pattern = rule["pattern"]
    if len(pattern) != len(parts) - 1:
        raise ValueError("Line-ending pattern length does not match file")
    out = bytearray()
    for line, flag in zip(parts[:-1], pattern):
        out += line + (b"\r\n" if flag == "1" else b"\n")
    out += parts[-1]
    return bytes(out)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    root = Path(sys.argv[1]).resolve()
    ledger = json.loads(LEDGER.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))["repositories"]
    verified = 0
    for repo, module in ledger.items():
        module_dir = root / "repos" / repo
        if not module_dir.is_dir():
            raise SystemExit(f"Missing repository directory: {module_dir}")
        for rel, expected in module["files"].items():
            target = module_dir / rel
            if not target.is_file():
                raise SystemExit(f"Missing file: {repo}/{rel}")
            rule = manifest[repo]["paths"][rel]
            restored = restore(target.read_bytes(), rule)
            if sha256(restored) != expected:
                raise SystemExit(f"Candidate content mismatch: {repo}/{rel}")
            target.write_bytes(restored)
            verified += 1
    (root / LEDGER_NAME).write_bytes(LEDGER.read_bytes())
    print(f"Reconstructed and verified {len(ledger)} modules and {verified} files.")


if __name__ == "__main__":
    main()
