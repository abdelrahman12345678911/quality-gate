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
exports.safetyScan = safetyScan;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const glob_1 = require("glob");
const PATTERNS = [
    { regex: /\beval\s*\(/g, severity: 'CRITICAL', name: 'eval()' },
    { regex: /\bnew\s+Function\s*\(/g, severity: 'CRITICAL', name: 'Function()' },
    { regex: /\.innerHTML\s*=/g, severity: 'HIGH', name: 'innerHTML' },
    { regex: /\.outerHTML\s*=/g, severity: 'HIGH', name: 'outerHTML' },
    { regex: /document\.write\s*\(/g, severity: 'HIGH', name: 'document.write' },
    { regex: /\bdebugger\b/g, severity: 'MEDIUM', name: 'debugger' },
    { regex: /console\.(log|debug|info)\s*\(/g, severity: 'MEDIUM', name: 'console.log' },
];
function stripComments(content) {
    let result = content.replace(/\/\/.*$/gm, '');
    result = result.replace(/\/\*[\s\S]*?\*\//g, '');
    return result;
}
function findLineColumn(content, matchIndex) {
    const lines = content.substring(0, matchIndex).split('\n');
    return {
        line: lines.length,
        column: lines[lines.length - 1].length + 1
    };
}
async function safetyScan(gamePath) {
    const issues = [];
    const files = await (0, glob_1.glob)('**/*.{js,ts,mjs}', {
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
