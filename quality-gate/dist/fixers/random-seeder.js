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
exports.injectRandomSeed = injectRandomSeed;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const SEED_INJECTION = `
(function() {
  function mulberry32(seed) {
    return function() {
      seed |= 0;
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var urlSeed = new URLSearchParams(location.search).get('seed');
  var seed = urlSeed ? hashCode(urlSeed) : 12345;

  function hashCode(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash) || 1;
  }

  Math.random = mulberry32(seed);
  window.__GAME_SEED = seed;
  console.log('[QualityGate] Seed injected:', seed);
})();
`;
async function injectRandomSeed(gamePath) {
    const indexPath = path.join(gamePath, 'index.html');
    if (!fs.existsSync(indexPath)) {
        return {
            file: 'index.html',
            fixer: 'RandomSeeder',
            applied: false,
            changes: 'index.html not found'
        };
    }
    let content = fs.readFileSync(indexPath, 'utf-8');
    // Check if seed already injected
    if (content.includes('mulberry32') || content.includes('__GAME_SEED')) {
        return {
            file: 'index.html',
            fixer: 'RandomSeeder',
            applied: false,
            changes: 'Seed already present'
        };
    }
    const scriptTag = `<script>${SEED_INJECTION}</script>`;
    // Inject at the earliest possible point for maximum effect
    if (content.includes('<head>')) {
        content = content.replace('<head>', `<head>\n${scriptTag}`);
    }
    else if (content.includes('<body>')) {
        content = content.replace('<body>', `${scriptTag}\n<body>`);
    }
    else if (content.includes('<html>')) {
        content = content.replace('<html>', `<html>\n${scriptTag}`);
    }
    else {
        content = scriptTag + '\n' + content;
    }
    fs.writeFileSync(indexPath, content, 'utf-8');
    return {
        file: 'index.html',
        fixer: 'RandomSeeder',
        applied: true,
        changes: 'Injected PRNG with seed support'
    };
}
