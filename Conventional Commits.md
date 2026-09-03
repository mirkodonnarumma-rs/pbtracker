# Conventional Commits

Reference: https://www.conventionalcommits.org/en/v1.0.0/

Conventional Commits is a lightweight convention for commit messages. It gives an explicit, machine-parseable commit history, which makes automated tooling easier to build. It dovetails with [SemVer](http://semver.org/) by describing features, fixes, and breaking changes directly in commit messages.

## Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

**Structural elements:**

1. **fix:** patches a bug (correlates with SemVer [`PATCH`](http://semver.org/#summary)).
2. **feat:** introduces a new feature (correlates with SemVer [`MINOR`](http://semver.org/#summary)).
3. **BREAKING CHANGE:** introduces a breaking API change (correlates with SemVer [`MAJOR`](http://semver.org/#summary)). Signaled via a `BREAKING CHANGE:` footer, or a `!` after type/scope. Can accompany any type.
4. Other types are allowed. [@commitlint/config-conventional](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional) (based on the [Angular convention](https://github.com/angular/angular/blob/22b96b9/CONTRIBUTING.md#-commit-message-guidelines)) recommends `build:`, `chore:`, `ci:`, `docs:`, `style:`, `refactor:`, `perf:`, `test:`.
5. Footers other than `BREAKING CHANGE: <description>` may follow [git trailer format](https://git-scm.com/docs/git-interpret-trailers).
6. Use bullet points.

Additional types don't affect SemVer (unless they carry a BREAKING CHANGE). A scope adds context, in parentheses after the type: `feat(parser): add ability to parse arrays`.

**Project rule:** commit messages in this repo MUST NOT include AI-attribution footers — no `Co-Authored-By: Claude ...`, no `Claude-Session: ...` link, no other mention of the assistant that produced the change. Applies regardless of tooling defaults; strip these before committing.

## Examples

**Description + breaking change footer**
```
feat: allow provided config object to extend other configs

BREAKING CHANGE: `extends` key in config file is now used for extending other config files
```

**`!` to draw attention to breaking change**
```
feat!: send an email to the customer when a product is shipped
```

**Scope + `!`**
```
feat(api)!: send an email to the customer when a product is shipped
```

**Both `!` and BREAKING CHANGE footer**
```
feat!: drop support for Node 6

BREAKING CHANGE: use JavaScript features not available in Node 6.
```

**No body**
```
docs: correct spelling of CHANGELOG
```

**With scope**
```
feat(lang): add Polish language
```

**Multi-paragraph body + multiple footers**
```
fix: prevent racing of requests

Introduce a request id and a reference to latest request. Dismiss
incoming responses other than from latest request.

Remove timeouts which were used to mitigate the racing issue but are
obsolete now.

Reviewed-by: Z
Refs: #123
```

## Specification

Key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", "OPTIONAL" follow [RFC 2119](https://www.ietf.org/rfc/rfc2119.txt).

1. Commits MUST be prefixed with a type (`feat`, `fix`, etc.), followed by an OPTIONAL scope, OPTIONAL `!`, and a REQUIRED terminal colon + space.
2. `feat` MUST be used when a commit adds a new feature.
3. `fix` MUST be used when a commit is a bug fix.
4. A scope MAY follow the type, as a noun in parentheses: `fix(parser):`.
5. A description MUST immediately follow the colon + space, e.g. _fix: array parsing issue when multiple spaces were contained in string_.
6. A longer body MAY follow the description, separated by one blank line.
7. The body is free-form and MAY consist of multiple newline-separated paragraphs.
8. One or more footers MAY follow the body, separated by one blank line. Each footer MUST be a word token + `: ` or ` #` separator + string value (per [git trailer convention](https://git-scm.com/docs/git-interpret-trailers)).
9. A footer token MUST use `-` instead of spaces, e.g. `Acked-by` (distinguishes footers from body paragraphs) — except `BREAKING CHANGE`, which MAY be used as-is.
10. A footer value MAY contain spaces and newlines; parsing MUST stop at the next valid footer token/separator pair.
11. Breaking changes MUST be indicated in the type/scope prefix (`!`) or as a footer.
12. As a footer: uppercase `BREAKING CHANGE`, then colon, space, description — e.g. _BREAKING CHANGE: environment variables now take precedence over config files_.
13. As a prefix: `!` immediately before the colon. If used, the footer `BREAKING CHANGE:` MAY be omitted, and the commit description describes the breaking change.
14. Types other than `feat`/`fix` MAY be used, e.g. _docs: update ref docs._
15. Conventional Commit tokens are case-insensitive, except `BREAKING CHANGE`, which MUST be uppercase.
16. `BREAKING-CHANGE` MUST be treated as synonymous with `BREAKING CHANGE` as a footer token.

## Why use it

- Auto-generate CHANGELOGs.
- Auto-determine a SemVer bump from commit types.
- Communicate change intent to teammates, the public, stakeholders.
- Trigger build/publish pipelines.
- Lower the barrier to contribution via structured history.

## FAQ

**Commit messages during initial development?**
Treat it as if already released — someone (at least your team) needs to know what's fixed or broken.

**Type casing — upper or lower?**
Either; stay consistent.

**Commit fits more than one type?**
Split into multiple commits. Forces better-organized commits and PRs.

**Doesn't this slow down rapid iteration?**
It discourages *disorganized* speed, not speed. Helps you move fast long-term across projects/contributors.

**Does it limit devs to only the listed types?**
No — it encourages more of certain types (e.g. fixes), but teams can define and evolve their own types.

**Relation to SemVer?**
`fix` → `PATCH`. `feat` → `MINOR`. Any commit with `BREAKING CHANGE` → `MAJOR`, regardless of type.

**Versioning my own spec extensions (e.g. `@jameswomack/conventional-commit-spec`)?**
Use SemVer for those too.

**Used the wrong commit type — now what?**
- *Valid type, wrong one* (`fix` instead of `feat`): before merge/release, fix via `git rebase -i`. After release, cleanup depends on your tooling.
- *Invalid type* (`feet` instead of `feat`): not fatal — spec-based tooling just won't pick it up.

**Do all contributors need to follow the spec?**
No. With a squash-merge workflow, maintainers can normalize the message at merge time — no extra burden on casual contributors.

**Revert commits?**
Not explicitly defined by the spec — left to tooling to interpret via types/footers. Recommended pattern: `revert` type + a footer referencing the reverted SHAs:

```
revert: let us never again speak of the noodle incident

Refs: 676104e, a215868
```
