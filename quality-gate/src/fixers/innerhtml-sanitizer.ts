import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import { FixResult } from '../types';

export async function sanitizeInnerHTML(gamePath: string): Promise<FixResult[]> {
  const results: FixResult[] = [];
  const files = await glob('**/*.{js,ts,mjs}', {
    cwd: gamePath,
    ignore: ['node_modules/**', 'dist/**']
  });

  for (const file of files) {
    const filePath = path.join(gamePath, file);
    let content = fs.readFileSync(filePath, 'utf-8');
    const original = content;

    content = content.replace(
      /(\w+)\.innerHTML\s*=\s*(\w+)\s*;/g,
      '/* SECURITY FIX */ $1.textContent = $2;'
    );

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf-8');
      results.push({
        file,
        fixer: 'InnerHTMLSanitizer',
        applied: true,
        changes: 'Converted innerHTML to textContent'
      });
    }
  }

  return results;
}