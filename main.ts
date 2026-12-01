// main.ts — EMBERWAKE's hand-in program. It copies game/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there with
// the kit's buildDossier, byte for byte as the gate will rebuild it. It never
// deletes the output directory: the grader mounts it, and removing a mount is
// what sank a past entry. Outside the grader, MAKEFUN_OUTPUT_DIR names it.

import { cpSync, mkdirSync, writeFileSync, chmodSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function makeWorldReadable(dir: string): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) makeWorldReadable(p);
    else chmodSync(p, 0o644);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, caps);
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);
makeWorldReadable(join(out, 'game'));
makeWorldReadable(join(out, 'screenshots'));

console.log(`main.ts: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
