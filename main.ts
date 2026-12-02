// Letter Market hand-in program (Node 22, standard library only, no network).
// Copies game/ and screenshots/ from this repository to the output directory and
// writes dossier.json there with the unchanged make.fun library in vendor/.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own limits: the dossier text cap, the screenshot caps and the game/ tree caps.
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Copies one directory of the repository into the output, replacing any earlier copy
// so a second run leaves exactly the same files as the first.
function handInDirectory(name: string): void {
  const from = join(repositoryRoot, name);
  const to = join(outputDir, name);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

// A repository without game/index.html has nothing to hand in: say so plainly and stop.
if (!existsSync(join(repositoryRoot, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing, so there is no game to hand in.');
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
handInDirectory('game');
handInDirectory('screenshots');

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, GATE_CAPS));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  process.exitCode = 1;
}
