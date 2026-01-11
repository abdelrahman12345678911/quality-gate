import { safetyScan } from './checks/safety-scan';
import { runtimeTest } from './checks/runtime-test';
import { determinismCheck } from './checks/determinism';
import { removeDebugCode } from './fixers/debug-remover';
import { sanitizeInnerHTML } from './fixers/innerhtml-sanitizer';
import { injectRandomSeed } from './fixers/random-seeder';
import { QualityGateResult, CLIOptions } from './types';

export async function runQualityGate(
  gamePath: string,
  options: CLIOptions
): Promise<QualityGateResult> {
  const startTime = Date.now();
  const fixes = [];

  
  if (options.fix) {
    const debugFixes = await removeDebugCode(gamePath);
    const htmlFixes = await sanitizeInnerHTML(gamePath);
    const seedFix = await injectRandomSeed(gamePath);
    fixes.push(...debugFixes, ...htmlFixes, seedFix);
  }

  
  const safety = options.skip.includes('safety') 
    ? { passed: true, issues: [] }
    : await safetyScan(gamePath);

  const runtime = options.skip.includes('runtime')
    ? { passed: true, loadTimeMs: 0, consoleErrors: [], uncaughtExceptions: [], canvasFound: true, canvasDimensions: null }
    : await runtimeTest(gamePath, options.timeout);

  const determinism = options.skip.includes('determinism')
    ? { randomCallsDetected: 0, seedingMechanismFound: true, isReproducible: true }
    : await determinismCheck(gamePath);

  const totalTimeMs = Date.now() - startTime;

  
  const passed = 
    safety.issues.length === 0 && 
    runtime.passed && 
    determinism.isReproducible;

  return {
    passed,
    iterations: 1,
    totalTimeMs,
    checks: {
      safety,
      runtime,
      determinism
    },
    fixes
  };
}