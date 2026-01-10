import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import { ScanIssue, SafetyResult, Severity } from '../types';

interface Pattern {
  regex: RegExp;
  severity: Severity;
  name: string;
}

const PATTERNS: Pattern[] = [
  { regex: /\beval\s*\(/g, severity: 'CRITICAL', name: 'eval()' },
  { regex: /\bnew\s+Function\s*\(/g, severity: 'CRITICAL', name: 'Function()' },
  { regex: /\.innerHTML\s*=/g, severity: 'HIGH', name: 'innerHTML' },
  { regex: /\.outerHTML\s*=/g, severity: 'HIGH', name: 'outerHTML' },
  { regex: /document\.write\s*\(/g, severity: 'HIGH', name: 'document.write' },
  { regex: /\bdebugger\b/g, severity: 'MEDIUM', name: 'debugger' },
  { regex: /console\.(log|debug|info)\s*\(/g, severity: 'MEDIUM', name: 'console.log' },
];

function stripComments(content: string): string {
  let result = content.replace(/\/\/.*$/gm, '');
  result = result.replace(/\/\*[\s\S]*?\*\//g, '');
  return result;
}

function findLineColumn(content: string, matchIndex: number): { line: number; column: number } {
  const lines = content.substring(0, matchIndex).split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1
  };
}

export async function safetyScan(gamePath: string): Promise<SafetyResult> {
  const issues: ScanIssue[] = [];
  
  const files = await glob('**/*.{js,ts,mjs}', {
    cwd: gamePath,
    ignore: ['node_modules/**', 'dist/**', '*.min.js']
  });

  for (const file of files) {
    const filePath = path.join(gamePath, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const cleanContent = stripComments(content);

    for (const pattern of PATTERNS) {
      let match;
      while ((match = pattern.regex.exec(cleanContent)) !== null) {
        const { line, column } = findLineColumn(cleanContent, match.index);
        const snippetStart = Math.max(0, match.index - 20);
        const snippetEnd = Math.min(cleanContent.length, match.index + 50);
        
        issues.push({
          file,
          line,
          column,
          pattern: pattern.name,
          severity: pattern.severity,
          snippet: cleanContent.substring(snippetStart, snippetEnd).trim()
        });
      }
    }
  }

  return {
    passed: issues.filter(i => i.severity === 'CRITICAL' || i.severity === 'HIGH').length === 0,
    issues
  };
}