// main.ts — the entry program for EMBERWAKE (best-survival-game-20261130-2200).
// Node 22, standard library only. It copies game/ and screenshots/ from this
// repository into MAKEFUN_OUTPUT_DIR (or /output) and writes dossier.json
// with buildDossier from vendor/makefun-game.ts, exactly as the kit's
// starter does. It never removes the output directory, and it writes the
// same bytes on every run: plain file copies, fixed permissions, no clock.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, chmodSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const root = resolve(import.meta.dirname);
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src).sort()) {
    const s = join(src, name);
    const d = join(dst, name);
    const st = statSync(s);
    if (st.isDirectory()) copyTree(s, d);
    else if (st.isFile()) {
      cpSync(s, d);
      chmodSync(d, 0o644);
    }
  }
}

mkdirSync(out, { recursive: true });
const gameSrc = join(root, 'game');
const shotsSrc = join(root, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('main.ts: game/ is missing from the repository');
if (!existsSync(shotsSrc)) throw new Error('main.ts: screenshots/ is missing from the repository');
copyTree(gameSrc, join(out, 'game'));
copyTree(shotsSrc, join(out, 'screenshots'));
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);
console.log(`EMBERWAKE entry written to ${out} (${dossier.length} byte dossier)`);
