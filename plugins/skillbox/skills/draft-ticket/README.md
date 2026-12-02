# draft-ticket

Turns settled research into ticket files a developer can implement without reading the chat that
produced them.

`SKILL.md` is the instruction set, written for the model. This file is the human-facing summary:
what the skill does, when it fires, and what it needs.

## What it produces

One markdown file per deliverable, under `paths.draftRoot` from
[the repository config](references/config.md), named `<type>-<slug>.md` — or `<KEY>.md` once the
ticket has a tracker id.

When one request writes a chain of tickets that block one another, each ticket in the chain carries
its implementation order in front of its name: `1-<type>-<slug>.md`, `2-…`. The numbers are a sequence
within that one batch, so they are given only when the target directory holds no numbered tickets
yet, so that two unrelated sequences never share a directory. When the directory is already numbered,
the skill offers to put the batch in a subdirectory of its own, where it can be numbered. If the user
says no, the batch is written there without numbers. A later ticket that blocks or waits on a
numbered one joins its sequence where it belongs: at the end as the next number, or between two
tickets as a dotted sub-number, `01.1-…`, so VS Code's Explorer lists it in place. Tickets outside
the chain are never numbered.

The structure is fixed and mostly optional: only the title, the field list, `Brief`, `Risk if not
implemented` and `Implementation risk` are mandatory. `Brief` is a few plain sentences under the
field list that say what the ticket is about and what it wants. Every other section appears when
the research produced something for it and is left out when it did not. An absent section is information; an
invented one is a false claim a developer will act on.

## When it fires

When chat research has settled enough to be written down. One deliverable becomes one file — four
settled defects become four files, never one merged ticket.

It does **not** touch an issue tracker. Creating, editing, transitioning or commenting on a real
issue is [jira-push-ticket](../../../skillbox-jira/skills/jira-push-ticket/README.md)'s job, in the
`skillbox-jira` addon, and the separation is deliberate.

## What it needs

| | |
|---|---|
| Config | `paths.draftRoot`, `domainNotes`, `paths.glossary` to name concepts by their terms, and `jira.site` for citing issues by URL |
| Atlassian MCP | Optional; it arrives with the `skillbox-jira` addon. Used only to verify a cited issue key and read its summary; without it the skill says in its report which keys are unverified |
| Tools | Read and grep. It never runs builds, tests, migrations or lint |

## The rule that matters most

Every statement about how the code behaves today is checked against live code in the session and
cited as `path/to/file.ts:123`. Not from memory, not from an earlier conversation, not carried over
from chat without rechecking. Research notes drift; the file is what a developer will trust.

## Files here

| File | What |
|---|---|
| `SKILL.md` | the instructions |
| `references/ticket-template.md` | the skeleton to copy, with every section and its placeholder |
| `references/config.md` | the keys of `.skillbox/tickets.json` this skill reads, and the init that fills them |
