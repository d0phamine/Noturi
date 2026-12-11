import { defineConfig } from "@playwright/test"

export default defineConfig({
	testDir: "./tests/e2e",
	testMatch: "**/*.spec.ts",
	timeout: 180_000,
	expect: { timeout: 20_000 },
	workers: 1,
	fullyParallel: false,
	globalSetup: "./tests/e2e/global-setup.ts",
	globalTeardown: "./tests/e2e/global-teardown.ts",
	reporter: [["list"]],
	use: { screenshot: "off", trace: "off", actionTimeout: 15_000 }
})
