// DUSKLIGHT GP entry program: assemble the output directory the bounty scores.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It copies game/ and screenshots/ from this repository into the output directory (default /output),
// then writes <output>/dossier.json with vendor/makefun-game.ts's buildDossier, using the caps the
// scorer passes from its gate.json. Node 24 runs this file as-is: the standard library only, no build.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });

// A clean copy, so a file left by an earlier run can never leak into this dossier.
for (const name of ['game', 'screenshots']) {
  rmSync(join(outDir, name), { recursive: true, force: true });
  cpSync(join(repoRoot, name), join(outDir, name), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
