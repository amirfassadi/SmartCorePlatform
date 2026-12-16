"""Assemble and verify a local integration candidate from the current source trees."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

MANIFEST = Path(__file__).with_name("modules.json")
EXCLUDED = {"node_modules", "bin", "obj", ".next", ".git", "test-results", "playwright-report", "__pycache__"}
SOURCE_ROOTS = {
    ".github", "app", "contracts", "database", "deploy", "docs", "e2e",
    "public", "scripts", "src", "test", "tests", "tools", "web"
}
RECORD = "araz-revisions.json"


def git(directory, *args):
    return subprocess.check_output(["git", "-C", str(directory), *args])


def source_file(path):
    if set(path.parts) & EXCLUDED:
        return False
    if len(path.parts) > 1 and path.parts[0] not in SOURCE_ROOTS:
        return False
    if "deploy" in path.parts and any(part.startswith("static-review-") for part in path.parts):
        return False
    if path.name.startswith(".env") and not path.name.endswith(".example"):
        return False
    return path.suffix.lower() not in {".log", ".pfx", ".key", ".pem", ".sqlite", ".zip", ".gz"}


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def assemble(workspace, destination):
    repositories = json.loads(MANIFEST.read_text(encoding="utf-8"))["repositories"]
    if destination.exists() or destination.is_relative_to(workspace / "repos"):
        raise ValueError("Choose a new destination outside the source repositories.")
    destination.mkdir(parents=True)
    record = {}
    for repository, role in repositories.items():
        source = workspace / "repos" / repository
        revision = git(source, "rev-parse", "HEAD").decode().strip()
        paths = git(source, "ls-files", "-z", "--cached", "--others", "--exclude-standard")
        files = {}
        for entry in sorted(set(paths.decode("utf-8").split("\0")) - {""}):
            relative = Path(entry)
            origin = source / relative
            if not source_file(relative) or not origin.is_file():
                continue
            if not origin.resolve().is_relative_to(source.resolve()) or origin.is_symlink():
                raise ValueError(f"Unexpected file link: {origin}")
            target = destination / "repos" / repository / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(origin, target)
            files[relative.as_posix()] = digest(target)
        record[repository] = {"role": role, "baseCommit": revision, "files": files}
        if git(source, "rev-parse", "HEAD").decode().strip() != revision:
            raise ValueError(f"HEAD moved during assembly: {repository}")
    (destination / RECORD).write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")


def verify(destination):
    record = json.loads((destination / RECORD).read_text(encoding="utf-8"))
    for repository, module in record.items():
        for name, expected in module["files"].items():
            file = destination / "repos" / repository / name
            if not file.is_file() or digest(file) != expected:
                raise ValueError(f"Candidate content mismatch: {repository}/{name}")
    print(f"Verified {len(record)} modules and {sum(len(m['files']) for m in record.values())} files.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("assemble")
    create.add_argument("workspace", type=Path)
    create.add_argument("destination", type=Path)
    check = commands.add_parser("verify")
    check.add_argument("destination", type=Path)
    args = parser.parse_args()
    if args.command == "assemble":
        assemble(args.workspace.resolve(), args.destination.resolve())
    verify(args.destination.resolve())


if __name__ == "__main__":
    main()
