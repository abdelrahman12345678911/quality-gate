#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const quality_gate_1 = require("./quality-gate");
const path_1 = require("path");
const program = new commander_1.Command();
program
    .name('quality-gate')
    .description('Quality control tool for Phaser games')
    .argument('<game-path>', 'Path to game directory')
    .option('-f, --fix', 'Apply automatic fixes', false)
    .option('-j, --json', 'Output as JSON', false)
    .option('-s, --skip <checks>', 'Skip checks (comma-separated)', '')
    .option('-t, --timeout <ms>', 'Runtime test timeout', '30000')
    .option('-v, --verbose', 'Verbose output', false)
    .action(async (gamePath, opts) => {
    try {
        const options = {
            fix: opts.fix,
            json: opts.json,
            skip: opts.skip ? opts.skip.split(',') : [],
            timeout: parseInt(opts.timeout),
            verbose: opts.verbose
        };
        const result = await (0, quality_gate_1.runQualityGate)((0, path_1.resolve)(gamePath), options);
        if (options.json) {
            console.log(JSON.stringify(result, null, 2));
        }
        else {
            printHumanReadable(result);
        }
        process.exit(result.passed ? 0 : 1);
    }
    catch (error) {
        console.error('Error:', error.message || error);
        process.exit(2);
    }
});
function printHumanReadable(result) {
    console.log('\n════════════════════════════════════════════════════════════');
    console.log('                    QUALITY GATE REPORT');
    console.log('════════════════════════════════════════════════════════════\n');
    console.log(`🕐 Time: ${result.totalTimeMs}ms`);
    console.log(`🔄 Result: ${result.passed ? '✅ PASSED' : '❌ FAILED'}\n`);
    console.log('────────────────────────────────────────────────────────────');
    console.log('                     SAFETY SCAN');
    console.log('────────────────────────────────────────────────────────────\n');
    if (result.checks.safety.issues.length === 0) {
        console.log('✅ No issues found');
    }
    else {
        result.checks.safety.issues.forEach((issue) => {
            const icon = issue.severity === 'CRITICAL' ? '❌' : '⚠️';
            console.log(`${icon} ${issue.severity}: ${issue.pattern}`);
            console.log(`   📍 ${issue.file}:${issue.line}:${issue.column}`);
            console.log(`   💻 ${issue.snippet}\n`);
        });
    }
    console.log('\n────────────────────────────────────────────────────────────');
    console.log('                     RUNTIME TEST');
    console.log('────────────────────────────────────────────────────────────\n');
    const rt = result.checks.runtime;
    console.log(`${rt.passed ? '✅' : '❌'} Load time: ${rt.loadTimeMs}ms`);
    console.log(`${rt.canvasFound ? '✅' : '❌'} Canvas found`);
    console.log(`${rt.consoleErrors.length === 0 ? '✅' : '❌'} Console errors: ${rt.consoleErrors.length}`);
    console.log(`${rt.uncaughtExceptions.length === 0 ? '✅' : '❌'} Exceptions: ${rt.uncaughtExceptions.length}`);
    console.log('\n────────────────────────────────────────────────────────────');
    console.log('                   DETERMINISM CHECK');
    console.log('────────────────────────────────────────────────────────────\n');
    const det = result.checks.determinism;
    console.log(`${det.seedingMechanismFound ? '✅' : '❌'} Seeding mechanism: ${det.seedingMechanismFound}`);
    console.log(`Random calls: ${det.randomCallsDetected}`);
    console.log(`${det.isReproducible ? '✅' : '❌'} Reproducible: ${det.isReproducible}`);
    if (result.fixes && result.fixes.length > 0) {
        console.log('\n────────────────────────────────────────────────────────────');
        console.log('                       FIXES APPLIED');
        console.log('────────────────────────────────────────────────────────────\n');
        result.fixes.forEach((fix) => {
            if (fix.applied) {
                console.log(`✅ ${fix.fixer}: ${fix.changes}`);
            }
        });
    }
    console.log('\n════════════════════════════════════════════════════════════\n');
}
program.parse();
