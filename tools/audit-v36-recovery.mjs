import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function auditRecovery(root, manifestPath = new URL('../docs/v36-deployment-inventory.json', import.meta.url)) {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const present = [], missing = [], mismatches = [], unverified = [];
  for (const entry of manifest.files) {
    const file = resolve(root, entry.path);
    try {
      const info = await stat(file);
      if (!info.isFile()) { missing.push(entry.path); continue; }
      present.push(entry.path);
      if (entry.sha1) {
        const bytes = await readFile(file);
        const actual = createHash('sha1').update(bytes).digest('hex');
        if (actual !== entry.sha1) mismatches.push({ path: entry.path, expected: entry.sha1, actual });
      } else {
        unverified.push(entry.path);
      }
    } catch {
      missing.push(entry.path);
    }
  }
  return { deployment: manifest.deployment, total: manifest.files.length, present: present.length,
    missing: missing.length, mismatches: mismatches.length, unverified: unverified.length,
    missingPaths: missing, mismatchesDetail: mismatches };
}

const invoked = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invoked) {
  const root = resolve(process.argv[2] || '.');
  const report = await auditRecovery(root);
  console.log(JSON.stringify(report, null, 2));
  if (report.missing || report.mismatches) process.exitCode = 1;
}
