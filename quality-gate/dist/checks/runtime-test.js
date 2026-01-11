"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runtimeTest = runtimeTest;
const playwright_1 = require("playwright");
const path_1 = require("path");

const IGNORE_PATTERNS = [
    /DevTools/i,
    /Download the Vue Devtools/i,
    /Download the React DevTools/i,
    /Phaser v/i,
    /WebGL/i,
    /canvas/i,
    /AudioContext/i,
    /Slow network/i,
];
function shouldIgnoreMessage(text) {
    return IGNORE_PATTERNS.some(pattern => pattern.test(text));
}
async function runtimeTest(gamePath, timeout = 30000) {
    const browser = await playwright_1.chromium.launch({ headless: true });
    const page = await browser.newPage();
    const errors = [];
    const exceptions = [];
    const startTime = Date.now();
    
    page.on('console', (msg) => {
        const text = msg.text();
        const type = msg.type();
        
        if (type === 'error' && !shouldIgnoreMessage(text)) {
            errors.push(text);
        }
    });
    
    page.on('pageerror', (err) => {
        const message = err.message;
        if (!shouldIgnoreMessage(message)) {
            exceptions.push(message);
        }
    });
    
    page.on('requestfailed', (request) => {
        const url = request.url();
        
        if (!url.includes('favicon') && !url.includes('devtools')) {
            errors.push(`Request failed: ${url}`);
        }
    });
    try {
        const indexPath = (0, path_1.join)(gamePath, 'index.html');
        await page.goto(`file://${(0, path_1.resolve)(indexPath)}`, {
            timeout,
            waitUntil: 'domcontentloaded'
        });
        
        let canvasFound = false;
        try {
            await page.waitForSelector('canvas', { timeout: 10000 });
            canvasFound = true;
        }
        catch (e) {
            
            errors.push('Canvas not found within 10 seconds');
        }
        
        await page.waitForTimeout(5000);
        const canvasInfo = await page.evaluate(() => {
            const canvas = document.querySelector('canvas');
            if (!canvas)
                return null;
            return {
                width: canvas.width,
                height: canvas.height
            };
        });
        const loadTimeMs = Date.now() - startTime;
        await browser.close();
        return {
            passed: errors.length === 0 && exceptions.length === 0,
            loadTimeMs,
            consoleErrors: errors,
            uncaughtExceptions: exceptions,
            canvasFound: canvasInfo !== null,
            canvasDimensions: canvasInfo
        };
    }
    catch (error) {
        await browser.close();
        return {
            passed: false,
            loadTimeMs: Date.now() - startTime,
            consoleErrors: errors,
            uncaughtExceptions: [...exceptions, `Fatal: ${error.message}`],
            canvasFound: false,
            canvasDimensions: null
        };
    }
}
