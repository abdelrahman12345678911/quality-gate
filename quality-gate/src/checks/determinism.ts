import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import { DeterminismResult } from '../types';

const SEED_LIBRARIES = ['seedrandom', 'chance', 'mersenne-twister', 'random-seed'];
const SEED_INDICATORS = ['__GAME_SEED', 'mulberry32', 'Math.random = ', 'seedrandom'];

export async function determinismCheck(gamePath: string): Promise<DeterminismResult> {
  
  const jsFiles = await glob('**/*.{js,ts,mjs}', {
    cwd: gamePath,
    ignore: ['node_modules/**', 'dist/**', '*.min.js']
  });

  const htmlFiles = await glob('**/*.html', {
    cwd: gamePath,
    ignore: ['node_modules/**', 'dist/**']
  });

  let randomCallsDetected = 0;
  let seedingMechanismFound = false;

  
  for (const file of jsFiles) {
    const filePath = path.join(gamePath, file);
    const content = fs.readFileSync(filePath, 'utf-8');

    const randomCalls = content.match(/Math\.random\s*\(\s*\)/g) || [];
    randomCallsDetected += randomCalls.length;

    if (SEED_LIBRARIES.some(lib => content.includes(lib)) || 
        SEED_INDICATORS.some(indicator => content.includes(indicator))) {
      seedingMechanismFound = true;
    }
  }

  
  for (const file of htmlFiles) {
    const filePath = path.join(gamePath, file);
    const content = fs.readFileSync(filePath, 'utf-8');

    if (SEED_INDICATORS.some(indicator => content.includes(indicator))) {
      seedingMechanismFound = true;
    }
  }

  return {
    randomCallsDetected,
    seedingMechanismFound,
    isReproducible: seedingMechanismFound || randomCallsDetected === 0
  };
}