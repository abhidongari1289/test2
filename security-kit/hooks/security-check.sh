#!/bin/bash
# security-kit — Claude Code PreToolUse hook (portable; see security-kit/README.md)
# Checks code Claude is about to write via Edit/Write/MultiEdit against the rules in skill/categories/.
# Project-specific helper names and severity overrides come from <project>/.security-kit/security.config.json,
# which lives in the host repo (outside the kit) so the kit can be shared as a git submodule.
# Exit 0 = allow (warnings injected as context), 2 = block (reason on stderr), 1 = hook error (non-blocking)

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$(dirname "$KIT_DIR")}"
KIT_REL="${KIT_DIR#"$PROJECT_DIR"/}"
CONFIG="${SECURITY_KIT_CONFIG:-$PROJECT_DIR/.security-kit/security.config.json}"
BINDINGS_DOC=".security-kit/project-bindings.md"

# Fail loudly (non-blocking) instead of silently allowing everything
if ! command -v jq >/dev/null 2>&1; then
  echo "Security hook skipped: jq is not installed (brew install jq / apt install jq)" >&2
  exit 1
fi

INPUT=$(cat)
TOOL_NAME=$(jq -r '.tool_name // empty' <<<"$INPUT")
FILE_PATH=$(jq -r '.tool_input.file_path // empty' <<<"$INPUT")

case "$TOOL_NAME" in
  Write)     CONTENT=$(jq -r '.tool_input.content // empty' <<<"$INPUT") ;;
  Edit)      CONTENT=$(jq -r '.tool_input.new_string // empty' <<<"$INPUT") ;;
  MultiEdit) CONTENT=$(jq -r '[.tool_input.edits[]?.new_string] | join("\n")' <<<"$INPUT") ;;
  *) exit 0 ;;
esac
{ [ -z "$FILE_PATH" ] || [ -z "$CONTENT" ]; } && exit 0

# --- Config ---

cfg() { [ -f "$CONFIG" ] && jq -r "$1 // empty" "$CONFIG" 2>/dev/null; }
bind() { cfg ".bindings.$1.$2"; }
hint() { local h; h=$(bind "$1" hint); [ -n "$h" ] && echo " Use: $h"; }

EXTENSIONS=$(cfg '.fileExtensions | join(" ")')
EXTENSIONS=${EXTENSIONS:-"ts tsx js jsx mjs cjs html py yml yaml"}
case " $EXTENSIONS " in *" ${FILE_PATH##*.} "*) ;; *) exit 0 ;; esac

SKIP_PATHS=$(cfg '.skipPaths[]')
SKIP_PATHS=${SKIP_PATHS:-$'*/node_modules/*\n*/dist/*\n*/build/*\n*.test.*\n*.spec.*'}
while IFS= read -r glob; do
  # shellcheck disable=SC2254 — glob match is intended
  [ -n "$glob" ] && case "$FILE_PATH" in $glob) exit 0 ;; esac
done <<<"$SKIP_PATHS"

DTO_GLOB=$(cfg '.dtoFileGlob'); DTO_GLOB=${DTO_GLOB:-"*.dto.ts"}
SEVERITY_MAP=$(cfg '.severity | to_entries[] | "\(.key)=\(.value)"')

# --- Helpers ---

VIOLATIONS=""
WARNINGS=""

# Rule id -> category file, so each message points at the one file worth reading
category_of() {
  case "$1" in
    prototype-pollution) echo 01 ;; non-literal-regexp) echo 02 ;; var-in-href) echo 03 ;;
    var-in-script) echo 04 ;; dangerous-html) echo 05 ;; path-traversal) echo 06 ;;
    sql-*) echo 07 ;; tls-bypass) echo 09 ;; hardcoded-secret) echo 10 ;;
    object-assign-request) echo 11 ;; incomplete-sanitization) echo 12 ;; document-write) echo 13 ;;
    gha-mutable-tag) echo 14 ;; cors-wildcard) echo 16 ;; eval) echo 17 ;;
    logout-client-only) echo 18 ;; password-*) echo 19 ;; upload-*) echo 20 ;;
    dto-*) echo 21 ;; user-enumeration) echo 22 ;; autocomplete-on) echo 24 ;;
    client-authz-*) echo 39 ;; weak-fallback-credential) echo 40 ;;
    hardcoded-fallback-url) echo 41 ;; log-secret-or-pii) echo 42 ;;
    storage-pii-leftover) echo 43 ;; socket-client-room) echo 44 ;;
    render-unescaped-html) echo 47 ;; export-formula) echo 48 ;;
  esac
}

# flag <rule-id> <default severity: block|warn> <message>; config can override to block|warn|off
flag() {
  local sev ref file
  sev=$(grep -m1 "^$1=" <<<"$SEVERITY_MAP" | cut -d= -f2)
  file=$(ls "$KIT_DIR/skill/categories/$(category_of "$1")"-*.md 2>/dev/null | head -1)
  ref=${file:+ (details: $KIT_REL/skill/categories/$(basename "$file"))}
  case "${sev:-$2}" in
    block) VIOLATIONS="${VIOLATIONS}\n- BLOCKED [$1]: $3$ref" ;;
    warn)  WARNINGS="${WARNINGS}\n- WARNING [$1]: $3$ref" ;;
  esac
}
has()  { grep -qE "$1" <<<"$CONTENT"; }
hasi() { grep -qiE "$1" <<<"$CONTENT"; }

# --- Part 1: SAST (Semgrep-style scanner rules) ---

has 'rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED.*=.*0' &&
  flag tls-bypass block "TLS verification disabled — keep rejectUnauthorized: true"

has "(jwt\.sign|jwt\.verify|createHmac|createCipheriv)\s*\([^)]*['\"][A-Za-z0-9]{8,}['\"]" &&
  flag hardcoded-secret block "hardcoded secret in JWT/crypto call — read it from process.env"

has '\beval\s*\(|new\s+Function\s*\(' &&
  flag eval block "eval()/new Function() — never execute strings as code"

has "f['\"][^'\"]*\b(SELECT|INSERT|UPDATE|DELETE)\b|['\"][^'\"]*\b(SELECT|INSERT|UPDATE|DELETE)\b[^'\"]*['\"]\s*\.format\(" &&
  flag sql-string block "SQL built with f-string/.format() — use parameterized queries"

has '`[^`]*\b(SELECT\b[^`]*\bFROM|INSERT\s+INTO|UPDATE\b[^`]*\bSET|DELETE\s+FROM)\b[^`]*\$\{' &&
  flag sql-template-literal warn "SQL built with a template literal — use bound parameters"

has 'Object\.assign\s*\([^,]+,\s*(req\.|params\.|body\.|query\.)' &&
  flag object-assign-request block "Object.assign with request data — destructure known keys"

has 'path\.(join|resolve)\s*\([^)]*(req\.|params\.|query\.|body\.)' &&
  flag path-traversal block "path.join/resolve with user input — verify the resolved path stays inside the base dir"

has 'href\s*=\s*["'"'"']?\s*(\$\{|\{\{)' &&
  flag var-in-href block "variable in href — validate the URL scheme (block javascript:/data:)"

has '<script[^>]*>.*(\$\{|\{\{)' &&
  flag var-in-script block "variable inside <script> — pass data via data-* attributes"

has 'dangerouslySetInnerHTML' && ! has 'DOMPurify|sanitize' &&
  flag dangerous-html warn "dangerouslySetInnerHTML without DOMPurify.sanitize()"

has 'new\s+RegExp\s*\(\s*[a-zA-Z_$]' && ! has 'escapeRegExp|escape_regexp|safeRegex' &&
  flag non-literal-regexp warn "new RegExp(variable) without escaping — use escapeRegExp() or a literal"

has 'for\s*\(\s*(const|let|var)\s+\w+\s+in\s+' && ! has 'hasOwnProperty|hasOwn|Object\.keys|Object\.entries' &&
  flag prototype-pollution warn "for...in without hasOwnProperty guard"

has 'document\.write\s*\(' &&
  flag document-write warn "document.write() — use DOM APIs"

grep -E "\.replace\s*\(\s*['\"/][^'\"]*['\"/]\s*," <<<"$CONTENT" | grep -qvE '/[^/]*/[a-z]*g[a-z]*\s*,' &&
  flag incomplete-sanitization warn ".replace() replaces only the first match — use .replaceAll() or /pattern/g"

has "origin\s*:\s*['\"]?\*['\"]?" &&
  flag cors-wildcard warn "CORS origin '*' — use an explicit allowlist"

has 'uses:\s+[^@]+@v[0-9]+\s*$' &&
  flag gha-mutable-tag warn "GitHub Action pinned to a mutable tag — pin to a full commit SHA"

# --- Part 2: VAPT (application logic; project helpers from bindings) ---

SAFE_UPLOAD=$(bind safeUploadInterceptor pattern)
has '\b(File|Files|AnyFiles|FileFields)Interceptor\s*\(' && ! has "${SAFE_UPLOAD:-fileFilter}" &&
  flag upload-unvalidated warn "raw multer interceptor with no file-type check — enforce an extension + MIME allow-list.$(hint safeUploadInterceptor)"

hasi '(allowedExtensions|allowedMimeTypes|ALLOWED_\w*)' &&
  hasi "['\"](\.?svg|\.?html?|\.?js|\.?xml|image/svg\+xml|text/html)['\"]" &&
  flag upload-script-types warn "svg/html/js/xml in an upload allow-list — these execute script when served"

LOGOUT_CALL=$(bind logoutCall pattern)
[ -n "$LOGOUT_CALL" ] || LOGOUT_CALL='["'"'"'`/]logout|\.logout\b'
has '(sessionStorage|localStorage)\.clear\s*\(' && ! has "$LOGOUT_CALL" &&
  flag logout-client-only warn "storage cleared without a server logout call — revoke the session server-side first.$(hint logoutCall)"

PASSWORD_HASH=$(bind passwordHash pattern)
if has "${PASSWORD_HASH:-bcrypt(js)?\.hash(Sync)?\s*\(|argon2\.hash\s*\(|hashPassword\s*\(}"; then
  STRENGTH=$(bind passwordStrengthCheck pattern)
  has "${STRENGTH:-zxcvbn|PasswordStrength|PasswordPattern}" ||
    flag password-strength warn "password stored without a server-side strength check.$(hint passwordStrengthCheck)"
  REVOKE=$(bind sessionRevoke pattern)
  has "${REVOKE:-revoke|invalidateSessions|tokenVersion|authVersion|sessionVersion}" ||
    flag password-session-revoke warn "password changed without revoking other sessions.$(hint sessionRevoke)"
fi

# DTO checks run per property, not per snippet. For an Edit, the edited lines are checked
# together with surrounding lines of the file, so a decorator just outside the snippet still counts,
# while untouched properties elsewhere in the file are not reported.
IS_DTO=0
# shellcheck disable=SC2254
case "$FILE_PATH" in $DTO_GLOB) IS_DTO=1 ;; esac
if [ $IS_DTO -eq 1 ] || has '@[A-Z]\w*\s*\('; then

  SCOPE=""
  if [ "$TOOL_NAME" = "Edit" ] && [ -f "$FILE_PATH" ]; then
    # Prints "<first edited line> <edited line count>" then the post-edit window
    SCOPE=$(jq -r --rawfile f "$FILE_PATH" '
      .tool_input as $t | ($f | index($t.old_string)) as $i
      | if $i == null or $t.old_string == "" then empty else
          ($f[:$i] | split("\n") | length) as $line
          | ([$line - 9, 0] | max) as $from
          | ($t.new_string | split("\n") | length) as $n
          | "\($line - $from) \($n)",
            ($f | split($t.old_string) | join($t.new_string) | split("\n") | .[$from:$line + $n + 8] | join("\n"))
        end' <<<"$INPUT" 2>/dev/null)
  fi
  [ -n "$SCOPE" ] || SCOPE="1 $(wc -l <<<"$CONTENT" | tr -d ' ')"$'\n'"$CONTENT"

  DTO_HITS=$(awk -v dto="$IS_DTO" '
    NR == 1 { s = $1 + 1; e = $1 + $2; next }     # edited range, shifted past this header line
    function check(line) {
      if (start <= e && NR >= s) {
        if (dec ~ /@(IsString|IsEmail)[ \t]*\(/ && dec !~ /@(MaxLength|Length)[ \t]*\(/) print "dto-unbounded-string"
        if (dec ~ /@IsArray[ \t]*\(/ && dec !~ /@ArrayMaxSize[ \t]*\(/) print "dto-unbounded-array"
        if (dto && tolower(line) ~ /email[a-z0-9_]*[?!]?[ \t]*:[ \t]*string/ && dec !~ /@IsEmail[ \t]*\(/) print "dto-email"
      }
      dec = ""; start = 0
    }
    function balance(line,   t) { t = line; return gsub(/[({]/, "", t) - gsub(/[)}]/, "", line) }
    depth > 0 { dec = dec " " $0; depth += balance($0); next }   # inside a multi-line decorator call
    /^[ \t]*@/ {
      if (!start) start = NR
      dec = dec " " $0
      depth = balance($0)
      if (depth <= 0 && $0 ~ /\)[ \t]+(readonly[ \t]+)?[A-Za-z_][A-Za-z0-9_]*[?!]?[ \t]*:/) check($0)   # inline decorators
      next
    }
    /^[ \t]*(readonly[ \t]+)?[A-Za-z_][A-Za-z0-9_]*[?!]?[ \t]*:/ {
      if (start || dto) { if (!start) start = NR; check($0) }
      next
    }
    /^[ \t]*$/ { next }
    { dec = ""; start = 0 }' <<<"$SCOPE" | sort -u)

  grep -q dto-unbounded-string <<<"$DTO_HITS" &&
    flag dto-unbounded-string warn "@IsString/@IsEmail without @MaxLength — bound every string server-side (emails: 254)"
  grep -q dto-unbounded-array <<<"$DTO_HITS" &&
    flag dto-unbounded-array warn "@IsArray without @ArrayMaxSize and an element validator"
  grep -q dto-email <<<"$DTO_HITS" &&
    flag dto-email warn "email field without @IsEmail()"
fi

hasi '(employee|user|account) (not found|does not exist)' && grep -qiE 'forgot|reset|otp' <<<"$FILE_PATH$CONTENT" &&
  flag user-enumeration warn "'not found' in a forgot/reset/OTP flow — return the same response whether or not the account exists"

hasi 'autocomplete\s*=\s*\{?\s*["'"'"']on["'"'"']' &&
  flag autocomplete-on warn "autocomplete=\"on\" on a form field — credential fields use off / new-password"

CLIENT_AUTHZ=$(bind adminAccessVerifier pattern)
has 'catch\s*\([^)]*\)\s*\{?\s*return\s+(true|\[)' && hasi '(admin|permission|access)' && ! has "${CLIENT_AUTHZ:-checkServerPermission}" &&
  flag client-authz-fallback warn "access granted from a catch/fallback branch — deny, don't widen access, when the server check fails"

ROLE_ALLOWLIST=$(bind roleKeyAllowList pattern)
hasi '\brole\w*\.(toLowerCase|toUpperCase)\s*\(\s*\)[^;]*\.(includes|match|test)\s*\(' && ! has "${ROLE_ALLOWLIST:-roleKey\s*===}" &&
  flag client-authz-substring warn "role check by substring/case-folded match — compare an exact role or permission key.$(hint roleKeyAllowList)"

has '\?\?\s*["'"'"'][A-Za-z]+[@#$%^&*][A-Za-z0-9]*["'"'"']|\|\|\s*["'"'"'][A-Za-z]+[@#$%^&*][A-Za-z0-9]*["'"'"']' &&
  flag weak-fallback-credential warn "literal fallback password/PIN — fail with an error instead of substituting a default"

has '(\?\?|\|\|)\s*["'"'"']https?://' &&
  flag hardcoded-fallback-url warn "env-sourced URL falls back to a hardcoded host — fail at startup instead of defaulting to a specific environment"

hasi 'console\.(log|debug|info|warn|error)\s*\([^)]*\b(token|jwt|secret|password|authorization)\b' &&
  ! hasi 'Boolean\s*\(\s*\w*(token|jwt|secret|password|authorization)' &&
  ! hasi '(token|jwt|secret|password|authorization)\w*\.length\b' &&
  flag log-secret-or-pii warn "logging something that looks like a token/secret/password — remove it or log presence only.$(hint logRedaction)"

STORAGE_CLEANUP=$(bind sensitiveStorageCleanup pattern)
has '(localStorage|sessionStorage)\.setItem\s*\(' && hasi '\b(email\w*|userid|phone\w*|dob|ssn|aadhaar|pan)\b' && ! has "${STORAGE_CLEANUP:-removeItem}" &&
  flag storage-pii-leftover warn "PII-shaped value written to client storage with no matching removeItem in this change — verify cleanup on success and on abandonment.$(hint sensitiveStorageCleanup)"

SOCKET_AUTH=$(bind socketAuthGuard pattern)
has '\b(socket|client|server|io)\.(join|to|in)\s*\([^)]*(handshake\.query|msg\.|message\.|payload\.|data\.|body\.|dto\.)' &&
  ! hasi "${SOCKET_AUTH:-isMember|canSubscribe|authori[sz]e}" &&
  flag socket-client-room warn "socket room/destination taken from client data — the server picks the room from the verified caller, or checks membership first.$(hint socketAuthGuard)"

DOC_RENDERER=$(bind documentRenderer pattern)
{ has '(setContent|goto)\s*\(\s*`[^`]*\$\{' ||
  has 'goto\s*\(\s*[`"'"'"']data:text/html' ||
  { has 'wkhtmltopdf' && ! has 'disable-local-file-access'; } ||
  { has '\{\{\{' && hasi 'handlebars|hbs|pdf'; }; } &&
  ! has "${DOC_RENDERER:-setRequestInterception}" &&
  flag render-unescaped-html warn "server-side HTML render with interpolated or raw HTML — escape user data and render with JS off and no network.$(hint documentRenderer)"

SAFE_EXPORT=$(bind safeExportCell pattern)
hasi 'csv|xlsx|exceljs|sheetjs|worksheet|openpyxl|spreadsheet' &&
  has '(addRow|addRows|json_to_sheet|aoa_to_sheet|writerow|writerows)\s*\(|ws\.append\s*\(|\.join\s*\(\s*["'"'"'],["'"'"']\s*\)|csv\w*\s*\+=|formula\s*:\s*[a-zA-Z_]' &&
  ! has "${SAFE_EXPORT:-safeExportCell|escapeCsvFormula|sanitizeCell}" &&
  flag export-formula warn "CSV/spreadsheet export without formula neutralising — pass each cell through the shared helper that prefixes = + - @ tab CR with a quote.$(hint safeExportCell)"

# --- Decision ---

# Kept short: the per-rule "(details: ...)" pointer already names the one file to read
FOOTER="Project helpers: $BINDINGS_DOC"

if [ -n "$VIOLATIONS" ]; then
  echo -e "Security violations in $FILE_PATH:$VIOLATIONS\n\n$FOOTER" >&2
  exit 2
fi

if [ -n "$WARNINGS" ]; then
  # jq escapes quotes/paths so the JSON is always valid
  CONTEXT=$(echo -e "Security warnings for $FILE_PATH:$WARNINGS\n\nAddress these before moving on. $FOOTER")
  jq -n --arg ctx "$CONTEXT" '{hookSpecificOutput: {hookEventName: "PreToolUse", additionalContext: $ctx}}'
fi

exit 0
