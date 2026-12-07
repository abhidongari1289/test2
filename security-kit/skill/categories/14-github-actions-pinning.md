# Category 14: Mutable GitHub Actions Tags (`github-actions-mutable-action-tag`)

**Scanner rule ID:** `yaml.github-actions.security.github-actions-mutable-action-tag`
**Severity:** High

## Rules

- Pin GitHub Actions to full commit SHA, not mutable tags like `@v4`.
- Example: `uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11` instead of `uses: actions/checkout@v4`.
- The same rule applies outside Actions: CI scripts that install `pkg@latest`, Dockerfiles `FROM image:latest`, and deploys of `:latest` image tags. Pin versions and use immutable tags or digests.
