// The doc-check action as the runner starts it: index.js, with its inputs as INPUT_* variables and
// GITHUB_WORKSPACE naming the checkout, against throwaway repositories.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ACTION = path.join(__dirname, '..', 'index.js');
const HAS_GIT = spawnSync('git', ['--version']).status === 0;
const ADR_ONLY = { version: 1, paths: { adrRoot: 'docs/adr' } };
const record = (title) => `# ${title}\n\nStatus: Accepted\n`;
const ADRS = {
  'docs/adr/ADR-1-cas.md': record('ADR-1: Content-addressable storage'),
  'docs/adr/ADR-2-queue.md': record('ADR-2: Services talk through the queue'),
};

function workspace(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skillbox-action-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  for (const [p, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), content);
  }
  return root;
}

// The action's run: its inputs as the runner passes them, from the workspace as its directory.
function runAction(root, inputs = {}) {
  const env = { ...process.env, GITHUB_WORKSPACE: root };
  delete env.NODE_OPTIONS;
  for (const k of Object.keys(env)) if (k.toUpperCase().startsWith('INPUT_')) delete env[k];
  for (const [k, v] of Object.entries(inputs)) env[`INPUT_${k.toUpperCase()}`] = v;
  return spawnSync(process.execPath, [ACTION], { cwd: root, env, encoding: 'utf8' });
}

test('with no inputs it runs every rule, and passes a sound repository', (t) => {
  const r = runAction(workspace(t, { '.skillbox/tickets.json': JSON.stringify(ADR_ONLY), ...ADRS }));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout, 'All ADRs pass.\n');
});

test('numbers-only fails on a clash, and prints it as an annotation', (t) => {
  const root = workspace(t, { '.skillbox/tickets.json': JSON.stringify(ADR_ONLY), ...ADRS, 'docs/adr/0002-retries.md': record('ADR-2: Retries') });
  const r = runAction(root, { 'numbers-only': 'true' });
  assert.equal(r.status, 1);
  assert.match(
    r.stdout,
    /^::error file=docs\/adr\/ADR-2-queue\.md,title=doc-check::docs\/adr\/ADR-2-queue\.md: two ADRs are numbered 2: 0002-retries\.md and ADR-2-queue\.md; renumber the newer one with `next ADR`$/m,
  );
});

test('working-directory finds a config below the workspace; files are named from the git top level', { skip: !HAS_GIT && 'git is not installed' }, (t) => {
  const root = workspace(t, {
    'svc/.skillbox/tickets.json': JSON.stringify(ADR_ONLY),
    ...Object.fromEntries(Object.entries(ADRS).map(([p, c]) => [`svc/${p}`, c])),
    'svc/docs/adr/ADR-1-buckets.md': record('ADR-1: Per-tenant buckets'),
  });
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: root }).status, 0);
  const r = runAction(root, { 'numbers-only': 'true', 'working-directory': 'svc' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^::error file=svc\/docs\/adr\/ADR-1-cas\.md,title=doc-check::svc\/docs\/adr\/ADR-1-cas\.md: two ADRs are numbered 1: /m);
});

test('what stops the checker before it checks becomes one annotation', (t) => {
  const r = runAction(workspace(t, { 'README.md': '# No config\n' }));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^::error title=doc-check::no \.skillbox\/tickets\.json in this directory or above; /m);
  assert.equal(r.stderr, '');
});

test('numbers-only takes true or false', (t) => {
  const r = runAction(workspace(t, { '.skillbox/tickets.json': JSON.stringify(ADR_ONLY) }), { 'numbers-only': 'yes' });
  assert.equal(r.status, 1);
  assert.equal(r.stdout, '::error title=doc-check::numbers-only takes true or false, not yes\n');
});
