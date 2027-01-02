// Browser tests: the real game in Chromium (the Fire's Silk is one) and WebKit (Safari). See "Run it" in README.md.
import { release } from 'node:os'
import { defineConfig, devices } from '@playwright/test'

const CI = !!process.env.CI
// Playwright's last WebKit for macOS 14 stops as soon as it starts. GitHub always runs both.
const webkit = CI || process.platform !== 'darwin' || parseInt(release()) >= 24
if (!webkit && !process.env.TEST_WORKER_INDEX) console.log('Only Chromium here, as WebKit needs a newer macOS. GitHub runs both.')
export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  fullyParallel: true,
  forbidOnly: CI,
  retries: 0, // a test that only passes sometimes is a failure
  workers: CI ? 4 : undefined,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: CI ? [['list'], ['github']] : 'list',
  use: {
    locale: 'en-GB', timezoneId: 'Europe/London', hasTouch: true, actionTimeout: 8_000,
    trace: 'retain-on-failure', screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 600, height: 880 } } },
    ...webkit ? [{ name: 'webkit', use: { ...devices['iPhone 15'], deviceScaleFactor: 1 } }] : []
  ]
})
