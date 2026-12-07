#!/bin/bash
# Install or update dpdp-kit in a target repo.
#   bash dpdp-kit/install.sh <target-repo>      export to another repo
#   bash dpdp-kit/install.sh .                  (re)wire the repo that already holds the kit
# Copies the generic kit (skipped for a submodule), seeds .dpdp-kit/ from templates (never overwrites it),
# links the skill into .claude/skills, and inserts/refreshes the CLAUDE.md block.

set -euo pipefail

[ $# -eq 1 ] || { echo "usage: $0 <target-repo>" >&2; exit 1; }

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="$(cd "$1" && pwd)"
DEST="$TARGET/dpdp-kit"

# 1. Copy generic parts (skip when installing into the kit's own location)
if [ "$SRC" != "$DEST" ]; then
  mkdir -p "$DEST"
  for dir in skill templates tools; do
    rm -rf "${DEST:?}/$dir"
    cp -R "$SRC/$dir" "$DEST/"
  done
  cp "$SRC/README.md" "$SRC/install.sh" "$DEST/"
  echo "copied kit to $DEST"
fi

# 2. Expose the skill to Claude Code via a relative symlink, so kit updates flow through
SKILL_LINK="$TARGET/.claude/skills/dpdp-controls"
mkdir -p "$TARGET/.claude/skills"
if [ -L "$SKILL_LINK" ] || [ ! -e "$SKILL_LINK" ]; then
  ln -sfn ../../dpdp-kit/skill "$SKILL_LINK"
  echo "linked .claude/skills/dpdp-controls -> dpdp-kit/skill"
else
  echo "WARNING: $SKILL_LINK exists and is not a symlink — left untouched" >&2
fi

# 3. Seed the project-specific file once. It lives in the host repo, outside the kit.
mkdir -p "$TARGET/.dpdp-kit"
if [ ! -f "$TARGET/.dpdp-kit/project-bindings.md" ]; then
  cp "$DEST/templates/project-bindings.md" "$TARGET/.dpdp-kit/project-bindings.md"
  echo "seeded .dpdp-kit/project-bindings.md — fill it in (or ask Claude to assess the project)"
fi

# 4. Insert or refresh the CLAUDE.md block (between dpdp-kit:start / :end markers)
CLAUDE_MD="$TARGET/CLAUDE.md"
BLOCK="$DEST/templates/claude-md-block.md"
touch "$CLAUDE_MD"
if grep -q 'dpdp-kit:start' "$CLAUDE_MD"; then
  awk -v block="$BLOCK" '
    /dpdp-kit:start/ { while ((getline line < block) > 0) print line; skip = 1; next }
    /dpdp-kit:end/   { skip = 0; next }
    !skip' "$CLAUDE_MD" > "$CLAUDE_MD.tmp" && mv "$CLAUDE_MD.tmp" "$CLAUDE_MD"
  echo "refreshed DPDP block in CLAUDE.md"
else
  { cat "$BLOCK"; echo; cat "$CLAUDE_MD"; } > "$CLAUDE_MD.tmp" && mv "$CLAUDE_MD.tmp" "$CLAUDE_MD"
  echo "added DPDP block to CLAUDE.md"
fi

# 5. Warn if anything the team must commit is gitignored
if git -C "$TARGET" rev-parse --git-dir >/dev/null 2>&1; then
  for p in .dpdp-kit/project-bindings.md .claude/skills/dpdp-controls; do
    if git -C "$TARGET" check-ignore -q "$p"; then
      echo "WARNING: $p is gitignored — add '!$p' to .gitignore so teammates get it" >&2
    fi
  done
fi
