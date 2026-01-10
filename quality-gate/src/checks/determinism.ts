import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import { DeterminismResult } from '../types';

const SEED_LIBRARIES = ['seedrandom', 'chance', 'mersenne-twister', 'random-seed'];

export async function determinismCheck(gamePath: string): Promise<DeterminismResult> {
  const files = await glob('**/*.{js,ts,mjs}', {
    cwd: gamePath,
    ignore: ['node_modules/**', 'dist/**', '*.min.js']
  });

  let randomCallsDetected = 0;
  let seedingMechanismFound = false;

  for (const file of files) {
    const filePath = path.join(gamePath, file);
    const content = fs.readFileSync(filePath, 'utf-8');

    const randomCalls = content.match(/Math\.random\s*\(\s*\)/g) || [];
    randomCallsDetected += randomCalls.length;

    if (SEED_LIBRARIES.some(lib => content.includes(lib)) || content.includes('__GAME_SEED')) {
      seedingMechanismFound = true;
    }
  }

  return {
    randomCallsDetected,
    seedingMechanismFound,
    isReproducible: seedingMechanismFound || randomCallsDetected === 0
  };
}