import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import { FixResult } from '../types';

export async function removeDebugCode(gamePath: string): Promise<FixResult[]> {
  const results: FixResult[] = [];
  const files = await glob('**/*.{js,ts,mjs}', {
    cwd: gamePath,
    ignore: ['node_modules/**', 'dist/**']
  });

  for (const file of files) {
    const filePath = path.join(gamePath, file);
    let content = fs.readFileSync(filePath, 'utf-8');
    const original = content;

    
    content = content.replace(/console\.(log|debug|info|warn|error)\s*\([^)]*\)\s*;?/g, '');
    
    
    content = content.replace(/\bdebugger\b\s*;?/g, '');
    
    
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf-8');
      results.push({
        file,
        fixer: 'DebugRemover',
        applied: true,
        changes: 'Removed console.log and debugger statements'
      });
    }
  }

  return results;
}