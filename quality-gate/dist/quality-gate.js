"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runQualityGate = runQualityGate;
const safety_scan_1 = require("./checks/safety-scan");
const runtime_test_1 = require("./checks/runtime-test");
const determinism_1 = require("./checks/determinism");
const debug_remover_1 = require("./fixers/debug-remover");
const innerhtml_sanitizer_1 = require("./fixers/innerhtml-sanitizer");
const random_seeder_1 = require("./fixers/random-seeder");
async function runQualityGate(gamePath, options) {
    const startTime = Date.now();
    const fixes = [];
    // Apply fixes if requested
    if (options.fix) {
        const debugFixes = await (0, debug_remover_1.removeDebugCode)(gamePath);
        const htmlFixes = await (0, innerhtml_sanitizer_1.sanitizeInnerHTML)(gamePath);
        const seedFix = await (0, random_seeder_1.injectRandomSeed)(gamePath);
        fixes.push(...debugFixes, ...htmlFixes, seedFix);
    }
    // Run checks
    const safety = options.skip.includes('safety')
        ? { passed: true, issues: [] }
        : await (0, safety_scan_1.safetyScan)(gamePath);
    const runtime = options.skip.includes('runtime')
        ? { passed: true, loadTimeMs: 0, consoleErrors: [], uncaughtExceptions: [], canvasFound: true, canvasDimensions: null }
        : await (0, runtime_test_1.runtimeTest)(gamePath, options.timeout);
    const determinism = options.skip.includes('determinism')
        ? { randomCallsDetected: 0, seedingMechanismFound: true, isReproducible: true }
        : await (0, determinism_1.determinismCheck)(gamePath);
    const totalTimeMs = Date.now() - startTime;
    // FIXED: Proper pass/fail criteria
    // - Safety: No issues at all (including MEDIUM severity)
    // - Runtime: Must pass (no errors/exceptions)
    // - Determinism: Must be reproducible
    const passed = safety.issues.length === 0 &&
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
