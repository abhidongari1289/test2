# Category 15: UV Dependency Cooldown (`uv-missing-dependency-cooldown`)

**Scanner rule ID:** `package_managers.uv.uv-missing-dependency-cooldown`
**Severity:** High

## Rules

- In `pyproject.toml`, set `[tool.uv] exclude-newer` to a date 3+ days in the past to avoid resolving newly published, potentially malicious packages.
