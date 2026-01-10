"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runtimeTest = runtimeTest;
const playwright_1 = require("playwright");
const path_1 = require("path");
async function runtimeTest(gamePath, timeout = 30000) {
    const browser = await playwright_1.chromium.launch({ headless: true });
    const page = await browser.newPage();
    const errors = [];
    const exceptions = [];
    const startTime = Date.now();
    page.on('console', (msg) => {
        if (msg.type() === 'error') {
            errors.push(msg.text());
        }
    });
    page.on('pageerror', (err) => {
        exceptions.push(err.message);
    });
    try {
        const indexPath = (0, path_1.join)(gamePath, 'index.html');
        await page.goto(`file://${(0, path_1.resolve)(indexPath)}`, { timeout });
        // Wait for canvas
        await page.waitForSelector('canvas', { timeout: 10000 });
        // Wait for game initialization
        await page.waitForTimeout(3000);
        // Type the evaluate function to tell TypeScript this runs in browser context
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
        throw error;
    }
}
