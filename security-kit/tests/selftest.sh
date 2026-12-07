#!/bin/bash
# Self-test for the security hook. Runs against the blank template config so results
# don't depend on any project's bindings, then validates the project config parses.
#   bash security-kit/tests/selftest.sh

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOOK="$KIT_DIR/hooks/security-check.sh"
export SECURITY_KIT_CONFIG="$KIT_DIR/templates/security.config.json"
PASS=0
FAIL=0

# expect <name> <file> <content> <block|warn|allow> [rule-id]
expect() {
  local out rc got
  out=$(jq -nc --arg f "$2" --arg c "$3" '{tool_name: "Write", tool_input: {file_path: $f, content: $c}}' | bash "$HOOK" 2>&1)
  rc=$?
  if [ $rc -eq 2 ]; then got=block; elif [ -n "$out" ]; then got=warn; else got=allow; fi
  if [ "$got" = "$4" ] && { [ -z "${5:-}" ] || grep -q "\[$5\]" <<<"$out"; }; then
    PASS=$((PASS + 1))
  else
    FAIL=$((FAIL + 1))
    echo "FAIL: $1 — expected $4${5:+ [$5]}, got $got"
  fi
}

# expect_edit <name> <existing file content> <old_string> <new_string> <block|warn|allow> [rule-id]
expect_edit() {
  local tmp out rc got
  tmp="$(mktemp -d)/x.dto.ts"
  printf '%s\n' "$2" > "$tmp"
  out=$(jq -nc --arg f "$tmp" --arg o "$3" --arg n "$4" \
    '{tool_name: "Edit", tool_input: {file_path: $f, old_string: $o, new_string: $n}}' | bash "$HOOK" 2>&1)
  rc=$?
  rm -rf "$(dirname "$tmp")"
  if [ $rc -eq 2 ]; then got=block; elif [ -n "$out" ]; then got=warn; else got=allow; fi
  if [ "$got" = "$5" ] && { [ -z "${6:-}" ] || grep -q "\[$6\]" <<<"$out"; }; then
    PASS=$((PASS + 1))
  else
    FAIL=$((FAIL + 1))
    echo "FAIL: $1 — expected $5${6:+ [$6]}, got $got"
  fi
}

# Part 1 — SAST
expect "tls bypass"        /a/x.ts  'const o = { rejectUnauthorized: false }'          block tls-bypass
expect "eval"              /a/x.ts  'eval(code)'                                       block eval
expect "hardcoded secret"  /a/x.ts  'jwt.sign(payload, "supersecretkey123")'           block hardcoded-secret
expect "py f-string sql"   /a/x.py  'q = f"SELECT * FROM users WHERE id = {uid}"'      block sql-string
expect "path traversal"    /a/x.ts  'path.join(base, req.params.file)'                 block path-traversal
expect "var in href"       /a/x.html '<a href="${url}">'                               block var-in-href
expect "dangerous html"    /a/x.tsx '<div dangerouslySetInnerHTML={{ __html: h }} />'  warn  dangerous-html
expect "sanitized html"    /a/x.tsx '<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(h) }} />' allow
expect "replace no /g"     /a/x.ts  's.replace("<", "")'                               warn  incomplete-sanitization
expect "replace /g"        /a/x.ts  's.replace(/</g, "")'                              allow

# Part 2 — VAPT (generic defaults)
expect "raw upload"        /a/c.ts  '@UseInterceptors(FileInterceptor("file"))'        warn  upload-unvalidated
expect "svg allowed"       /a/c.ts  'allowedExtensions: [".png", ".svg"]'              warn  upload-script-types
expect "client logout"     /a/H.tsx 'const onLogout = () => { sessionStorage.clear(); }' warn logout-client-only
expect "server logout"     /a/H.tsx 'await api.post("/logout"); sessionStorage.clear();' allow
expect "bare pw hash"      /a/s.ts  'const h = await bcrypt.hash(pw, 10);'             warn  password-session-revoke
expect "unbounded dto"     /a/x.dto.ts $'@IsString()\ndescription: string;'            warn  dto-unbounded-string
expect "email no IsEmail"  /a/x.dto.ts $'@MaxLength(254)\nemail: string;'              warn  dto-email
expect "bounded dto"       /a/x.dto.ts $'@IsEmail() @MaxLength(254)\nemail: string;'   allow
expect "enumeration"       /a/forgot.service.ts 'throw new NotFoundException("User not found")' warn user-enumeration
expect "autocomplete on"   /a/F.tsx '<input autoComplete="on" />'                      warn  autocomplete-on

# Part 2 — VAPT (categories 39-43)
expect "authz fallback grant"  /a/x.ts  'catch (e) { return ["ADMIN", "FULL_ACCESS"].some(p => perms.includes(p)); }' warn client-authz-fallback
expect "role substring match"  /a/x.tsx 'const isAdmin = role.toLowerCase().includes("admin");' warn  client-authz-substring
expect "role exact match"      /a/x.tsx 'const isAdmin = roleKey === "ORG_ADMIN";'               allow
expect "weak fallback pw"      /a/x.ts  'const pw = cfg?.generated ?? "Welcome@1234";'            warn  weak-fallback-credential
expect "random password"       /a/x.ts  'const pw = crypto.randomBytes(9).toString("base64url");' allow
expect "hardcoded fallback url" /a/x.ts 'const apiUrl = env.VITE_API_URL ?? "https://gatewayservice.example.com";' warn hardcoded-fallback-url
expect "asserted required env" /a/x.ts 'const apiUrl = requireEnv("VITE_API_URL");'             allow
expect "log token"             /a/x.ts  'console.log("token:", token.slice(0, 20));'             warn  log-secret-or-pii
expect "log presence only"     /a/x.ts  'console.log("hasToken", Boolean(token));'               allow
expect "pii left in storage"   /a/x.ts  'localStorage.setItem("pendingReset", JSON.stringify({ emailId, userId }));' warn storage-pii-leftover
expect "pii storage cleaned up" /a/x.ts 'localStorage.setItem("pendingReset", v); localStorage.removeItem("pendingReset");' allow

# Part 2 — VAPT (categories 44-48)
expect "socket room from client"  /a/g.ts 'socket.join(data.room);'                                       warn  socket-client-room
expect "socket send to body id"   /a/g.ts 'this.server.to(msg.to).emit("chat", msg.text);'               warn  socket-client-room
expect "socket room after check"  /a/g.ts 'if (!(await this.groups.isMember(dto.groupId, caller))) throw e; client.join(`group:${dto.groupId}`);' allow
expect "socket room from token"   /a/g.ts 'socket.join(`user:${caller.userType}:${caller.userId}`);'      allow
expect "array join not socket"    /a/g.ts 'const s = parts.join(data.sep);'                               allow
expect "pdf setContent template"  /a/p.ts 'await page.setContent(`<h1>${company.name}</h1>`);'            warn  render-unescaped-html
expect "pdf data url goto"        /a/p.ts 'await page.goto("data:text/html," + html);'                    warn  render-unescaped-html
expect "wkhtmltopdf no flags"     /a/p.ts 'execFile("wkhtmltopdf", [input, out]);'                        warn  render-unescaped-html
expect "wkhtmltopdf locked down"  /a/p.ts 'execFile("wkhtmltopdf", ["--disable-local-file-access", "--disable-javascript", input, out]);' allow
expect "pdf with interception"    /a/p.ts 'await page.setRequestInterception(true); await page.setContent(`<h1>${esc(name)}</h1>`);' allow
expect "xlsx raw addRow"          /a/e.ts 'const ws = workbook.addWorksheet("Users"); ws.addRow([u.name, u.notes]);' warn export-formula
expect "csv string concat"        /a/e.ts 'let csv = ""; csv += `${u.name},${u.email}\n`;'                 warn  export-formula
expect "py csv writerow"          /a/e.py 'w = csv.writer(f); w.writerow([u.name, u.email])'              warn  export-formula
expect "xlsx safe cells"          /a/e.ts 'ws.addRow([u.id, safeExportCell(u.name)]); // exceljs'         allow
expect "non-export join"          /a/e.ts 'const label = tags.join(",");'                                  allow

# DTO checks see neighbouring decorators and ignore untouched properties
DTO=$'export class Dto {\n  @IsString()\n  @MaxLength(100)\n  name: string;\n\n  @IsString()\n  legacy: string;\n}'
expect_edit "neighbour decorator + untouched bad prop" "$DTO" '  name: string;' '  fullName: string;' allow
expect_edit "edited bad property"       "$DTO" '  legacy: string;' '  legacyNote: string;' warn dto-unbounded-string
expect_edit "decorator added unbounded" "$DTO" '  @MaxLength(100)' '  @IsOptional()' warn dto-unbounded-string
expect "multi-line ApiProperty" /a/x.dto.ts $'@IsString()\n@ApiProperty({\n  example: "a",\n})\n@MaxLength(10)\nname: string;' allow
expect "inline decorators bad"  /a/x.dto.ts '@IsString() note: string;'                 warn dto-unbounded-string

# Scoping
expect "clean code"        /a/x.ts      'const a = 1;'                                 allow
expect "test file skipped" /a/x.spec.ts 'eval(x)'                                      allow
expect "markdown skipped"  /a/x.md      'eval(x)'                                      allow

# Project config must parse
if jq empty "$(dirname "$KIT_DIR")/.security-kit/security.config.json" 2>/dev/null; then
  PASS=$((PASS + 1))
else
  FAIL=$((FAIL + 1))
  echo "FAIL: .security-kit/security.config.json (in the host repo) is missing or invalid JSON"
fi

echo "selftest: $PASS passed, $FAIL failed"
[ $FAIL -eq 0 ]
