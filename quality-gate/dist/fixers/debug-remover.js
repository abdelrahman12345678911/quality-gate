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
exports.removeDebugCode = removeDebugCode;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const glob_1 = require("glob");
async function removeDebugCode(gamePath) {
    const results = [];
    const files = await (0, glob_1.glob)('**/*.{js,ts,mjs}', {
        cwd: gamePath,
        ignore: ['node_modules/**', 'dist/**']
    });
    for (const file of files) {
        const filePath = path.join(gamePath, file);
        let content = fs.readFileSync(filePath, 'utf-8');
        const original = content;
        // Remove console statements - more aggressive pattern
        // Handles: console.log(), console.debug(), console.info(), console.warn(), console.error()
        content = content.replace(/console\.(log|debug|info|warn|error)\s*\([^)]*\)\s*;?/g, '');
        // Remove debugger statements - catches debugger anywhere, not just at line start
        content = content.replace(/\bdebugger\b\s*;?/g, '');
        // Clean up multiple blank lines (more than 2 consecutive)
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
