import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|scss)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('code conventions', () => {
  it('contains zero source comments in src files', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = collectSourceFiles(srcRoot);
    const offending: string[] = [];

    for (const file of files) {
      if (file.endsWith('codeConventions.test.ts')) {
        continue;
      }
      const content = fs.readFileSync(file, 'utf-8');
      const strippedStrings = content
        .replace(/'(?:\\.|[^'\\])*'/g, "''")
        .replace(/"(?:\\.|[^"\\])*"/g, '""')
        .replace(/`(?:\\.|[^`\\])*`/g, '``');
      if (/(^|[^:\\])\/\//.test(strippedStrings) || /\/\*/.test(strippedStrings)) {
        offending.push(path.relative(process.cwd(), file));
      }
    }

    expect(offending).toEqual([]);
  });
});
