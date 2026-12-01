# Repository configuration

This skill reads one file: `.skillbox/tickets.json`, under the root of the repository being worked
in. It is committed, so a team shares one answer.

The file is shared. The `draft-ticket`, `to-adr`, `to-glossary`, `to-sdd`, `to-kb` and
`jira-push-ticket` skills each read it and each fill only the keys they need, so whichever runs
first creates it and the others add to it. Never remove or rewrite a key this skill does not use.
The file is named for the
ticket skills; where ADRs live is one more of the repository's document paths, and
`jira-push-ticket` has to know them all to rewrite links inside them, so one file answers every path
question.

## The keys this skill uses

```json
{
  "version": 1,
  "jira": {
    "site": "https://example.atlassian.net"
  },
  "paths": {
    "adrRoot": "devdoc/architecture-decisions",
    "adrTemplate": "devdoc/architecture-decisions/template.md",
    "docRoots": ["devdoc/architecture-decisions", "devdoc/kb", "devdoc/sdd", "devdoc/specs", "devdoc/tech"]
  },
  "adr": {
    "index": { "path": "devdoc/architecture-decisions/index.generated.md" },
    "numbering": "history"
  }
}
```

| Key | Meaning |
|---|---|
| `paths.adrRoot` | Where architecture decision records live, relative to the repository root |
| `paths.adrTemplate` | Optional. A markdown file in the repository whose skeleton this skill copies instead of its built-in template. Omit the key to use the built-in |
| `adr.index` | The ADR index: one file listing every record, its title linking the file, then its status. It takes only `path`, which defaults to `<adrRoot>/index.generated.md`. Without the key there is no index |
| `adr.numbering` | Optional. How `scripts/doc-check.js next ADR` picks a new record's number. `"history"`, the default: one higher than any record has ever had, on disk or in git history on any branch, so a deleted or renumbered record's number is never taken again. `"directory"`: one higher than the highest number in `adrRoot` now, so numbers freed by deleting or renumbering records are reused — for a repository that renumbers its records, or cites them only by path |
| `paths.docRoots` | Directories searched for inbound references to a ticket draft when it is pushed to a tracker. This skill only adds `adrRoot` to it |
| `jira.site` | Optional. Site URL, used to write `<site>/browse/<KEY>` links |

The rest of the `jira` block belongs to `jira-push-ticket`. It may be absent in a repository that
never pushes tickets.

The index is generated: `scripts/doc-check.js index` writes it from the records, and so does the
plugin's start-of-turn hook before every prompt, where it is set up. A record is a markdown file
directly in `adrRoot` whose name carries a number — `ADR-7-…`, `adr-007-…`, `0007-…` — other than
the template. So the index is never edited and never committed. `to-sdd` and `to-kb` read this
key too: their init writes it when `paths.adrRoot` is set and it is not, and the block they keep
in the agent instructions points agents at the index.

## When the file or a key is missing

Do not guess, and do not fall back to defaults. Run this, then continue with the task that was
asked — the init is a step inside the work, not a reason to stop and hand it back.

1. **Find the repository root.** `git rev-parse --show-toplevel`. Create `.skillbox/` there if it
   does not exist, and write the file inside it.
2. **Discover before asking.** Each section below says where to look for its keys. Propose what
   you found; ask only for what you could not.
3. **Write the keys**, leaving the rest of the file untouched, then say in one line what was
   written and that it is meant to be committed.
4. **Settle the agent instructions**, as `adr.index` below describes, in a run that wrote
   `adr.index`.

Fill only the keys below. Where ticket drafts go is not this skill's question.

### `paths.adrRoot` and `paths.adrTemplate`

Look for a directory that already holds records: files named like `ADR-1-*.md`, `adr-001-*.md` or
`0001-*.md`, or a directory named `adr`, `adrs`, `decisions` or `architecture-decisions` — an entry
in `docRoots` included. One such directory has answered `adrRoot` itself. None, or several, means
ask where records should go, proposing a directory beside the repository's other docs.

Then add `adrRoot` to `docRoots`, creating the list if there is none — with any other doc
directories you found on the way. An ADR that cites a draft is an inbound reference
`jira-push-ticket` must rewrite, and it searches only `docRoots`.

For `adrTemplate`, look inside `adrRoot` for a template file: `template.md`, `TEMPLATE.md`,
`adr-template.md`, `0000-template.md`. Propose it when there is one. When there is none, leave the
key out without asking, and mention in the one-line report that the key exists.

### `adr.index`

Write `{ "path": "<adrRoot>/index.generated.md" }` without asking, and say in the one-line report
that the path is there to tune. Then make git ignore the file: add its path to the repository's
root `.gitignore`, creating it if there is none, unless a rule there already covers it. A
committed copy conflicts on every merge that brings new records, and goes stale wherever no hook
rewrites it. Then run `scripts/doc-check.js index`, which writes it.

Then the agent instructions. An agent reads the index before a design choice only when the
repository's always-loaded instructions tell it to, and the block that `to-sdd` and `to-kb` keep
there does, once the config has the key. Look for the block in `CLAUDE.md`, `.claude/CLAUDE.md`
and `AGENTS.md`: it runs from a line starting `<!-- skillbox:begin` to `<!-- skillbox:end -->`.

- **A file holds it.** `scripts/doc-check.js instructions --dry-run` shows the lines that go and
  the lines that come. Show them and ask; on yes, run it without `--dry-run`. These files shape
  every future session in the repository, so never write without the yes.
- **No file holds it.** Leave the files alone, and say in the report that the ADR index is read by
  agents once the `to-sdd` or `to-kb` init has added its block.

### `adr.numbering`

Leave the key out without asking: `"history"` is right unless the team renumbers its records.
Mention in the one-line report that the key exists, and that `"directory"` makes new records
continue from the highest number on disk.

### `jira.site`

A file with no `jira` block is complete for recording decisions; leave it alone. Only when a record
being written cites a Jira key, ask for the site URL alone and add it as `jira.site`. Asking before
then is an interruption. Everything else Jira-side is `jira-push-ticket`'s init, run when that
skill is first used.

## `.skillbox/` and git

`.skillbox/tickets.json` is committed, because the team shares it. Anything derived,
per-developer or regenerable goes under `.skillbox/cache/`, and the consuming repository should
ignore that one path:

```gitignore
.skillbox/cache/
```

The ADR index is derived too, but sits beside the records by default, where an agent listing them
finds it; its own line in `.gitignore` covers it. Nothing here holds a secret, so nothing else
needs ignoring. Suggest that line when writing the
config into a repository that has no `.skillbox/` yet, rather than ignoring `.skillbox/` wholesale
— that would drop the configuration the team is meant to share.
