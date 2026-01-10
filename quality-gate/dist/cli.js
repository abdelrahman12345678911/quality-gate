"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const quality_gate_1 = require("./quality-gate");
const path = __importStar(require("path"));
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
        const result = await (0, quality_gate_1.runQualityGate)(path.resolve(gamePath), options);
        if (options.json) {
            console.log(JSON.stringify(result, null, 2));
        }
        else {
            printHumanReadable(result);
        }
        process.exit(result.passed ? 0 : 1);
    }
    catch (error) {
        console.error('Error:', error);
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
            console.log(`${issue.severity === 'CRITICAL' ? '❌' : '⚠️'} ${issue.severity}: ${issue.pattern}`);
            console.log(`   📍 ${issue.file}:${issue.line}:${issue.column}`);
            console.log(`   💻 ${issue.snippet}\n`);
        });
    }
    console.log('\n────────────────────────────────────────────────────────────');
    console.log('                     RUNTIME TEST');
    console.log('────────────────────────────────────────────────────────────\n');
    console.log(`${result.checks.runtime.passed ? '✅' : '❌'} Load time: ${result.checks.runtime.loadTimeMs}ms`);
    console.log(`${result.checks.runtime.canvasFound ? '✅' : '❌'} Canvas found`);
    console.log(`${result.checks.runtime.consoleErrors.length === 0 ? '✅' : '❌'} Console errors: ${result.checks.runtime.consoleErrors.length}`);
    console.log(`${result.checks.runtime.uncaughtExceptions.length === 0 ? '✅' : '❌'} Exceptions: ${result.checks.runtime.uncaughtExceptions.length}`);
    console.log('\n────────────────────────────────────────────────────────────');
    console.log('                   DETERMINISM CHECK');
    console.log('────────────────────────────────────────────────────────────\n');
    console.log(`${result.checks.determinism.seedingMechanismFound ? '✅' : '❌'} Seeding mechanism: ${result.checks.determinism.seedingMechanismFound}`);
    console.log(`Random calls: ${result.checks.determinism.randomCallsDetected}`);
    console.log(`${result.checks.determinism.isReproducible ? '✅' : '❌'} Reproducible: ${result.checks.determinism.isReproducible}`);
    if (result.fixes.length > 0) {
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
