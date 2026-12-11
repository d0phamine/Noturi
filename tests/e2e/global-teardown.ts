import { execSync } from "node:child_process"
import { existsSync, readFileSync, rmSync } from "node:fs"
import { join } from "node:path"

interface E2EState {
	pids?: number[]
	folder?: string
}

/** Останавливает приложение, снесёт тестовую папку и служебный файл состояния. */
async function main(): Promise<void> {
	const stateFile = join(import.meta.dirname, ".e2e-state.json")
	if (existsSync(stateFile)) {
		try {
			const state: E2EState = JSON.parse(readFileSync(stateFile, "utf8"))
			for (const pid of state.pids ?? []) {
				try {
					execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" })
				} catch {
					// процесс мог завершиться сам
				}
			}
			if (state.folder) {
				rmSync(state.folder, { recursive: true, force: true })
			}
		} finally {
			rmSync(stateFile, { force: true })
		}
	}
}

export default main
