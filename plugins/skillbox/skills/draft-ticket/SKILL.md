---
name: draft-ticket
description: Write or update a ticket draft as a markdown file under the repository’s ticket-draft directory, using a fixed ticket structure. Use when chat research has settled enough to be flushed into one or more ticket files; do not use to create, edit, transition, or comment on items in an issue tracker.
metadata:
  prompt-version: "2026-12-02.3"
---

# Draft a Ticket

Turn settled research into ticket files a developer can implement without reading the chat that produced them.

The output is a markdown file in this repository. It may later be copied into an issue tracker, or it may stay here and be read as it is. This skill writes the file and nothing else — it never creates or changes anything in a tracker.

## Configuration

Read `.skillbox/tickets.json` under the repository root before writing anything. It supplies
`paths.draftRoot`, `paths.docRoots`, `domainNotes`, `paths.glossary`, and `jira.site` for citing
issues.

If it is not there, or it has no `paths.draftRoot` — `to-adr` may have created it first — run the
init described in [the configuration reference](references/config.md), then carry on with the request.
If it is there but has no `jira.site` while a ticket in this conversation carries a Jira key, ask
for the site and add it, as the same reference describes. Either way Jira comes up only when a key
is in play — writing a draft does not need a tracker.

## Accepted input

Accept a target directory or area, a working title, an explicit file name or naming pattern, and whatever the conversation has settled. Any of these may be missing; infer the area from the code under discussion and ask only if the destination is still ambiguous.

## One deliverable, one file

Write one file per deliverable. Never merge two deliverables into one ticket to save a file, and never split one deliverable across two files. If the research settled four separate defects, write four files.

A deliverable is one thing a developer can finish, test and merge on its own. If two parts must ship together to be correct, they are one ticket.

## Verify before writing

Every statement about how the code behaves today must be checked against the live code in this session, with a grep or a file read, and cited as `path/to/file.ts:123` relative to the repository root.

- Do not cite from memory, from a nightly index, or from an earlier conversation.
- Do not carry a claim from the chat into the file without checking it. Research notes drift; the file is what a developer will trust.
- Confirm that every repository named in the `Repos` field actually has to change. Drop the ones that do not.
- When `domainNotes` is set, read it before writing about anything it covers. It records the traps a newcomer to this codebase falls into — two columns that are two names for the same thing, a field that means something other than its name. A ticket that gets one wrong sends the developer down the wrong path.
- When `paths.glossary` is set and the file exists, read it before writing. Name every concept it holds by its term — in the title, the slug and the body — and never by a word its entry lists under `_Avoid_`, even when the conversation used that word. Code identifiers are cited as they are. A concept the ticket needs that the glossary lacks keeps the conversation's word; name it in the report as a term to settle. Never edit the glossary: the `to-glossary` skill keeps it.

Read one existing ticket in the target folder before writing, to match its tone and depth.

Do not run builds, tests, migrations or lint to write a ticket. Reading and grep are the right tools here.

## File location and name

Drafts live in `paths.draftRoot`. Write to `<draftRoot>/<area>/<name>.md` unless the user names a different directory — theirs wins, including one they named earlier in the same conversation.

Pick the name by this precedence. First match wins.

1. **The user gave a file name, or a naming pattern.** Use it exactly. Do not add a prefix to a name they chose.
2. **The ticket has an id in a tracker.** Name the file `<ID>.md`. This holds whether the id existed before the draft was written or arrived afterwards.
3. **Otherwise** `<prefix><slug>.md`, where the prefix is the `Type` field lowercased and the slug is kebab-case. A ticket in a chain may also carry its implementation order in front — see `Implementation order` below.

| Type | File name |
|---|---|
| `Bug` | `bug-notifications-survive-archive.md` |
| `Feature` | `feature-notification-read-state.md` |
| `Chore` | `chore-split-limitador-dev-and-prod-config.md` |
| `Spike` | `spike-measure-run-row-growth.md` |

The slug is the title shortened, framed the same way (see `Title` under `Structure`):

- A `Bug`'s slug names the defect, today's behaviour — `bug-notifications-survive-archive`, not `bug-add-clear-on-archive`. A fix changes during implementation; the defect does not.
- A `Feature`'s or `Chore`'s slug names what the ticket delivers: the change (`chore-introduce-nestjs`) or the state it leaves (`feature-notification-read-state`). Never the gap it fills — `chore-http-layer-has-no-framework` says what is missing, not what comes.
- A `Spike`'s slug names what it finds out — `spike-measure-run-row-growth`.

- When an id arrives later, rename the file to `<ID>.md` and rewrite every reference to it as a browse URL. The two happen together, never separately: a rename on its own breaks every inbound link. The `jira-push-ticket` skill, in the `skillbox-jira` plugin, does both as one step.
- Update an existing draft in place. Never create a `-v2` file. Ask before overwriting a file you have not read in this session.

### Implementation order

When one request splits a larger piece of work into tickets that block one another, each ticket in that chain carries its place in the implementation order as a number in front of its name: `1-chore-introduce-nestjs.md`, `2-feature-notification-read-state.md`.

The numbers exist so the directory lists the chain in order. The order to match is VS Code's Explorer: it compares names with numbers read as numbers, so `2` comes before `10`; a digit before a letter; and `-` before `.`.

A sequence orders one chain, and a directory holds at most one sequence. So:

- **Start a sequence only in a directory that has none.** Before writing anything, list the target directory, not its subdirectories. A file whose name starts with a number means it already holds a sequence. A second sequence starting at `1` would collide with it, and one continuing after it would claim this work comes after that work. Unnumbered files do not count. Decide once, before the first file: the batch's own `1-` does not turn numbering off for its `2-`.
- **Offer a new chain its own subdirectory.** When the batch holds a chain that does not join the directory's sequence, ask once, before writing, whether to put the batch in a new subdirectory, and propose a kebab-case name for what the chain delivers: `<target>/<name>/`. The new subdirectory has no sequence, so the batch is numbered there. If the user says no, write the batch into the target directory without numbers. Ask even when the user named the target directory: they chose where the work belongs, not to drop its order.
- **Join an existing sequence where the ticket belongs.** A ticket that blocks, or is blocked by, a numbered ticket in the target directory joins that sequence. It goes after its last blocker and before the first ticket it blocks, or where the conversation placed it. At the end of the sequence it takes the next whole number. Between two tickets it takes a sub-number of the one before, joined by a dot: after `01` comes `01.1`, then `01.2`; between `01.1` and `01.2`, `01.1.1`; before the first, `0.1`. Write the number before it as it is written, padding included. Never use a hyphen for the sub-number: `01-1-bug-…` sorts before `01-chore-…`, because a digit comes before a letter. Never renumber existing tickets to make room.
- **Number only the chain.** A ticket is in the chain when it blocks, or is blocked by, another ticket of the batch or a numbered ticket of the directory. A ticket that is only related to the others, or stands alone, takes no number, even when it sits beside numbered ones.
- **One chain per batch.** When the blocking relations form two or more chains with no blocking between them, number none of them. One sequence across them would order work that has no order.
- **A blocker sorts before every ticket it blocks.** Between tickets of the chain that do not block each other, follow the order the conversation settled. Every ticket gets its own number; two never share one. A new sequence starts at `1`, with no padding.
- **A number is given once, when the file is created.** Never add, remove or change the number of an existing draft: that is a rename, and a rename breaks every inbound link. A draft updated in place keeps its name.
- Rules 1 and 2 above still win. A name the user chose takes no number, and a pushed draft becomes `<KEY>.md` — from then on its order lives in the tracker's blocking links.

## Citing a ticket that is already in Jira

Some of what a draft references is a real Jira issue rather than another draft. Cite those as Jira, never as a file path.

A reference has an id when either is true:

- the file it points at is named `<KEY>.md`;
- the user or the conversation gave you its key.

| The thing being cited | How to write it |
|---|---|
| Has a Jira id | `[PROJ-319 — Concurrent edits overwrite each other silently](<site>/browse/PROJ-319)`, with `<site>` from config |
| Is a draft with no id | `[Give a notification a read state](feature-notification-read-state.md)` |
| Is an ADR, spec or tech doc | a relative path, always — those are documents, not tickets |

This applies everywhere in the file, not only in `Related tickets`, `Blocked by` and `Blocks`. A key named mid-sentence is a citation too and takes the same link.

A relative path to a `<KEY>.md` file is the mistake this rule exists to prevent. That file is a local copy of something that lives in Jira, so a path sends the reader to a snapshot instead of to the issue's real status, assignee and comments — and it breaks silently the moment the file is renamed or deleted.

Never invent an id or a URL. A draft with no id gets a relative path and nothing else; a made-up key is worse than no link.

When the Atlassian MCP server is reachable — it arrives with the `skillbox-jira` plugin — read each cited key once with `getJiraIssue` before writing it. That confirms the key resolves and gives you the issue's real summary for the link text. If the server is unreachable, write the key you were given and say in the report that it is unverified.

## Structure

Copy the skeleton in [the ticket template](references/ticket-template.md) and fill it. Keep the section order exactly as the template has it.

**Five things are mandatory: the title, the field list, the Brief, and the two risk sections at the bottom. Every other section is optional.**

A section exists to carry something the research actually produced. When the research produced nothing for it, leave the section out. An absent section reads as "nothing to say here", which is useful information. An invented section is a false claim a developer will act on, and it costs them more than the gap would have.

So: never write a heading followed by `N/A`, `TBD`, `None`, or a placeholder, and never pad a section to make the file look complete.

The reverse mistake matters too. Omit a section because the ticket has nothing for it, never because filling it would take work.

| Section | Include it when |
|---|---|
| `# Ticket Draft — <title>` | always |
| field list | always |
| `## Brief` | always |
| `## Steps to reproduce` | reproduction is known — this block is all three sections, or none |
| `## Actual result` | as above |
| `## Expected result` | as above |
| `## Why this exists` | there is a mechanism to explain |
| `## Scope` | the change touches files or entities you can name |
| `## Non-goals` | a reader would otherwise assume something is included |
| `## Desired state` | the end state is not already clear from `Expected result` |
| `## Migration plan` | existing rows or a deployed contract have to change |
| `## Acceptance criteria` | the bar is not already stated by `Expected result` |
| `## Test matrix` | anything about the change is testable |
| `## Risk if not implemented` | always |
| `## Implementation risk` | always |
| `## Blast radius` | the change reaches beyond the files it edits |
| `## Open questions` | something is genuinely unresolved |
| `## Related tickets` | a sibling, parent or child draft exists |
| `## References` | a spec, an ADR or an external document decides part of this |
| `## Blocked by` | another ticket or decision has to land first |
| `## Blocks` | another ticket waits on this one |

### Title

One line, after `Ticket Draft — `. It becomes the issue's summary when the draft is pushed.

- A `Bug`'s title states the defect as today's behaviour: "Archived tasks keep their notifications unread".
- A `Feature`'s, `Chore`'s or `Spike`'s title declares the change as an imperative, or the state it leaves: "Introduce NestJS as the API's HTTP layer", "Give a notification a read state". Not the gap it fills.
- Name the deliverable at the level a reader would look it up by. The choices that support it — an adapter, a build tool, the order of the steps — go in `Scope`: "Introduce NestJS as the API's HTTP layer", not "Serve the API from a NestJS app on Fastify, built with SWC, with today's routes behind it".

### Brief

What the ticket is about and what it wants, for a reader who stops here. It sits directly under the field list.

- Two to four sentences of prose. No list, no headings.
- Say what is wrong or missing today, what this ticket changes, and why it matters — who it hits, or what it unblocks.
- Write it for a teammate who does not work in this area. No file paths, no code, no decision or ADR ids, no edge cases, no list of the parts of the change. The sections below carry all of that.
- It is not the title reworded. A bug's title names the defect and any other ticket's names the change; the Brief adds the other half and the reason.

For a bug:

```markdown
## Brief

Archiving a task leaves its notifications unread, so the badge counts items nobody can open. This
ticket marks a task's notifications read when the task is archived. Until then users learn to
ignore the badge.
```

For a chore:

```markdown
## Brief

Dev and prod share one rate-limiter config, so a limit loosened for local testing ships to prod.
This ticket splits it into one config per environment. Per-environment limits for the public API
wait on it.
```

### The reproduction block

`Steps to reproduce`, `Actual result` and `Expected result` open the body, after the Brief and any blocking relations, because they are what a developer reads to confirm they are looking at the right problem.

The three are one block. Write all three or none.

- Steps start from a clean state. Name who is signed in, which space, and what data exists before step 1.
- Steps are concrete. A UI path, or a method plus endpoint plus body. Not "create some events".
- Use as many steps as the reproduction needs. Two is fine; so is nine. Never pad to reach a number, and never merge two actions into one step to look short.
- Record an observation only where something meaningful happens — usually one, at the last step. Do not write a line per step. When an observation follows an earlier step, name it: "After step 3, the badge still reads 5".
- `Actual result` and `Expected result` answer the same observations in the same order. A single observation is a sentence, not a one-item list.
- `Expected result` states behaviour, not an implementation. "The badge drops to 2", not "the handler should clear by subject".

If the ticket is a defect that nobody has reproduced yet, leave the block out and say so in `Why this exists`, naming what would be needed to reproduce it.

### Why this exists

The mechanism, in prose. What the code does today, cited by file and line, and why that produces the actual result.

The Brief already says what the ticket is about. This section starts at the code; do not open it by restating the problem or the goal.

A developer who has never opened this area should be able to find the fault from this section alone. When a ticket has a mechanism, this is the section worth spending effort on; it is also the one that goes stale fastest, so cite lines rather than paraphrasing logic.

A change with no mechanism to explain — a config value, a dependency bump — does not need this section.

### Test matrix

A table of case to expected outcome.

Write it whenever anything about the change is testable. A ticket that could carry a test matrix and does not is unfinished, so omit it only when there is genuinely nothing to assert: a config-only or docs-only change.

Include, when the ticket touches the matching concern:

- a cross-tenant case: the operation never reads or writes another tenant's rows;
- a repeat case: running the operation twice leaves the same state as running it once;
- the empty case: no rows, no notifications, nothing to do — no error;
- the boundary that the mechanism actually turns on, named concretely.

### Risk if not implemented, and Implementation risk

Both are mandatory. They are the two sections that survive when everything else about a ticket is still vague, because they are what a reader weighs when deciding whether to schedule it.

They answer different questions and must not repeat each other.

- `Risk if not implemented` — what breaks, or keeps breaking, while this is deferred. Who notices, and how bad it is for them. This has to agree with the `Severity` field.
- `Implementation risk` — what a wrong implementation breaks. Name the specific paths that share the code being changed, and what a plausible mistake would do to them.

If a risk is genuinely unknown, say what is unknown and what would settle it. That is a real answer. Leaving the section out, or writing "low risk" with nothing behind it, is not.

### Blast radius

How far the change reaches, as opposed to how it can go wrong. `Implementation risk` names the mistakes; this section names the surface.

Write it when the change reaches past the files it edits.

Each entry is one thing about the reach. Give it an id and its own block:

```markdown
### [BR-1] Two producers emit the count, not one

`notifications.controller.ts:147` counts after a write; `create-notification.job-consumer.ts:61`
counts on every notification created. Both carry `count` on the same signal, so both have to change
together or the badge alternates between two meanings.
```

- Number them in the order written, from `BR-1` upward.
- **Ids are permanent.** Append a new entry at the end. Never renumber, and never reuse the id of one you removed — a review report, a PR comment or a verification record may already cite it.
- The title states the reach, not the risk: "The signal crosses api-gateway, which re-declares the payload shape", not "api-gateway might break".
- The block under it says what the entry touches, the path by which the change gets there, and what bounds it. Cite files and lines.
- Other sections may cite an id. A test matrix row reading `covers BR-2` is worth more than writing the same case twice.

Look for an entry in each of these, and write one wherever there is something real:

- a service, table, queue, job, index, cache, search index or client the change touches;
- something that reads a contract being changed and sits outside `Scope` — a shared DTO's other consumers, a gateway that re-declares a payload shape, a second producer of the same event;
- the most users, tenants or rows one mistake could reach, and what bounds it;
- a window where old and new versions run at the same time, and the deploy order that follows;
- a step that cannot be reversed.

A small diff does not mean a small blast radius. Grep for the contract being changed rather than reasoning about who probably consumes it.

### Open questions

Only genuinely unresolved questions belong here. A question the conversation answered is a statement in the body, not a question in this section — the whole point of flushing research to a file is that the answers stop being open.

For each one, write what is unclear, what each answer would mean for the work, and who decides.

### Related tickets

Reference a sibling, parent or child ticket by its title, and name the relation: parent of, child of, or related. Link it by the rule in `Citing a ticket that is already in Jira`. Blocking relations do not go here; they have their own two sections.

### Blocked by, and Blocks

Two directions of one relation, each in its own section, each present only when it has an entry.

- `Blocked by` — what has to land before this ticket can start, or before it can be correct.
- `Blocks` — what cannot proceed until this one lands.

One line per entry: the link, the title, and why it blocks. A bare link does not tell a planner whether the dependency is hard or merely convenient.

`Blocked by` is repeated as short links in the field list, so a reader sees the dependency without scrolling. See `Fields`; the two always change together.

```markdown
## Blocked by

- [PROJ-319 — Concurrent edits overwrite each other silently](https://example.atlassian.net/browse/PROJ-319) — supplies the version column the retry check reads.
- [Give a notification a read state](feature-notification-read-state.md) — needs the mark-read operation and the by-subject route.

## Blocks

- [Notifications survive task completion](bug-notifications-survive-task-completion.md) — has nothing to mark read until this lands.
```

The first entry has a Jira id, the others do not. That is the only thing deciding which form each link takes.

- Link an entry by the rule in `Citing a ticket that is already in Jira`, as in `Related tickets`.
- A blocker outside this repository — another team's work, an infrastructure change, a decision nobody has made — is still an entry. Name it and name who owns it, with no link.
- **Write every relation into both files.** `Blocked by` here is `Blocks` there, and the reverse; `related` stays `related`, and `parent of` becomes `child of`. When the other ticket is a draft, add the reverse entry to its file even if you are not otherwise writing it: read it, add one line to the matching section — creating the section in its template position if it has none — and, when that section is `Blocked by`, the same entry to its `Blocked by` field, creating the field after `Repos` if it has none. Change nothing else. Write that line's reason from the other ticket's point of view.
- A relation written on one side only is lost if that side is pushed first. `jira-push-ticket` creates a Jira link only from an entry naming an issue, so the link has to come from the draft pushed second — and that draft can only create it if it names the first.
- When the other ticket already has a Jira id, write no reverse entry. It is not a draft any more, and a `<KEY>.md` file left for it is only a snapshot. The link is created from this side when this draft is pushed.
- `Blocked by` is not `related`. If this ticket can ship first and still be correct, the other ticket belongs in `Related tickets`.

## Fields

The fields sit directly under the title, as a bullet list with each value in code style — except `Blocked by`, whose values are links:

- **Type:** `Feature`
- **Severity:** `High`
- **Complexity:** `Large`
- **Repos:** `api`, `infra`
- **Blocked by:** [PROJ-319](https://example.atlassian.net/browse/PROJ-319), [feature-notification-read-state](feature-notification-read-state.md)

There is no `Issue` field. A draft that has a tracker id is named for it, so the file name is the only place the id lives and the two can never disagree. There is no status field either: a draft's state lives in its folder and in `Open questions`.

Use these values and no others. A free-form severity drifts within a week.

**Type** — `Bug`, `Feature`, `Chore`, `Spike`.

**Severity** — the consequence of leaving it alone, never the effort to fix it.

| Value | Meaning |
|---|---|
| `Critical` | Data loss, a cross-tenant leak, or the product is unusable for an affected user. No workaround. |
| `High` | A core workflow gives a wrong result or is blocked. A workaround exists but a user would not find it. |
| `Medium` | A workflow is degraded, or wrong in a narrow case. The workaround is obvious. |
| `Low` | Cosmetic, or it affects only internal operation. |

**Complexity** — the shape of the change, not the calendar.

| Value | Meaning |
|---|---|
| `Small` | One service. No schema or contract change. |
| `Medium` | One service, or a contract only its own callers see. May add a column or an index. |
| `Large` | Several services, a migration over existing rows, or two repositories that must deploy in order. |
| `X-Large` | A migration that cannot be rolled back, or a change needing a phased rollout. |


**Repos** — the repositories that must change, comma separated. Unlike the three fields above,
this one has no fixed value set: name the repositories as your organization names them, and name
only what changes.

**Blocked by** — the entries of the `## Blocked by` section on one line, comma separated, in the
section's order, so a reader sees at a glance whether the ticket waits on something. It is a copy of
the section, never written on its own: it appears exactly when the section does, and every edit to
the section's entries makes the same edit here. Each entry is a link with the shortest text that
names it — the Jira key for an issue, the file name without `.md` for a draft — and no reason; the
reasons stay in the section. A blocker outside the repository has nothing to link: name it in a few
words, with its owner.

The field list is mandatory, so every bullet in it needs a real value. If you cannot pick one, say so in the report at the end and let the user decide — do not guess a severity to fill a bullet. `Blocked by` is the one bullet left out when the ticket has no blocker.

Keep the fields consistent with the body. `Blocked by` must list exactly the section's entries. `Severity` must match `Risk if not implemented`. `Complexity` must match `Repos` and any migration named in `Scope`. A numbered ticket sorts after every numbered draft in its `Blocked by`. If they disagree, one of them is wrong; fix it before writing the file.

## Writing style

- Short sentences. Plain words. Keep the technical terms.
- Current state only. No "previously", "this used to", "we changed this". Git holds the history.
- Tables for matrices, prose for mechanism. A mechanism broken into bullets loses the causal chain.
- State a fact once, in the section that owns it. Repetition across sections is how a ticket becomes unreadable.
- No hedging and no filler. Drop "simply", "just", "obviously", "it should be noted".

## Finish

Report to the user:

- each path written, as a clickable relative link, including a sibling that only received a reverse relation entry;
- the `Type`, `Severity` and `Complexity` assigned to each, so a wrong call can be corrected in one line;
- when the batch holds a chain but was written without numbers, why — the user kept it beside another sequence, or the chain split into several;
- the sections you left out where a reader might expect one, in a few words each, so the user can fill a real gap;
- the domain words the tickets use that the glossary lacks, when the repository keeps one;
- the open questions that remain, as a short list they can answer in chat.

Do not paste the file body into chat. The user will open the file.
