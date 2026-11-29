import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gameRoot = join(root, 'game');
const modules = ['config', 'random', 'audio', 'cylinder', 'input', 'render', 'breath', 'shots', 'main'];
const forbidden = /\b(?:fetch|XMLHttpRequest|WebSocket|eval|localStorage)\b|https?:\/\//i;
let entries = 0;
let totalBytes = 0;

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    entries += 1;
    const file = join(directory, entry.name);
    assert.equal(lstatSync(file).isSymbolicLink(), false, `symbolic link: ${file}`);
    return entry.isDirectory() ? walk(file) : [file];
  });
}

function checkReference(file, reference) {
  if (reference === 'data:,') return;
  assert.match(reference, /^\.\.?\//, `non-relative reference in ${relative(root, file)}: ${reference}`);
  const target = resolve(dirname(file), reference);
  assert.ok(target.startsWith(`${gameRoot}${sep}`), `reference escapes game/: ${reference}`);
  assert.ok(existsSync(target) && statSync(target).isFile(), `missing reference: ${reference} from ${relative(root, file)}`);
}

for (const module of modules) assert.ok(existsSync(join(gameRoot, 'src', `${module}.js`)), `missing ${module}.js`);

const files = walk(gameRoot);
for (const file of files) {
  const bytes = readFileSync(file);
  totalBytes += bytes.length;
  assert.ok(Buffer.byteLength(relative(gameRoot, file)) <= 1000, `path too long: ${file}`);
  const source = bytes.toString('utf8');
  assert.equal(forbidden.test(source), false, `forbidden API or external URL in ${relative(root, file)}`);
  const patterns = [
    /\b(?:import|export)\s+(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\b(?:src|href)\s*=\s*["']([^"']+)["']/g,
    /\burl\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) checkReference(file, match[1]);
  }
}
assert.ok(entries < 993, 'game/ file count limit');
assert.ok(totalBytes < 48 * 1024 * 1024, 'game/ byte limit');

const index = readFileSync(join(gameRoot, 'index.html'), 'utf8');
assert.match(index, /<script[^>]+type=["']module["'][^>]+src=["']\.\/src\/main\.js["']/i);
assert.equal([...index.matchAll(/<script\b/gi)].length, 1);

const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const expected = ['1-start.jpg', '2-play.jpg', '3-dusk.jpg', '4-breath.jpg'];
assert.deepEqual(shots.map((shot) => shot.name), expected);
assert.deepEqual(shots.map((shot) => shot.query), ['start', 'play', 'dusk', 'breath'].map((name) => `?shot=${name}&seed=1`));
assert.deepEqual(readdirSync(join(root, 'screenshots')).sort(), expected);

function jpegSize(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'JPEG start marker');
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, 'JPEG end marker');
  let offset = 2;
  while (offset + 9 < bytes.length) {
    assert.equal(bytes[offset], 0xff, 'JPEG segment marker');
    const marker = bytes[offset + 1];
    offset += 2;
    const length = bytes.readUInt16BE(offset);
    assert.ok(length >= 2, 'JPEG segment length');
    if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker)) {
      return { height: bytes.readUInt16BE(offset + 3), width: bytes.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
  throw new Error('JPEG dimensions not found');
}

const hashes = new Set();
for (const name of expected) {
  const bytes = readFileSync(join(root, 'screenshots', name));
  assert.ok(bytes.length <= 262144, `${name} exceeds 256 KiB`);
  assert.deepEqual(jpegSize(bytes), { width: 1280, height: 800 }, `${name} dimensions`);
  hashes.add(createHash('sha256').update(bytes).digest('hex'));
  console.log(`${name}: ${bytes.length} bytes, JPEG 1280×800`);
}
assert.equal(hashes.size, 4, 'all screenshot renders must differ');
console.log(`PASS: ${files.length} game sources, ${entries} entries, ${totalBytes} bytes; references and four screenshots valid`);
