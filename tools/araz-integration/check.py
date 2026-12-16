"""Run the checks that require no database or deployed service."""
import argparse
import json
import os
from pathlib import Path
import subprocess

from candidate import verify


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("--install", action="store_true", help="Install locked npm dependencies first")
    args = parser.parse_args()
    destination = args.candidate.resolve()
    verify(destination)
    npm = "npm.cmd" if os.name == "nt" else "npm"
    modules = json.loads(Path(__file__).with_name("modules.json").read_text(encoding="utf-8"))
    failures = []
    for relative, target in modules["runtimeChecks"].items():
        directory = destination / "repos" / relative
        print(f"Checking {relative}", flush=True)
        try:
            if args.install:
                subprocess.run([npm, "ci", "--no-audit", "--no-fund"],
                               cwd=directory, check=True)
            if target == "registration-ui":
                command = ["node", "registration-ui.mjs"]
            elif target == "growth-unit":
                files = sorted(str(path.relative_to(directory))
                               for path in directory.glob("tests/*.test.js")
                               if ".integration." not in path.name)
                command = ["node", "--test", *files]
            else:
                command = [npm, "run", target]
            subprocess.run(command, cwd=directory, check=True)
        except subprocess.CalledProcessError as error:
            failures.append(f"{relative} ({error.returncode})")
    if failures:
        parser.exit(1, "Failed checks: " + ", ".join(failures) + "\n")


if __name__ == "__main__":
    main()
