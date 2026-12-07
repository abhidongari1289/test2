#!/bin/bash
# Install or update security-kit in a target repo.
#   bash security-kit/install.sh <target-repo>      export to another repo
#   bash security-kit/install.sh .                  (re)wire the repo that already holds the kit
# Copies the generic kit (skipped for a submodule), seeds .security-kit/ from templates (never overwrites it), registers the
# Claude Code hook in .claude/settings.json, and inserts/refreshes the CLAUDE.md block.

set -euo pipefail

[ $# -eq 1 ] || { echo "usage: $0 <target-repo>" >&2; exit 1; }
command -v jq >/dev/null || { echo "jq is required (brew install jq / apt install jq)" >&2; exit 1; }

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="$(cd "$1" && pwd)"
DEST="$TARGET/security-kit"

# 1. Copy generic parts (skip when installing into the kit's own repo)
if [ "$SRC" != "$DEST" ]; then
  mkdir -p "$DEST"
  rm -rf "${DEST:?}/rules"   # pre-skill layout
  for dir in hooks skill templates tests; do
    rm -rf "${DEST:?}/$dir"
    cp -R "$SRC/$dir" "$DEST/"
  done
  cp "$SRC/README.md" "$SRC/install.sh" "$DEST/"
  echo "copied kit to $DEST"
fi

# 1b. Expose the skill to Claude Code via a relative symlink, so kit updates flow through
SKILL_LINK="$TARGET/.claude/skills/security-rules"
mkdir -p "$TARGET/.claude/skills"
if [ -L "$SKILL_LINK" ] || [ ! -e "$SKILL_LINK" ]; then
  ln -sfn ../../security-kit/skill "$SKILL_LINK"
  echo "linked .claude/skills/security-rules -> security-kit/skill"
else
  echo "WARNING: $SKILL_LINK exists and is not a symlink — left untouched" >&2
fi

# 2. Seed project-specific files once. They live in the host repo, outside the kit,
#    so the kit can be a shared git submodule without carrying any project's bindings.
PROJECT_FILES="$TARGET/.security-kit"
mkdir -p "$PROJECT_FILES"
for f in project-bindings.md security.config.json; do
  if [ -f "$DEST/project/$f" ] && [ ! -f "$PROJECT_FILES/$f" ]; then
    mv "$DEST/project/$f" "$PROJECT_FILES/$f"   # migrate pre-submodule layout
    echo "moved security-kit/project/$f -> .security-kit/$f"
  elif [ ! -f "$PROJECT_FILES/$f" ]; then
    cp "$DEST/templates/$f" "$PROJECT_FILES/$f"
    echo "seeded .security-kit/$f — fill it in"
  fi
done
rmdir "$DEST/project" 2>/dev/null || true

# 3. Register the hook. If the submodule was not checked out, report it (non-blocking) instead of
#    failing on every edit. Re-running replaces our entry in place and keeps all other hooks.
SETTINGS="$TARGET/.claude/settings.json"
HOOK_CMD='f="$CLAUDE_PROJECT_DIR/security-kit/hooks/security-check.sh"; if [ -f "$f" ]; then bash "$f"; else echo "security-kit missing: run git submodule update --init" >&2; exit 1; fi'
mkdir -p "$TARGET/.claude"
[ -f "$SETTINGS" ] || echo '{}' > "$SETTINGS"
if jq -e '[.hooks.PreToolUse[]?.hooks[]?.command | select(contains("security-kit/hooks/security-check.sh"))] | length > 0' "$SETTINGS" >/dev/null; then
  jq --arg c "$HOOK_CMD" \
    '.hooks.PreToolUse |= map(.hooks |= map(if .command | contains("security-kit/hooks/security-check.sh") then .command = $c else . end))' \
    "$SETTINGS" > "$SETTINGS.tmp" && mv "$SETTINGS.tmp" "$SETTINGS"
  echo "hook already registered (command refreshed)"
else
  jq --arg c "$HOOK_CMD" \
    '.hooks.PreToolUse += [{matcher: "Edit|Write|MultiEdit", hooks: [{type: "command", command: $c}]}]' \
    "$SETTINGS" > "$SETTINGS.tmp" && mv "$SETTINGS.tmp" "$SETTINGS"
  echo "registered hook in .claude/settings.json"
fi

# 4. Insert or refresh the CLAUDE.md block (between security-kit:start / :end markers)
CLAUDE_MD="$TARGET/CLAUDE.md"
BLOCK="$DEST/templates/claude-md-block.md"
touch "$CLAUDE_MD"
if grep -q 'security-kit:start' "$CLAUDE_MD"; then
  awk -v block="$BLOCK" '
    /security-kit:start/ { while ((getline line < block) > 0) print line; skip = 1; next }
    /security-kit:end/   { skip = 0; next }
    !skip' "$CLAUDE_MD" > "$CLAUDE_MD.tmp"
  echo "refreshed security block in CLAUDE.md"
else
  { cat "$BLOCK"; echo; cat "$CLAUDE_MD"; } > "$CLAUDE_MD.tmp"
  echo "added security block to top of CLAUDE.md"
fi
mv "$CLAUDE_MD.tmp" "$CLAUDE_MD"

# 5. Warn about anything git would not share with the team
if git -C "$TARGET" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  for p in .claude/settings.json .claude/skills/security-rules .security-kit/security.config.json security-kit/hooks/security-check.sh CLAUDE.md; do
    if git -C "$TARGET" check-ignore -q "$p" 2>/dev/null; then
      echo "WARNING: $p is gitignored — teammates will not get it. Un-ignore it (e.g. '.claude/*', '!.claude/settings.json', '!.claude/skills/', '.claude/skills/*', '!.claude/skills/security-rules')." >&2
    fi
  done
fi

echo "done. Verify with: bash security-kit/tests/selftest.sh"
