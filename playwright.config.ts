import { defineConfig, devices } from '@playwright/test'
const localPath=process.env.E2E_CHROMIUM_PATH
const externalBase=process.env.E2E_BASE_URL
const localArgs=process.env.E2E_CHROMIUM_ARGS ? JSON.parse(process.env.E2E_CHROMIUM_ARGS) as string[] : []
export default defineConfig({
  testDir:'./tests/e2e',
  timeout:90_000,
  expect:{timeout:12_000},
  workers:1,
  retries:process.env.CI?1:0,
  reporter:'list',
  use:{
    ...devices['Desktop Chrome'],
    baseURL:externalBase??'http://127.0.0.1:4173',
    trace:'retain-on-failure',
    screenshot:'only-on-failure',
    launchOptions:{
      executablePath:localPath,
      args:[...localArgs,'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'],
    },
  },
  webServer:externalBase?undefined:{
    command:'npm run preview --workspace=linguaway_front -- --host 127.0.0.1 --port 4173',
    url:'http://127.0.0.1:4173',
    reuseExistingServer:false,
    timeout:30_000,
  },
})
