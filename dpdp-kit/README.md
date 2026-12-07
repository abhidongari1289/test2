# dpdp-kit

Claude Code skill for the application controls of India's Digital Personal Data Protection Act 2023 and DPDP Rules 2025.
It helps Claude build DPDP features the right way the first time, and assess an existing project for gaps.

## How it works

1. `CLAUDE.md` gets a short managed block that points Claude at the `dpdp-controls` skill.
2. The skill loads on demand. Its index (`skill/SKILL.md`) maps each kind of work to one control file; Claude reads
   only the matching `skill/controls/NN-*.md`.
3. Two modes:
   - **Build** — read the matching control, reuse the project's helpers, ask the open decisions, implement, verify.
   - **Assess** — go through all 29 controls, find evidence in the code, set a status per control
     (Implemented / Partial / Missing / Not verifiable / N/A) and fill `.dpdp-kit/project-bindings.md`.
4. `.dpdp-kit/project-bindings.md` in the host repo maps each generic binding name (for example `requestRegister`,
   `captchaVerifier`) to that repo's own code, and records decisions and gaps.

There is no edit hook: most DPDP controls are about behaviour across many files, which a regex
on one edit cannot judge.

## Layout

```
dpdp-kit/
  skill/SKILL.md                 skill index: work type -> control file; build and assess modes
  skill/controls/_TEMPLATE.md    format every control file follows
  skill/controls/NN-*.md         one file per control (01–29) — same in every repo
  templates/project-bindings.md  blank per-project bindings (generated)
  templates/claude-md-block.md   the CLAUDE.md block
  tools/gen-bindings-template.py regenerates templates/project-bindings.md from the control files
  install.sh                     wires the kit into a host repo

<host-repo>/                     PER REPO — never touched by kit updates
  .dpdp-kit/project-bindings.md  binding -> this repo's code, status, decisions, gaps
  .claude/skills/dpdp-controls   symlink -> ../../dpdp-kit/skill
```

## Controls

| # | Control | Type |
|---|---|---|
| 01–05 | Privacy notice, consent capture, consent withdrawal, purpose restriction, data minimisation | Feature |
| 06–12 | SSO/MFA, role-based access, unique IDs, auto logout, SQLi/XSS, OAuth2/tokens, rate limits | Feature |
| 13–18 | CRUD logs, failed attempts, log retention, SIEM forwarding, delete pipeline, user corrections | Feature / Infra |
| 19–20 | Downloadable data (right to access), DPO details | Feature |
| 21–24 | Secure SDLC, SAST, vulnerability scans, security UAT | Process |
| 25–29 | TLS 1.2+, secrets storage, data-flow map, no prod PII in UAT, CAPTCHA | Infra / Process / Feature |

Numbers follow the row order of the client's DPDP application checklist.

## Add to a repo (git submodule)

```bash
git submodule add https://github.com/tharun-divami/dpdp-kit.git dpdp-kit
bash dpdp-kit/install.sh .
```

Then:

1. Ask Claude: "Assess this project against the DPDP controls." It fills `.dpdp-kit/project-bindings.md`.
   Review it: statuses marked "Not verifiable" need a person to check the cloud console, GitHub settings or contracts.
2. Commit `.gitmodules`, `dpdp-kit`, `.dpdp-kit/`, the `.claude/skills/dpdp-controls` symlink and `CLAUDE.md`.
3. Restart Claude Code and check `/skills`.

Without submodules, `bash dpdp-kit/install.sh /path/to/other-repo` copies the kit. Copies drift; use only for trials.

## Change a control

1. Edit `skill/controls/NN-*.md`, keeping the sections in `_TEMPLATE.md`.
2. If the **Bindings:** line changed, run `python3 tools/gen-bindings-template.py`.
3. If what the control covers changed, update its row in the `skill/SKILL.md` index.
4. Commit and push; host repos pick it up with `git submodule update --remote dpdp-kit`.

## Limits

- Guidance for engineering, not legal advice. Retention periods, purposes and response deadlines come from the
  organisation's legal/DPO team; controls mark them `TBD — owner` instead of inventing them.
- Controls 21–29 also depend on settings outside the repo (CI, cloud, GitHub); assessment reports these as
  "Not verifiable" with where to check.
