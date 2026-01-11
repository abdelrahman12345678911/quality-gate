import * as fs from 'fs';
import * as path from 'path';
import { FixResult } from '../types';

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

export async function injectRandomSeed(gamePath: string): Promise<FixResult> {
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

  if (content.includes('mulberry32') || content.includes('__GAME_SEED')) {
    return {
      file: 'index.html',
      fixer: 'RandomSeeder',
      applied: false,
      changes: 'Seed already present'
    };
  }

  const scriptTag = `<script>${SEED_INJECTION}</script>`;

  
  if (content.includes('<head>')) {
    content = content.replace('<head>', `<head>\n${scriptTag}`);
  } else if (content.includes('<body>')) {
    content = content.replace('<body>', `${scriptTag}\n<body>`);
  } else if (content.includes('<html>')) {
    content = content.replace('<html>', `<html>\n${scriptTag}`);
  } else {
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