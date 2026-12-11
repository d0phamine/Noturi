import { spawn } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, openSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

/**
 * Поднимает живое приложение для E2E:
 * - vite (фронтенд на :1420) — напрямую через node, без npm;
 * - cargo run (оболочка Tauri) — с CDP-портом WebView2 для Playwright;
 * - тестовую папку с файлами сценариев.
 *
 * Нативный диалог выбора папки в тестах подменяется на уровне страницы
 * (addInitScript в smoke.spec.ts), поэтому interacting с OS-диалогом не нужен.
 */

const CDP_PORT = 9222
const VITE_URL = "http://localhost:1420"
const CDP_URL = `http://127.0.0.1:${CDP_PORT}`
const REPO_ROOT = join(import.meta.dirname, "..", "..")
const STATE_FILE = join(import.meta.dirname, ".e2e-state.json")

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(url: string, timeoutMs: number, what: string): Promise<void> {
	const deadline = Date.now() + timeoutMs
	while (Date.now() < deadline) {
		try {
			const res = await fetch(url)
			if (res.ok) return
		} catch {
			// ещё не поднялось
		}
		await sleep(1000)
	}
	throw new Error(`${what} не поднялся за ${timeoutMs} мс: ${url}`)
}

async function main(): Promise<void> {
	const cargoBin = join(process.env.USERPROFILE ?? "", ".cargo", "bin", "cargo.exe")
	if (!existsSync(cargoBin)) {
		throw new Error(`cargo.exe не найден в ${cargoBin} — нужен Rust toolchain`)
	}
	const viteJs = join(REPO_ROOT, "node_modules", "vite", "bin", "vite.js")
	if (!existsSync(viteJs)) {
		throw new Error(`vite не найден: ${viteJs} — выполните npm install`)
	}

	const env = {
		...process.env,
		WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${CDP_PORT}`
	}

	const testDir = mkdtempSync(join(tmpdir(), "noturi-e2e-"))
	mkdirSync(join(testDir, "sub"), { recursive: true })
	writeFileSync(join(testDir, "a.txt"), "content A line", "utf8")
	writeFileSync(join(testDir, "z.md"), "# Zed markdown file", "utf8")
	writeFileSync(join(testDir, "sub", "b.txt"), "nested B content", "utf8")
	writeFileSync(join(testDir, "readonly.txt"), "read only content stays", "utf8")
	chmodSync(join(testDir, "readonly.txt"), 0o444)

	const logsDir = join(REPO_ROOT, "test-results")
	mkdirSync(logsDir, { recursive: true })
	const logFd = (name: string): number => openSync(join(logsDir, name), "a")

	const viteProc = spawn(
		process.execPath,
		[viteJs, "--config", join(REPO_ROOT, "vite.e2e.config.ts")],
		{
			cwd: REPO_ROOT,
			stdio: ["ignore", logFd("vite.log"), logFd("vite.log")]
		}
	)
	const appProc = spawn(cargoBin, ["run"], {
		cwd: join(REPO_ROOT, "src-tauri"),
		env,
		stdio: ["ignore", logFd("app.log"), logFd("app.log")]
	})

	await waitFor(VITE_URL, 120_000, "Vite dev-сервер")
	await waitFor(`${CDP_URL}/json/version`, 180_000, "CDP WebView2")

	writeFileSync(
		STATE_FILE,
		JSON.stringify({
			pids: [viteProc.pid, appProc.pid].filter(Boolean),
			folder: testDir,
			cdpPort: CDP_PORT
		})
	)
	console.log(`[e2e] приложение поднято, CDP: ${CDP_URL}, тестовая папка: ${testDir}`)
}

export default main
