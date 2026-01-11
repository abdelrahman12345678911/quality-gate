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
exports.determinismCheck = determinismCheck;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const glob_1 = require("glob");
const SEED_LIBRARIES = ['seedrandom', 'chance', 'mersenne-twister', 'random-seed'];
const SEED_INDICATORS = ['__GAME_SEED', 'mulberry32', 'Math.random = ', 'seedrandom'];
async function determinismCheck(gamePath) {
    // Check both JS and HTML files
    const jsFiles = await (0, glob_1.glob)('**/*.{js,ts,mjs}', {
        cwd: gamePath,
        ignore: ['node_modules/**', 'dist/**', '*.min.js']
    });
    const htmlFiles = await (0, glob_1.glob)('**/*.html', {
        cwd: gamePath,
        ignore: ['node_modules/**', 'dist/**']
    });
    let randomCallsDetected = 0;
    let seedingMechanismFound = false;
    // Check JS files for Math.random() and seed mechanisms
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
    // Check HTML files for injected seed (important for --fix detection)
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
