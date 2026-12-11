# skillbox

The core of the family: everything here needs nothing beyond Node, and helps whatever the
codebase is written in. Fork a Claude Code conversation
into a new session truncated at a chosen point and navigate the resulting tree; write settled
research into ticket draft files, settled architecture decisions into ADRs and settled domain terms
into a glossary, keep the repository's SDDs true as the code changes, and keep a knowledge base
about the world outside the code beside them; research a problem before it is decided, through
what competitors do and what best practice is, with an agent that reads the code only once you
allow it; implement a ticket, asking you only for the real decisions, and take open questions one
at a time when a short list is not enough to decide from; and prototype a page as several UI
variants you flip through in the browser. Profiling a slow
Node.js path is in the [skillbox-node](../skillbox-node/README.md) addon.

## Components

| Component                                       | Kind    | What                                                                                                    |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `/skillbox:fork-at`                             | command | Fork the conversation at a chosen turn                                                                  |
| `/skillbox:fork-tree`                           | command | Show where this session sits among its forks                                                            |
| `/skillbox:update-instructions`                 | command | Bring the SDD, ADR, glossary and knowledge-base block in `CLAUDE.md` and `AGENTS.md` up to date with the installed skills |
| `/skillbox:implement`                           | command | Implement the ticket in a file, deciding what has an obvious answer and asking only for real decisions  |
| `/skillbox:one-by-one`                          | command | Take the questions still open in the chat one at a time, each explained in depth with options, pros and cons |
| `/skillbox:prototype`                           | command | Build structurally different UI variants of a page, switchable from a floating panel with a shortlist   |
| [`draft-ticket`](skills/draft-ticket/README.md) | skill   | Writes one markdown file per deliverable, in a fixed ticket structure, every claim verified             |
| [`to-adr`](skills/to-adr/README.md)             | skill   | Records a settled architecture decision as an ADR once you accept its summary — none when there is none |
| [`to-glossary`](skills/to-glossary/README.md)   | skill   | Records a settled domain term in the glossary, with the words not to use for it — and only what you settled |
| [`to-sdd`](skills/to-sdd/README.md)             | skill   | After a code change, corrects or extends the SDDs it touched — and writes nothing below the bar         |
| [`to-kb`](skills/to-kb/README.md)               | skill   | Adds research and outside facts to the knowledge base, each with its source — and only what you confirm |
| `skillbox:researcher`                           | agent   | Researches a problem through competitors, standards and best practice, with sources, without reading the code until you allow it |
| `hooks/hooks.json`                              | hooks   | Stop hook: checks the SDDs and knowledge-base pages changed in a turn before the turn ends. Start-of-turn hook: keeps each store's index current |
| [`scripts/`](scripts/README.md)                 | node    | The fork implementation, the doc checker’s source, and the tests of every script                        |

Commands and agents are documented here rather than beside their files: every `.md` in `commands/`
registers as a command, and every `.md` in `agents/` as an agent, so a README in either would
appear as a stray `/readme` or a stray agent.

`draft-ticket` never touches a tracker. Turning a draft into a Jira issue is the
[skillbox-jira](../skillbox-jira/README.md) addon's job, and the separation is deliberate: that
plugin needs an MCP server and a sign-in, this one does not.

## fork-at

```
/skillbox:fork-at <@id | N | search text> [--no-open] [-- <directive for the child>]
```

The child keeps history up to and including the matched exchange; the parent is left untouched. A
match anywhere in a turn cuts at the **end** of that turn, so a tool call is never split.

Selecting the cut:

| Selector | Means                                                                     |
| -------- | ------------------------------------------------------------------------- |
| `@id`    | A turn id as printed by the lists. Stable — always the same turn          |
| a number | Drop that many turns from the end. Shifts as the conversation grows       |
| text     | The turn containing it, matched against both your prompts and the answers |
| empty    | Keep the whole conversation                                               |

Text matching folds markdown and typography on both sides, so a phrase copied from the rendered
chat still matches the source it came from — backticks, bold markers, curly quotes, long dashes and
line wrapping are all ignored. Ambiguous text is never resolved by guessing: the script lists the
candidates and exits.

The child opens in a new window straight away; the fork is created inside it, which takes a few
seconds, and the window then becomes the child session, in the parent's project directory.

`--no-open` creates the fork in the current session instead and prints the command that resumes it.
Use it wherever a new window cannot reach your screen, such as a VS Code Remote-SSH session: the
window would open on the remote machine and never appear. A directive has no window to go to, so
it is not sent; paste it into the child yourself.

The child is named `Fork: <your search text>` — or `Fork: <the matched prompt>` when you selected
by `@id`, by number or with nothing — so it stands out in `claude --resume`'s picker and in the
fork tree.

Anything after `--` is sent as your first message once the child is open, so it runs where you can
see it and approve what it does — never unattended. With no directive the child opens idle and
waits.

`fork-at` and `fork-tree` turns are never selectable and never counted — they are machinery, and
counting them would both pollute text search and shift every number.

## fork-tree

```
/skillbox:fork-tree [session-id | search text] [--all] [--full]
```

Default focus is the current session; an argument focuses another one. `--all` widens the view from
the ancestor spine to the whole connected tree, including siblings. `--full` prints whole session ids
in place of the 8-character hash — `/resume` inside a session takes only a whole id or an exact name,
so this is the form to paste there.

Run from a plain shell there is no current session, so it lists every fork tree instead of guessing.
Run in a real terminal it gets arrow-key navigation and can switch session in place — that needs a
TTY, which a slash command does not have. Picking the session you are already in opens nothing; it
just says so.

A session whose project directory has since been deleted or moved is tagged `dir missing` and is not
opened: Claude Code looks a session up from the directory it was started in. The error names that
directory, and the transcript folder to move if the project has relocated.

## researcher

```
claude --agent skillbox:researcher
```

A research agent for before anyone decides how to build something. Every report says what
competitors and similar products do, read from their own docs, changelogs and code: where they
follow the standards, where they deviate, and why. It says what current best practice is, with
consensus kept apart from one team's opinion, and what went wrong for others. Every claim carries
its source and the date it was read. The report ends with the options open to the product, their
trade-offs, and a recommendation.

It does not read the repository's code until you say so, because research done after reading the
implementation tends to defend it. Until then it reads only what you give it, plus the glossary and
the knowledge base when `.skillbox/tickets.json` names them: neither says how the product is built,
and the knowledge base holds earlier research to build on. Permission covers what you name ("look at
the billing module"), not the whole repository. Once it has read code, it compares the code with
its findings, and never rewrites a finding to fit the code.

Use it in one of two ways:

- **As the session's main agent**, with the command above. It asks you when the research reaches a
  question only the code can settle, and reads what you allow.
- **Delegated by your session**, which picks it from its description or when you name it with
  `@agent-skillbox:researcher`. A subagent cannot ask you, so its report ends with what it would
  check in the code and why. It also starts without the project's `CLAUDE.md`, which in most
  repositories summarises the code, so it knows only the brief: the brief should describe the
  problem and the product, not the code.

Keeping out of the code is an instruction, not a block: the agent keeps Read, Grep and Glob so it
can read what you allow. It has no shell and no write tools, so it changes nothing. To keep its
findings, have your session record them with `to-kb`, or turn them into tickets with
`draft-ticket`. It runs on Opus at max effort.

## draft-ticket

Settled research becomes one ticket file per deliverable, under the drafts directory named in the
repository's `.skillbox/tickets.json`. On first use in a repository the skill discovers what it can,
asks about what is genuinely a choice, and writes that file — then carries on with the task you
asked for. Commit the file so your team shares one answer.

[Configuration](#configuration) maps the file;
[the skill's README](skills/draft-ticket/README.md) has what it produces and the rule that matters
most.

## implement

```
/skillbox:implement <@ticket-file> [notes]
```

The prompt you would otherwise type for every ticket, as a command: implement the ticket in the
named file, decide the questions that have an obvious answer, and ask you only for real decisions.
Type the path with `@` to get file completion; it works with or without one. Anything after the path
is extra instruction, and wins where it disagrees with the ticket.

An obvious answer is one the ticket, the code, the repository's conventions or a sensible default
settles: where a change goes, what to name it, which existing pattern to follow. The agent decides
those, keeps going, and lists them in its closing summary so you can overturn any. A real decision
changes what gets built: the ticket contradicts the code, it leaves open a choice with trade-offs,
or the work needs more than its scope or something hard to reverse. Each one comes as a question
in a picker: what was found, then every reasonable way to resolve it as an option with its pros and
cons, the recommended one first. They are asked together, before the code they affect.

The ticket can be any markdown file. A `draft-ticket` draft fits best: its acceptance criteria and
test matrix become the definition of done, and the summary reports against them.

## one-by-one

```
/skillbox:one-by-one [which questions] [notes]
```

For when an agent ends with ten or more open questions, a few lines each, in an area that is new to
you, and a few lines are not enough to decide. The command takes them one at a time. Each one comes
with what was found and where, the background you need to judge it, and a concrete case: steps to
reproduce for a bug, a use case for a design choice. Then two to four options with their pros and
cons, the recommended one first.

It does not matter where the questions came from: `/skillbox:implement`, a code review, a plan, or
your own list. Name some to take only those (`3 5 7`, `only the security ones`). With no arguments
it takes every question still open.

Answer with an option number or in your own words, ask back to dig deeper, or type `skip` to move a
question to the end of the queue. An answer that settles or changes a later question updates the
queue. Nothing in the code changes while the walk runs. At the end you get the decisions, one line
each, and if the questions were blocking work you had already asked for, the agent carries on with
it.

## prototype

```
/skillbox:prototype [count] <page, route or component> [notes]
```

For when you cannot pick a design until you see it. The command builds several variants of a page
or component, five by default or the number you give first, that differ in structure: layout,
information hierarchy, the primary action, not colour. They render inside the real page, with its
real data, and a floating panel at the bottom of the screen flips between them.

The panel shows the current variant with arrows to the previous and next one; `←` and `→` do the
same. Open it to see the whole list. Untick the variants you have ruled out and the arrows skip
them, so you can narrow five down to two and flip between those. Click a name to jump to any
variant, ticked or not. The variant on screen and the ticked set live in the URL
(`?variant=C&shortlist=A,C`), so a reload keeps them and a link shows a teammate the same
shortlist. When the page already exists, its current design comes along as an extra entry to
compare against.

It works in any frontend stack. The variants and the panel are written in the project's own
framework, router and styling, or as a plain script on a page with no framework, and no dependency
is added. The panel and the switch appear only in development builds.

Everything is throwaway and marked as such: the files sit next to the page with `prototype` in their
names, with no tests and no real writes. No branch, commit, issue or pull request is made. Ask for
changes (`the header from B with the list from D`) as often as you like. No tests, linters,
type-checks or builds run while you iterate, even if the repository's instructions ask for them
after every change. When you name a winner, the agent folds it into the real page properly, deletes
the rest, and only then runs the checks.

You can type the command, and an agent can run it when you, or the ticket it works on, ask for a
prototype or for variants to choose from. It is told never to start one on its own initiative.

## to-adr

A decision the conversation settled becomes an architecture decision record under the ADR
directory named in the same `.skillbox/tickets.json`: the decision, the alternatives weighed and
why each lost, and what it costs — but only after you have seen a summary of a few lines and said
yes, even when you typed `/to-adr` yourself. Most conversations settle nothing that deserves one,
and then the skill writes nothing — an ADR directory stays useful only while every record in it
matters. Because it asks first, the block in `CLAUDE.md` or `AGENTS.md` has agents run it whenever
a task settled a design choice other code will follow.

On first use it finds the ADR directory the repository already has, or asks where records should
go. `paths.adrTemplate` points it at the repository's own ADR template instead of its built-in one.
[The skill's README](skills/to-adr/README.md) has the bar a decision must clear and what it never
invents.

Like the SDDs and the knowledge base, the records get a generated index, `adr.index`: every record,
its title linking the file, then its status — no sections, since records follow the repository's
own template. The block in `CLAUDE.md` or `AGENTS.md` sends agents to it before a design choice
other code will follow, so an accepted decision is found before it is undone, not after.

## to-glossary

The glossary holds one name for each concept of the product's domain, what it means, and the
words not to use for it, in one file under `paths.glossary`. It is there to stop names drifting:
without it, each session reaches for a new word for a thing that already has one, and you spend
turns getting back on the same page.

Reading it is always on. Once the config names the glossary, the block in `CLAUDE.md` or
`AGENTS.md` tells every session to read it before working on the domain, to use its terms and never
the words it avoids, to ask before coining a name, and to say so when you use an avoided word.
Writing it is the skill's job alone, when you settle a term: pick one of two words, rename or
narrow one, or name a new concept. A word an agent used and nobody remarked on is never recorded.
The glossary holds no implementation, so it works as well for a design that exists only as specs
and tickets. `draft-ticket` reads it too, and names each concept by its term.
[The skill's README](skills/to-glossary/README.md) has the format and the bar.

## to-sdd

An SDD is agent-written memory of one feature area or shared mechanism, committed to the
repository: what the area does, how its parts fit, the rules other code follows. A rule several
areas follow is stated once, in the SDD of the mechanism that enforces it, and cited elsewhere. The next agent reads it before changing that
area. At the end of a task that changed code, the skill corrects what the change made wrong and
records the architecture it added — and writes nothing for a bug fix, a refactor or a field. A
statement a task finds the code contradicts is corrected too, change or not; what a task had to
work out about an area is recorded once you agree.

Each SDD is a folder, `SDDnnn-<slug>/`, whose `README.md` holds the summary and a generated index.
When a file passes `sdd.maxChars` characters, its largest subsections move into files named for
their anchors, leaving behind a pointer — the heading, linking the new file — and a section file
that fits back into its parent's is merged back, so the agent always reads whole files instead of
grepping a long one. References are ids, `SDD001§3.2`, never paths, so nothing breaks when files split or merge.

Each store also has an index, `index.generated.md` by default: every doc, its title linking its
`README.md`, then its summary — for the ADRs, every record and its status — so an agent picks the
docs to open from one file instead of guessing from folder names. It is generated and git-ignored, so it never conflicts on a merge. `fix`
rewrites it after writing, and a start-of-turn hook rewrites it before every prompt, so a pull, a
checkout or a rebase shows in it at once.

The plugin's Stop hook checks the SDDs changed in a turn before the turn ends, and sends problems
back to the agent. The plugin sets up both hooks in Claude Code; other agents can have them wired in by hand.
It does nothing in a repository whose config names neither `paths.sddRoot` nor `paths.kbRoot`, and on
first use the skill proposes the `CLAUDE.md` or `AGENTS.md` lines that make sessions read and
update SDDs and the knowledge base at all. [The skill's README](skills/to-sdd/README.md) has the
format, the bar and the script, a copy of which ships inside the skill folder.

## to-kb

The knowledge base is the repository's memory of the world the product lives in: the services it
integrates and how they behave, the rules outside parties enforce, laws and policies, research
about its market and users, know-how the team wants to keep. One page per topic, `KBDOCnnn-<slug>/`
under `paths.kbRoot`, in the same format as the SDDs, committed so the team shares it.

An SDD is checked against the code; a knowledge-base fact cannot be, so every fact an agent adds
cites its source — a URL with the date read, an attachment, or a record in the page's `Evidence`
section — and the skill writes only what you confirm. The two stores cite each other: an SDD rule
built around an outside constraint cites the page that holds it, and a page may link the code it is
about. When that code changes, `to-sdd` reports the page's section, so it is looked at again.

`to-sdd` and `to-kb` share one init and one block for `CLAUDE.md` or `AGENTS.md`: whichever runs
first sets up both stores. [The skill's README](skills/to-kb/README.md) has what belongs and how
sources are kept.

## update-instructions

```
/skillbox:update-instructions [--dry-run] [file ...]
```

The block the init wrote into `CLAUDE.md` or `AGENTS.md` is a copy, and a plugin update can change
the block it ships. This rewrites each copy that differs — only the lines between its markers — and
adds the block to each file named that has none. `--dry-run` shows the lines that go and come.
A copy written by a newer plugin is left alone, so teammates a version apart do not undo each
other's update. `check` warns while a copy is out of date, so the skills mention it when they run.

It runs `doc-check.js instructions`, which any agent, or you from a terminal, can run directly:
`node <skill folder>/scripts/doc-check.js instructions` from the repository root.

## Configuration

The skills read one committed file, `.skillbox/tickets.json` at the root of the repository they
work in, and fill in the keys they need on first use: they discover what they can and ask about the
rest. Each skill carries the part it reads in its own `references/config.md`, so it works when
installed on its own. The whole file:

```json
{
  "version": 1,
  "jira": {
    "site": "https://example.atlassian.net",
    "projects": ["PROJ", "OPS"],
    "severityToPriority": {
      "Critical": "Highest",
      "High": "High",
      "Medium": "Medium",
      "Low": "Low"
    }
  },
  "paths": {
    "draftRoot": "devdoc/proposed-tickets",
    "adrRoot": "devdoc/architecture-decisions",
    "adrTemplate": "devdoc/architecture-decisions/template.md",
    "sddRoot": "devdoc/sdd",
    "kbRoot": "devdoc/kb",
    "docRoots": ["devdoc/architecture-decisions", "devdoc/kb", "devdoc/sdd", "devdoc/specs", "devdoc/tech"],
    "glossary": "devdoc/glossary.md"
  },
  "sdd": {
    "maxChars": 24000,
    "index": { "path": "devdoc/sdd/index.generated.md", "summary": "paragraph", "depth": 0 }
  },
  "kb": {
    "maxChars": 24000,
    "index": { "path": "devdoc/kb/index.generated.md", "summary": "paragraph", "depth": 0 }
  },
  "adr": {
    "index": { "path": "devdoc/architecture-decisions/index.generated.md" }
  },
  "domainNotes": ".github/copilot-instructions.md"
}
```

| Key                                        | Filled by                                                      | Read by                                      |
| ------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------- |
| `paths.draftRoot`                          | `draft-ticket`                                                 | `draft-ticket`, `jira-push-ticket`           |
| `paths.adrRoot`, `paths.adrTemplate`       | `to-adr`                                                       | `to-adr`                                     |
| `paths.sddRoot`, `sdd.maxChars`            | `to-sdd` or `to-kb`, one shared init                           | `to-sdd`, the shared script, the Stop hook   |
| `paths.kbRoot`, `kb.maxChars`              | `to-sdd` or `to-kb`, one shared init                           | `to-kb`, the shared script, the Stop hook    |
| `sdd.index`, `kb.index`                    | `to-sdd` or `to-kb`, one shared init                           | the shared script, the start-of-turn hook    |
| `adr.index`                                | `to-adr`, or the `to-sdd` and `to-kb` init                     | the shared script, the start-of-turn hook, `to-sdd`, `to-adr` |
| `paths.glossary`                           | `to-glossary`                                                  | `to-glossary`, `draft-ticket`, the shared script |
| `paths.docRoots`                           | `draft-ticket`; `to-adr`, `to-sdd` and `to-kb` add their roots | `jira-push-ticket`                           |
| `domainNotes`                              | you, by hand                                                   | `draft-ticket`                               |
| `jira.site`                                | whichever skill first cites or pushes an issue                 | `draft-ticket`, `to-adr`, `jira-push-ticket` |
| `jira.projects`, `jira.severityToPriority` | `jira-push-ticket`                                             | `jira-push-ticket`                           |

What each key means, and the init that fills it, is in the skill's own reference:
[draft-ticket](skills/draft-ticket/references/config.md), [to-adr](skills/to-adr/references/config.md),
[to-glossary](skills/to-glossary/references/config.md),
[to-sdd and to-kb](skills/to-sdd/references/config.md) (one file, the same in both), and
[jira-push-ticket](../skillbox-jira/skills/jira-push-ticket/references/config.md) in the addon.
Commit the file. Ignore `.skillbox/cache/`, the place for anything derived or per-developer, and the
index files, which the init adds to `.gitignore`.

## Requirements

Node. Developed against v22; anything with `crypto.randomUUID` will do. The Stop hook and
`doc-check.js refs --changed` also need git.

The fork commands drive Claude Code's own session store and CLI, including two undocumented flags.
See [scripts/README.md](scripts/README.md#version-coupling) for what an upgrade might break.
