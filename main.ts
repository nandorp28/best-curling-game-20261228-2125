// Button & Broom — entry packager.
// Copies the static game and its screenshots to the output directory and
// writes dossier.json there with the kit's buildDossier, so the dossier the
// grader rebuilds from game/ and screenshots/ matches byte for byte.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this bounty grades under: 160 KiB of source text in the dossier,
// at most 4 screenshots of at most 256 KiB each, and the game tree limits.
const gradingCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyEntryToOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): number {
  const dossier = buildDossier(outputDir, gradingCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  return dossier.length;
}

copyEntryToOutput();
const dossierBytes = writeDossier();
console.log(`Button & Broom packed: dossier.json (${dossierBytes} bytes) in ${outputDir}`);
