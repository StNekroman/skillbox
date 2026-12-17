# skillbox

Personal Claude Code extensions, packaged as plugins. They live here instead of inside any project
repository, so they are available in every project and are never part of a project commit.

The repository is also its own marketplace: `.claude-plugin/marketplace.json` lists what is here,
so a clone can be installed without publishing anywhere.

## What is here

One core plugin and addons. The rule for where a thing goes: anything that needs an MCP server, a
sign-in, or a runtime beyond Node, or that helps only in a codebase on one stack, gets its own
addon plugin; everything else lives in the core. Names, descriptions and commands of every
installed plugin cost context on every turn, in every repository — including those where a
stack-specific skill can never fire — while an MCP server costs nothing until used. So an addon is
a unit someone can decline, not a folder.

| Plugin                                               | What it does                                                                                                                                             | Components                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [**skillbox**](plugins/skillbox/README.md)           | Core. Fork a conversation at a chosen point, navigate the fork tree, research a problem through competitors and best practice without reading the code, draft tickets and ADRs as markdown, implement a ticket, take open questions one at a time, prototype a page as switchable UI variants, keep a glossary of domain terms, keep SDDs true and a knowledge base beside them | 6 commands, 5 skills, 1 agent, 2 hooks, [5 scripts](plugins/skillbox/scripts/README.md) |
| [**skillbox-jira**](plugins/skillbox-jira/README.md) | Jira addon. Push a ticket draft to Jira as an issue                                                                                                      | 1 skill, 1 MCP server. Depends on `skillbox`                                  |
| [**skillbox-node**](plugins/skillbox-node/README.md) | Node.js addon. Find where a slow Node.js path spends its time                                                                                            | 1 skill. Needs nothing from `skillbox`                                        |

Drilling in:

|                                                                                             |                                                                                     |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [`skillbox:fork-at`](plugins/skillbox/README.md#fork-at)                                    | Fork the conversation at a chosen turn; the parent is untouched                     |
| [`skillbox:fork-tree`](plugins/skillbox/README.md#fork-tree)                                | Show where this session sits among its forks                                        |
| [`skillbox:update-instructions`](plugins/skillbox/README.md#update-instructions)            | The SDD, ADR, glossary and knowledge-base block in `CLAUDE.md` and `AGENTS.md` catches up with the plugin |
| [`skillbox:implement`](plugins/skillbox/README.md#implement)                                | A ticket file becomes working code; you are asked only what is yours to decide      |
| [`skillbox:one-by-one`](plugins/skillbox/README.md#one-by-one)                              | Open questions come one at a time, explained until you can decide                   |
| [`skillbox:prototype`](plugins/skillbox/README.md#prototype)                                | Several different designs of a page, flipped through in the browser from a floating panel |
| [`skillbox:researcher`](plugins/skillbox/README.md#researcher)                              | A problem researched the way the industry sees it: competitors, standards and best practice, sources cited; the code stays closed until you open it |
| [`skillbox:draft-ticket`](plugins/skillbox/skills/draft-ticket/README.md)                   | Settled research becomes one ticket file per deliverable                            |
| [`skillbox:to-adr`](plugins/skillbox/skills/to-adr/README.md)                               | A settled decision becomes an ADR once you accept its summary; anything less, none  |
| [`skillbox:to-glossary`](plugins/skillbox/skills/to-glossary/README.md)                     | A settled domain term enters the glossary, and every session is held to it          |
| [`skillbox:to-sdd`](plugins/skillbox/skills/to-sdd/README.md)                               | The SDDs are made true again after a code change, or when one is found wrong        |
| [`skillbox:to-kb`](plugins/skillbox/skills/to-kb/README.md)                                 | Research and outside facts worth keeping become knowledge-base pages, sources cited |
| [`skillbox-jira:jira-push-ticket`](plugins/skillbox-jira/skills/jira-push-ticket/README.md) | A draft becomes a real issue, and the repository is left consistent                 |
| [`skillbox-node:profile-node`](plugins/skillbox-node/skills/profile-node/README.md)         | A slow Node.js path is measured, not guessed: CPU or waiting first, then where the time goes |

Beside the plugins sits a GitHub Action, [doc-check](.github/actions/doc-check/README.md), that runs
the doc checker in CI. It fails the build on two SDDs, knowledge-base pages or ADRs that took one
number on parallel branches, which no session can see, and on whatever else the checker finds,
each shown on the pull request beside its line.

**Documentation convention.** A `SKILL.md` or a command's `.md` is written for the model — imperative
instructions. A `README.md` beside it is written for a human reading the repository: what the thing
does, when it fires, what it needs. One exception: nothing but real commands may live in
`commands/`, and nothing but real agents in `agents/`, because every `.md` there registers as one.
A `SKILL.md` never links outside its own skill folder: what it needs lives beside it, references in
`references/` and scripts in `scripts/`. A skill can be installed on its own — by another agent, or
by hand — and a link out of its folder would then point at nothing. A `README.md` may link anywhere, because it is read here in
the repository.

## Install

Add this repository as a marketplace once, then install the plugins you want. Installing the Jira
addon installs the core with it; the Node addon stands alone.

```bash
claude plugin marketplace add StNekroman/skillbox
claude plugin install skillbox@skillbox
claude plugin install skillbox-jira@skillbox
claude plugin install skillbox-node@skillbox
```

A local clone works as a marketplace too, with no git involved — useful while developing:

```bash
claude plugin marketplace add /path/to/your/clone
```

Commands, skills and agents arrive namespaced: `/skillbox:fork-at`, `skillbox:researcher`,
`skillbox:draft-ticket`, `skillbox:to-adr`, `skillbox:to-glossary`, `skillbox:to-sdd`,
`skillbox:to-kb`, `skillbox-jira:jira-push-ticket`, `skillbox-node:profile-node`.

To iterate on a plugin without installing it, load it for a single session:

```bash
claude --plugin-dir /path/to/your/clone/plugins/skillbox
```

### Other agents

Every skill is a plain `SKILL.md` folder and carries everything it needs, so an agent that reads
that format can use one copied into its skills directory. The commands are Claude Code only: they
drive Claude Code's own sessions. The plugin sets up its two hooks only in Claude Code — the Stop
hook that checks the docs and the start-of-turn hook that keeps their indexes current — but its
script also speaks the hook formats of Codex, Copilot CLI, Gemini CLI and Cursor, so both can be
wired into those by hand — [to-sdd's README](plugins/skillbox/skills/to-sdd/README.md#the-script-and-the-hooks)
says how. Without the hooks `to-sdd` and `to-kb` still run their checks and rewrite the indexes
themselves; only the end-of-turn check, and an index current after a pull, are missing. `jira-push-ticket` needs the Atlassian MCP server added to that agent by hand.

## Requirements

`skillbox` shells out to Node. Developed against v22; anything with `crypto.randomUUID` will do. Its
Stop hook also needs git.

`skillbox-jira` needs the Atlassian MCP server, which it ships itself.

`skillbox-node` records with Node 22 or newer, for the built-in WebSocket client. The process it
profiles can be any Node with an inspector.
