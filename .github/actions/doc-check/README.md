# doc-check action

Runs skillbox's doc checker in GitHub Actions on a repository that keeps SDDs, knowledge-base pages
or ADRs with the `skillbox` plugin. It reads the same `.skillbox/tickets.json` as the plugin, shows
each problem on the pull request beside the line it names, and fails the step on any error.
Warnings are shown and do not fail it.

The plugin's Stop hook already catches a broken doc during a session, but only in the docs that
session changed. The problem it cannot see at all is two branches that each took the next number
before the other merged: `SDD015-billing` and `SDD015-refunds`, or two records named `ADR-15-…`.
Each branch is fine on its own. The clash exists only once both are merged, and that is what this
action is for.

## Use

```yaml
name: docs
on:
  pull_request:
  push:
    branches: [main]
jobs:
  doc-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: StNekroman/skillbox/.github/actions/doc-check@<commit-sha>
        with:
          numbers-only: true
```

No `setup-node` step is needed: it is a JavaScript action, and the runner brings its own Node. A
shallow checkout is enough, since the check reads no git history.

| Input | Default | What |
|---|---|---|
| `numbers-only` | `false` | `true` checks only that no two SDDs, no two knowledge-base pages and no two ADRs share a number. `false` runs every rule, as `doc-check.js check` does |
| `working-directory` | `.` | Where to start looking for `.skillbox/tickets.json`, walking up, relative to the workspace. For a monorepo whose config sits in a package |

## Start with the numbers

`check` without `numbers-only` runs every doc rule: references to sections that do not exist,
files over the size limit, a broken section structure, out-of-date agent instructions (as
warnings). A repository whose docs were written before it ran in CI may fail several of those on
day one. `numbers-only: true` holds it to the one rule that no session can catch, from the start.
Once `doc-check.js check` passes locally, drop the input.

## Pin a commit

The action runs the doc checker from its own checkout of this repository, so the ref after `@`
pins both the action and the rules it applies. Use a commit SHA, and move it when the team updates
the plugin. That way CI and the agents' hooks apply the same rules. `@main` takes every change as
it lands, so a new rule can fail a build that passed the day before.

## Catch the clash before the merge

The check sees a clash only in a tree that holds both docs. On `pull_request`, GitHub checks the
branch merged into the base as the base stood when the run started. So if PR A merges first,
PR B's green run is out of date, and B merges into the clash.

- **To stop it before the merge**, make GitHub re-run the check against the current base: require
  branches to be up to date before merging, in branch protection or a ruleset, or use a merge queue.
  With a merge queue, add `merge_group:` to the workflow's `on:`.
- **Without either**, keep the `push` trigger above. `main` turns red, and the newer doc is
  renumbered with `doc-check.js next SDD`, `next KBDOC` or `next ADR`, the same commands the
  skills use.

## What shows where

Each problem is a workflow command: the log shows it as an error or a warning line with its file
and line, and the pull request shows it beside that line in "Files changed". GitHub shows at most
10 error and 10 warning annotations from one step on the pull request; the log lists them all. If
the checker stops before checking (no config, a malformed key), that reason is one error
annotation.

To see the same result locally, run the checker the plugin installed, from the repository:

```bash
node <plugin>/scripts/doc-check/doc-check.js check --numbers
```

The script and its rules are documented in the plugin's
[scripts README](../../../plugins/skillbox/scripts/README.md#the-doc-checker).
