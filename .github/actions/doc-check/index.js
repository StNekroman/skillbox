// The doc-check GitHub Action: runs the plugin's doc checker, `check --format github`, on the
// repository the workflow checked out, so each problem shows on the pull request beside its line.
// The checker runs from this checkout of skillbox, at the ref the workflow names, so that ref pins
// the rules as well as the action. A JavaScript action: the runner brings its own Node, and the
// workflow needs no setup-node step.

const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', '..', '..', 'plugins', 'skillbox', 'scripts', 'doc-check', 'doc-check.js');

// An input as the runner passes it: INPUT_<NAME>, upper-cased, spaces as underscores.
const input = (name) => (process.env[`INPUT_${name.replace(/ /g, '_').toUpperCase()}`] || '').trim();

const escapeData = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const fail = (message) => {
  console.log(`::error title=doc-check::${escapeData(message)}`);
  return 1;
};

function main() {
  const numbersOnly = input('numbers-only') || 'false';
  if (!['true', 'false'].includes(numbersOnly)) return fail(`numbers-only takes true or false, not ${numbersOnly}`);
  const cwd = path.resolve(process.env.GITHUB_WORKSPACE || process.cwd(), input('working-directory') || '.');
  const args = [SCRIPT, 'check', '--format', 'github', ...(numbersOnly === 'true' ? ['--numbers'] : [])];
  // The checker's findings go to stdout, already as workflow commands. On a failure its stderr is
  // what stopped it before it could check — no config, a bad key — and becomes one annotation;
  // otherwise whatever is there, a Node warning, passes through to the log.
  const r = spawnSync(process.execPath, args, { cwd, stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8' });
  if (r.error) return fail(r.error.message);
  const stderr = (r.stderr || '').trim();
  if (r.status === 0) {
    if (stderr) console.error(stderr);
    return 0;
  }
  if (stderr) fail(stderr.replace(/^Error: /, ''));
  return 1;
}

process.exitCode = main();
