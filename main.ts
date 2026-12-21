// The Clockmaker's Last Hour — hand-in program for the make.fun
// escape-room bounty (best-escape-room-game-20261221-1600).
//
// The job, in order:
//   1. Check the entry beside this file: the playable page must exist
//      and screenshots/ must hold 3–4 images inside the size cap.
//   2. Copy game/ and screenshots/ into the output directory
//      (/output in the grader, MAKEFUN_OUTPUT_DIR locally).
//   3. Build dossier.json from that copied tree with the vendored
//      builder, so the dossier can only describe what was handed in.
//
// Local trial run (Node 22, standard library only):
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

const repoRoot = dirname(fileURLToPath(import.meta.url));

function preflight(): string[] {
  const problems: string[] = [];
  const page = join(repoRoot, 'game', 'index.html');
  if (!existsSync(page) || !statSync(page).isFile()) {
    problems.push('game/index.html is missing — nothing for an apprentice to open.');
  }
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing — the entry needs its stills.');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > CAPS.screenshots!.max) {
    problems.push(`screenshots/ holds ${shots.length} file(s); the gate wants 3–${CAPS.screenshots!.max}.`);
  }
  for (const name of shots) {
    const full = join(shotsDir, name);
    if (!statSync(full).isFile()) { problems.push(`screenshots/${name} is not a plain file.`); continue; }
    if (!['.png', '.jpg', '.jpeg'].includes(extname(name).toLowerCase())) {
      problems.push(`screenshots/${name} is not a PNG or JPEG.`);
    }
    const { size } = statSync(full);
    if (size > CAPS.screenshots!.max_bytes) {
      problems.push(`screenshots/${name} is ${size} bytes, over the ${CAPS.screenshots!.max_bytes}-byte cap.`);
    }
  }
  return problems;
}

function main(): void {
  const problems = preflight();
  if (problems.length > 0) {
    console.error("The Clockmaker's Last Hour is not ready to hand in:");
    for (const problem of problems) console.error('  - ' + problem);
    process.exitCode = 1;
    return;
  }
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR?.trim() || '/output');
  try {
    mkdirSync(outDir, { recursive: true });
    cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
    const dossier = buildDossier(outDir, CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    console.log(`The Clockmaker's Last Hour handed in: game/, screenshots/ and dossier.json (${dossier.byteLength} bytes) are in ${outDir}`);
  } catch (err) {
    console.error(err instanceof DossierError
      ? `Dossier refused: ${err.message}`
      : `Hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}

main();
