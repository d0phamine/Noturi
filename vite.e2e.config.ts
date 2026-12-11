import { type Plugin, defineConfig } from "vite"

import base from "./vite.config"

/**
 * Конфиг Vite для E2E-прогонов (npm run test:e2e / playwright.config.ts).
 *
 * `invoke` в `window.__TAURI_INTERNALS__` — non-writable/non-configurable, перехватить его из
 * страницы нельзя, поэтому подмена делается на уровне бандла: плагин ниже вшивает в dev-зависимость
 * `@tauri-apps/plugin-dialog` проверку `window.__E2E_DIALOG_PATH` — если она задана, `open()`
 * возвращает этот путь вместо нативного диалога. Прод-сборка использует vite.config.ts без изменений.
 */
const e2eDialogStub = (): Plugin => ({
	name: "e2e-dialog-stub",
	enforce: "pre",
	transform(code, id) {
		if (!id.includes("@tauri-apps_plugin-dialog")) return null
		const target = 'return await invoke("plugin:dialog|open", { options });'
		if (!code.includes(target)) return null
		return {
			code: code.replace(
				target,
				"if (window.__E2E_DIALOG_PATH) { return window.__E2E_DIALOG_PATH; }\n  " + target
			),
			map: null
		}
	}
})

export default defineConfig(async () => {
	const config = await base()
	config.plugins = [...(config.plugins ?? []), e2eDialogStub()]
	return config
})
