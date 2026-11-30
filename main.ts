// main.ts — hands the EMBERWAKE entry in: copies game/ and screenshots/
// into the output directory and writes dossier.json with buildDossier.
// Runs on Node 22, standard library only, no network, deterministic:
// two runs write identical bytes. It never deletes the output directory.
import { cp, mkdir, writeFile, chmod, readdir, stat } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

async function copyTree(src: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyTree(from, to);
    } else if (entry.isFile()) {
      await cp(from, to);
      await chmod(to, 0o644);
    }
  }
}

async function main(): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  const gameStat = await stat(gameSrc);
  if (!gameStat.isDirectory()) throw new Error('game/ is missing');
  const shotsStat = await stat(shotsSrc);
  if (!shotsStat.isDirectory()) throw new Error('screenshots/ is missing');
  await copyTree(gameSrc, join(outputDir, 'game'));
  await copyTree(shotsSrc, join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, { text_max_bytes: 163840 });
  const dossierPath = join(outputDir, 'dossier.json');
  await writeFile(dossierPath, dossier, 'utf8');
  await chmod(dossierPath, 0o644);
}

await main();
