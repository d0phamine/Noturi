import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

const r = (p: string): string => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
	resolve: {
		alias: {
			"@": r("./src"),
			"@components": r("./src/components"),
			"@features": r("./src/features"),
			"@layouts": r("./src/layouts"),
			"@pages": r("./src/pages"),
			"@store": r("./src/store"),
			"@styles": r("./src/styles"),
			"@themes": r("./src/themes"),
			"@utils": r("./src/utils")
		}
	},
	test: {
		include: ["tests/unit/**/*.test.ts"],
		environment: "node"
	}
})
