import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, isAbsolute } from 'node:path';
import { cpSync, mkdirSync, existsSync, readdirSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

const outEnv = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const out = isAbsolute(outEnv) ? outEnv : resolve(__dirname, outEnv);

console.log(`Copying game/ and screenshots/ to ${out}...`);
mkdirSync(out, { recursive: true });

const gameSrc = join(__dirname, 'game');
const gameDest = join(out, 'game');
if (existsSync(gameSrc)) {
  mkdirSync(gameDest, { recursive: true });
  cpSync(gameSrc, gameDest, { recursive: true });
}

const shotsSrc = join(__dirname, 'screenshots');
const shotsDest = join(out, 'screenshots');
if (existsSync(shotsSrc)) {
  mkdirSync(shotsDest, { recursive: true });
  cpSync(shotsSrc, shotsDest, { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function reportRefusals(outDir) {
  const reasons = [];
  const gameDir = join(outDir, 'game');
  try {
    const st = lstatSync(gameDir);
    if (!st.isDirectory()) {
      reasons.push('game/: not a directory');
    } else {
      const indexPath = join(gameDir, 'index.html');
      if (!existsSync(indexPath)) {
        reasons.push('game/index.html: no such file');
      } else {
        const indexSt = lstatSync(indexPath);
        if (indexSt.isDirectory()) {
          reasons.push('game/index.html: a directory, not the page');
        } else if (indexSt.size > 1024 * 1024) {
          reasons.push(`game/index.html: ${indexSt.size} bytes, over the 1 MiB limit`);
        }
      }
      let count = 0;
      let totalBytes = 0;
      const stack = [''];
      while (stack.length > 0) {
        const rel = stack.pop();
        let entries;
        try {
          entries = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
        } catch {
          continue;
        }
        for (const e of entries) {
          const path = rel === '' ? e.name : `${rel}/${e.name}`;
          const pathBytes = Buffer.byteLength(path, 'utf8');
          if (pathBytes > caps.game_path_max_bytes) {
            reasons.push(`game/${path}: path length ${pathBytes} bytes exceeds ${caps.game_path_max_bytes} (game_path_max_bytes)`);
          }
          count++;
          if (count > caps.game_max_files) {
            reasons.push(`game/: file count ${count} exceeds ${caps.game_max_files} (game_max_files)`);
          }
          const fullPath = join(gameDir, path);
          let est;
          try {
            est = lstatSync(fullPath);
          } catch {
            continue;
          }
          if (est.isDirectory()) {
            stack.push(path);
          } else if (est.isFile()) {
            totalBytes += est.size;
            if (totalBytes > caps.game_max_bytes) {
              reasons.push(`game/: total bytes ${totalBytes} exceeds ${caps.game_max_bytes} (game_max_bytes)`);
            }
          }
        }
      }
    }
  } catch {
    reasons.push('game/: no such directory');
  }

  const shotsDir = join(outDir, 'screenshots');
  try {
    const shotSt = lstatSync(shotsDir);
    if (!shotSt.isDirectory()) {
      reasons.push('screenshots/: not a directory');
    } else {
      const names = readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name);
      if (names.length === 0) {
        reasons.push('screenshots/: holds no image');
      } else if (names.length > caps.screenshots.max) {
        reasons.push(`screenshots/: holds ${names.length} files, over the ${caps.screenshots.max} allowed (screenshots.max)`);
      }
      for (const name of names) {
        if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
          reasons.push(`screenshots/${name}: invalid name`);
        }
        const shotPath = join(shotsDir, name);
        try {
          const sBytes = readFileSync(shotPath);
          if (sBytes.length > caps.screenshots.max_bytes) {
            reasons.push(`screenshots/${name}: ${sBytes.length} bytes, over the ${caps.screenshots.max_bytes} allowed (screenshots.max_bytes)`);
          }
          const isPng = sBytes.length >= 8 && sBytes[0] === 0x89 && sBytes[1] === 0x50 && sBytes[2] === 0x4e && sBytes[3] === 0x47 && sBytes[4] === 0x0d && sBytes[5] === 0x0a && sBytes[6] === 0x1a && sBytes[7] === 0x0a;
          const isJpg = sBytes.length >= 3 && sBytes[0] === 0xff && sBytes[1] === 0xd8 && sBytes[2] === 0xff;
          if (!isPng && !isJpg) {
            reasons.push(`screenshots/${name}: neither a PNG nor a JPEG`);
          }
        } catch {
          reasons.push(`screenshots/${name}: cannot be read`);
        }
      }
    }
  } catch {
    reasons.push('screenshots/: no such directory');
  }

  for (const r of reasons) {
    console.error(`- ${r}`);
  }
}

try {
  const dossierBytes = buildDossier(out, caps);
  const dossierPath = resolve(out, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);
  console.log(`Successfully built dossier at ${dossierPath} (${dossierBytes.length} bytes).`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier generation refused${err.limit ? ` (limit: ${err.limit})` : ''}: ${err.message}`);
    reportRefusals(out);
  } else {
    console.error('Unexpected error building dossier:', err);
  }
  process.exit(1);
}
