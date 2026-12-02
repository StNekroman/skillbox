# skillbox-node

The Node.js addon: tools that help only in a Node.js codebase. They live outside the
[skillbox](../skillbox/README.md) core because every installed skill's description costs context on
every turn, and in a Python or Go repository these can never fire. Nothing here uses the core, and
installing this plugin does not pull it in.

## Components

| Component                                       | Kind  | What                                                                                                    |
| ----------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------- |
| [`profile-node`](skills/profile-node/README.md) | skill | Profiles a running Node process through its inspector port while a workload runs, and reads the profile |

## profile-node

A slow Node.js path is measured, not guessed. The skill attaches to a running process through its
inspector port, records a CPU profile while a workload repeats the slow path, and reads the profile
as a markdown report. The first thing the report settles is whether the path is CPU-bound at all:
a request that waits on a database shows a mostly idle main thread, and the skill then times the
awaits instead of optimizing JavaScript. Then it shows busy time by origin, the hottest functions,
and the call paths into them up to the first frame of your own code, mapped through source maps.
It changes one thing at a time and compares against a baseline taken under the same conditions.

It needs no MCP server and no install: two scripts in the skill folder, and Node. It reads no
configuration. [The skill's README](skills/profile-node/README.md) has the report and the limits.

## Tests

No dependencies — Node's built-in runner. From the repository root:

```bash
npm run test:node
```

`npm test` runs them too, with the rest of the repository's tests. They live in `test/`, outside
the skill folder, so a skill folder copied on its own carries none of them.
`profile-node-model.test.js` covers the source-map lookup, the profile model and the report on
synthetic profiles. `profile-node-cli.test.js` runs both scripts end to end: it starts real Node
processes with their inspector on a free port and records them, so those tests are skipped on a
Node without the built-in WebSocket, and the IPv6 one where `[::1]` cannot be bound.

## Requirements

Recording needs Node 22 or newer, for the built-in WebSocket client. The process being profiled can
be any Node with an inspector. Summarizing works on any recent Node.
