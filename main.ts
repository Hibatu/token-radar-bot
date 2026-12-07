// token-radar: the token launch radar for make.fun's token-radar-01 bounty.
//
// Usage:  MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
//
// The sealed snapshot comes in on --input (default ../input/snapshot.json). The board, the
// dashboard's data, the dashboard and its three screenshots go out to MAKEFUN_OUTPUT_DIR
// (default ./out), with /output/dossier.json built from vendor/makefun-board.ts.
//
// main.ts is the entrypoint of the whole submission: it takes no other input, writes no other
// file, and makes no network call. Its arguments are the snapshot's path and, for the test
// harness, the output directory.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-board.ts';
import { buildRadar, boardIssue, dataScript, parseSnapshot } from './lib/model.ts';

/** A CLI flag's value: --name value, else `fallback`. */
function flag(args: string[], name: string, fallback: string): string {
  const i = args.indexOf(name);
  if (i >= 0 && i + 1 < args.length) return args[i + 1]!;
  return fallback;
}

/** Where this file runs from: the entry's repo root. */
function repoRoot(): string {
  return new URL('.', import.meta.url).pathname;
}

function main(argv: string[]): void {
  const input = flag(argv, '--input', '../input/snapshot.json');
  const out = process.env.MAKEFUN_OUTPUT_DIR || './out';
  const root = repoRoot();
  const snapshot = parseSnapshot(readFileSync(join(root, input), 'utf8'));
  const { board, radar } = buildRadar(snapshot);
  const issue = boardIssue(board, snapshot);
  if (issue !== null) throw new Error(`board invalid: ${issue}`);
  if (board.length < 100) throw new Error(`board has ${board.length} rows, the gate needs at least 100`);

  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board }, null, 2)}\n`);
  writeFileSync(join(out, 'data.js'), dataScript(radar));

  const dashboard = join(root, 'dashboard');
  const outDashboard = join(out, 'dashboard');
  if (existsSync(outDashboard)) throw new Error('output already has dashboard/; refusing to overwrite it');
  cpSync(dashboard, outDashboard, { recursive: true });
  const screenshots = join(root, 'screenshots');
  const outScreenshots = join(out, 'screenshots');
  if (existsSync(outScreenshots)) throw new Error('output already has screenshots/; refusing to overwrite it');
  cpSync(screenshots, outScreenshots, { recursive: true });

  const dossier = buildDossier(out, {
    text_max_bytes: 65536,
    screenshots: { max: 4, max_bytes: 524288 },
    dashboard: { max_files: 400, max_bytes: 4194304 },
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`board rows: ${board.length} (watchlist ${radar.watchlist_size}, early ${radar.early_size})`);
  console.log(`implied value: $${board[board.length - 1]!.implied_value_usd.toLocaleString('en-US')} to $${board[0]!.implied_value_usd.toLocaleString('en-US')}`);
  console.log(`top: ${board[0]!.name} (rank 1), live rows: ${radar.live.length}`);
}

main(process.argv.slice(2));
