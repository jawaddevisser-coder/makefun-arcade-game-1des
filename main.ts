// Emberkeeper — entrypoint for the make.fun arcade bounty.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, so the
// grader can check the entry without ever seeing this repository.
// Node 22, standard library only, no network, deterministic: two runs
// write the same bytes.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`emberkeeper: ${message}`);
  process.exit(1);
}

try {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
} catch (error) {
  fail(`could not copy game/ and screenshots/ into ${outDir}: ${(error as Error).message}`);
}

let dossier: Uint8Array;
try {
  dossier = buildDossier(outDir, caps);
} catch (error) {
  if (error instanceof DossierError) {
    const limit = error.limit ? ` (limit: ${error.limit})` : '';
    fail(`dossier refused${limit}: ${error.message}`);
  }
  fail(`dossier failed: ${(error as Error).message}`);
}

try {
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (error) {
  fail(`could not write dossier.json: ${(error as Error).message}`);
}

console.log(`emberkeeper: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
