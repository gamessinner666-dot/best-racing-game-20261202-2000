import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

function exportGameArtifact(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  const targetGame = join(OUT_DIR, 'game');
  const targetShots = join(OUT_DIR, 'screenshots');

  rmSync(targetGame, { recursive: true, force: true });
  rmSync(targetShots, { recursive: true, force: true });

  cpSync(join(ROOT, 'game'), targetGame, { recursive: true });
  cpSync(join(ROOT, 'screenshots'), targetShots, { recursive: true });

  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
}

exportGameArtifact();
