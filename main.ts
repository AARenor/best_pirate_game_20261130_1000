// Hand in Blacktide Run: copy the offline game and its browser screenshots, then build the dossier.
// Node 22, standard library only. MAKEFUN_OUTPUT_DIR replaces /output outside the grader.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  rmSync(join(output, folder), { recursive: true, force: true });
  mkdirSync(join(output, folder), { recursive: true });
  if (existsSync(join(root, folder))) cpSync(join(root, folder), join(output, folder), { recursive: true });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, limits));
  console.log(`Blacktide Run handed in: ${join(output, 'dossier.json')}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: buildDossier refused the entry: ${error.message}`);
  process.exitCode = 1;
}
