#!/usr/bin/env python3
"""Regenerate templates/project-bindings.md from the **Bindings:** line of every control file.

Run after adding or editing a control:  python3 tools/gen-bindings-template.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTROLS = ROOT / "skill" / "controls"
OUT = ROOT / "templates" / "project-bindings.md"

HEADER = """# Project Bindings — <project name>

Maps each generic binding in the `dpdp-controls` skill to the concrete code, service, document or setting in this repo.
Generated from the control files; regenerate with `python3 dpdp-kit/tools/gen-bindings-template.py` in the kit.

How to fill it in:
- `Use in this repo`: file path, service, config key, document or console setting.
- Missing: write `none — build it`. Not applicable: `n/a — <reason>`. Not visible from the repo: `not verified — <where to check>`.
- Record every answer to a control's "Decide before building" question under that control's **Decisions**.
- Write the date and branch you verified against at the top; re-verify after large changes.

Verified against: <branch>, <date>

"""


def bindings_of(text: str) -> list[str]:
    m = re.search(r"^\*\*Bindings:\*\*(.*)$", text, re.M)
    if not m:
        return []
    line = m.group(1)
    names = re.findall(r"`([A-Za-z][A-Za-z0-9]*)`", re.sub(r"\(.*?\)", "", line))
    if not names:  # bullet-list form under the Bindings line
        tail = text[m.end():].split("\n\n", 1)[0]
        names = re.findall(r"^- `([A-Za-z][A-Za-z0-9]*)`", tail, re.M)
    seen = []
    for n in names:
        if n not in seen:
            seen.append(n)
    return seen


def main() -> None:
    parts = [HEADER]
    for f in sorted(CONTROLS.glob("[0-9][0-9]-*.md")):
        text = f.read_text()
        title = re.match(r"# Control (\d+): ([^(\n]+)", text)
        num, name = title.group(1), title.group(2).strip()
        parts.append(f"## {num} {name}\n\nStatus: <Implemented | Partial | Missing | N/A>\n\n")
        parts.append("| Binding | Use in this repo |\n|---|---|\n")
        for b in bindings_of(text):
            parts.append(f"| `{b}` | |\n")
        parts.append("\nDecisions:\n\nGaps:\n\n")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("".join(parts).rstrip() + "\n")
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
