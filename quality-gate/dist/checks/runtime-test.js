"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runtimeTest = runtimeTest;
const playwright_1 = require("playwright");
const path_1 = require("path");
// Patterns to IGNORE (normal Phaser/browser warnings)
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
    // Only catch REAL console errors (not warnings)
    page.on('console', (msg) => {
        const text = msg.text();
        const type = msg.type();
        // Only catch actual errors, ignore warnings and info
        if (type === 'error' && !shouldIgnoreMessage(text)) {
            errors.push(text);
        }
    });
    // Catch uncaught JavaScript exceptions - THIS IS CRITICAL
    page.on('pageerror', (err) => {
        const message = err.message;
        if (!shouldIgnoreMessage(message)) {
            exceptions.push(message);
        }
    });
    // Ignore failed requests for common assets that might not exist
    page.on('requestfailed', (request) => {
        const url = request.url();
        // Only report if it's not a common missing asset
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
        // Wait for canvas
        let canvasFound = false;
        try {
            await page.waitForSelector('canvas', { timeout: 10000 });
            canvasFound = true;
        }
        catch (e) {
            // Canvas not found is an error
            errors.push('Canvas not found within 10 seconds');
        }
        // Wait for game initialization and potential errors
        // IMPORTANT: Longer wait for broken-game to trigger delayed errors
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
