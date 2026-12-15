import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditRecovery } from '../tools/audit-v36-recovery.mjs';

test('recovery audit counts missing files and verifies only explicit SHA-1 values', async () => {
  const root = await mkdtemp(join(tmpdir(), 'v36-audit-'));
  const manifest = join(root, 'manifest.json');
  try {
    await mkdir(join(root, 'src'), { recursive: true });
    await writeFile(join(root, 'src', 'ok.js'), 'export const ok = true;');
    await writeFile(manifest, JSON.stringify({ deployment: { id: 'fixture' }, files: [
      { path: 'src/ok.js', vercelUid: 'not-a-digest' },
      { path: 'src/missing.js', vercelUid: 'also-not-a-digest' }
    ] }));
    const report = await auditRecovery(root, manifest);
    assert.equal(report.total, 2);
    assert.equal(report.present, 1);
    assert.equal(report.missing, 1);
    assert.equal(report.mismatches, 0);
    assert.equal(report.unverified, 1);
    assert.deepEqual(report.missingPaths, ['src/missing.js']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
