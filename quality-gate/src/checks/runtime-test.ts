import { chromium, Browser, Page } from 'playwright';
import { join, resolve } from 'path';
import { RuntimeResult } from '../types';

export async function runtimeTest(gamePath: string, timeout: number = 30000): Promise<RuntimeResult> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const errors: string[] = [];
  const exceptions: string[] = [];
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
    const indexPath = join(gamePath, 'index.html');
    await page.goto(`file://${resolve(indexPath)}`, { timeout });

    // Wait for canvas
    await page.waitForSelector('canvas', { timeout: 10000 });
    
    // Wait for game initialization
    await page.waitForTimeout(3000);

    // Type the evaluate function to tell TypeScript this runs in browser context
    const canvasInfo = await page.evaluate((): { width: number; height: number } | null => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return null;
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
  } catch (error) {
    await browser.close();
    throw error;
  }
}