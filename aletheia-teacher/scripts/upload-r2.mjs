import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const workspaceRoot = join(projectRoot, '..');
const releaseDir = join(projectRoot, 'release');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  for (const raw of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

// Load .env.local / .env from aletheia-teacher/ first, then workspace root as fallback
loadEnvFile(join(projectRoot, '.env.local'));
loadEnvFile(join(projectRoot, '.env'));
loadEnvFile(join(workspaceRoot, '.env.local'));
loadEnvFile(join(workspaceRoot, '.env'));

const endpoint =
  process.env.R2_ENDPOINT || 'https://191931619c785f6d0391dace071f5533.r2.cloudflarestorage.com';
const bucket = process.env.R2_BUCKET_NAME || 'aletheiacast-installers';
const prefix = (process.env.R2_FOLDER_PREFIX || 'AletheiaTeacher').replace(/^\/+|\/+$/g, '');
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

if (!accessKeyId || !secretAccessKey) {
  console.error(
    'Missing R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY. Add them to aletheia-teacher/.env.local (or root .env.local) or your environment.',
  );
  process.exit(1);
}

if (!existsSync(releaseDir)) {
  console.error('No release/ folder found. Run "npm run build:exe" first.');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'));
const version = String(pkg.version || '').trim();
const latestYmlPath = join(releaseDir, 'latest.yml');

if (!existsSync(latestYmlPath)) {
  console.error('Missing release/latest.yml — run "npm run build:exe" first so electron-builder generates it.');
  process.exit(1);
}

const latestYml = readFileSync(latestYmlPath, 'utf8');
const pathMatch = latestYml.match(/^path:\s*(.+)$/m);
const nsisInstallerName = pathMatch ? pathMatch[1].trim().replace(/^['"]|['"]$/g, '') : '';

const candidates = new Set();
if (nsisInstallerName && existsSync(join(releaseDir, nsisInstallerName))) {
  candidates.add(nsisInstallerName);
  const blockmapName = `${nsisInstallerName}.blockmap`;
  if (existsSync(join(releaseDir, blockmapName))) {
    candidates.add(blockmapName);
  }
}

// Include current version's portable .exe if present (avoid uploading stale older installers or builder-debug.yml)
for (const name of readdirSync(releaseDir)) {
  const full = join(releaseDir, name);
  if (!statSync(full).isFile()) continue;
  if (version && name.includes(version) && (name.endsWith('.exe') || name.endsWith('.blockmap'))) {
    candidates.add(name);
  }
}

// Upload binaries & blockmaps first, and latest.yml last so clients never fetch a manifest before its installer exists.
const files = [...candidates, 'latest.yml'];

const CONTENT_TYPES = {
  '.exe': 'application/octet-stream',
  '.yml': 'text/yaml',
  '.blockmap': 'application/octet-stream',
};

const client = new S3Client({
  region: 'auto',
  endpoint,
  credentials: { accessKeyId, secretAccessKey },
});

console.log(`Publishing AletheiaTeacher v${version} to r2://${bucket}/${prefix}/`);
for (const name of files) {
  const key = `${prefix}/${name}`;
  const body = readFileSync(join(releaseDir, name));
  process.stdout.write(`Uploading ${name} -> r2://${bucket}/${key} ... `);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: CONTENT_TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream',
      CacheControl: name === 'latest.yml' ? 'no-cache' : 'public, max-age=3600',
    }),
  );
  console.log('done');
}

console.log(`\nUploaded ${files.length} file(s) to ${bucket}/${prefix}/`);
