# SCA: Dependency Vulnerabilities

## Rules

- Run `npm audit` before introducing new dependencies.
- Do not add packages with known high/critical CVEs.
- Prefer packages with active maintenance and timely CVE patches.
- When upgrading packages, prefer versions that resolve known vulnerabilities.
- Check that the package is still published and maintained **where you install it from**. Some projects move off npm and leave the last npm version unpatched; install from the project's official source at a pinned version URL, or switch library.
- Plan migrations for end-of-life packages and major versions (old SDK generations, unmaintained parsers) even when no CVE is open yet: they won't get fixes when one is.
