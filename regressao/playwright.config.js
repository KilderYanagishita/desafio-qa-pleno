// @ts-check
const { defineConfig } = require('@playwright/test');

const HOJE = '2026-11-18';

module.exports = defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    headless: true,
    trace: 'off',
    channel: process.env.CI ? undefined : 'chrome',
  },
  projects: [
    { name: 'v1', use: { baseURL: 'http://localhost:3001' }, metadata: { versao: 'v1', erp: 'http://localhost:4001' } },
    { name: 'v2', use: { baseURL: 'http://localhost:3002' }, metadata: { versao: 'v2', erp: 'http://localhost:4002' } },
  ],
  webServer: [
    {
      command: 'node ../server.js v1',
      url: 'http://localhost:3001/api/versao',
      reuseExistingServer: true,
      timeout: 20_000,
      env: { ...process.env, HOJE },
    },
    {
      command: 'node ../server.js v2',
      url: 'http://localhost:3002/api/versao',
      reuseExistingServer: true,
      timeout: 20_000,
      env: { ...process.env, HOJE },
    },
  ],
});
