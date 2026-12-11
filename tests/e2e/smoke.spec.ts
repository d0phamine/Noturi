import { type Page, chromium, expect, test } from "@playwright/test"

import { readFileSync } from "node:fs"
import { join } from "node:path"

/**
 * Дымовой сценарий поверх живого приложения (WebView2 через CDP).
 * Нативный диалог выбора папки подменяется на этапе инициализации страницы
 * (addInitScript), поэтому тесты не зависят от OS-диалогов.
 */

interface E2EState {
	folder: string
	cdpPort: number
}

const STATE: E2EState = JSON.parse(
	readFileSync(join(import.meta.dirname, ".e2e-state.json"), "utf8")
)

const DIALOG_STUB = `window.__E2E_DIALOG_PATH = ${JSON.stringify(STATE.folder)};`

const explorerTrigger = (page: Page) => page.locator("[id$='trigger-explorer']")
const selectFolderButton = (page: Page) => page.locator(".chakra-accordion__itemBody button")
const treeItem = (page: Page, name: string) => page.locator("[role='treeitem']", { hasText: name })
const tab = (page: Page, name: string) => page.locator("[role='tab']", { hasText: name })

let page: Page

test.beforeAll(async () => {
	const browser = await chromium.connectOverCDP(`http://127.0.0.1:${STATE.cdpPort}`)
	const context = browser.contexts()[0]
	const existing = context.pages().find((p) => p.url().includes("localhost:1420"))
	page = existing ?? (await context.newPage())

	// Ошибки webview — в вывод прогона, чтобы падения были диагностируемыми
	page.on("pageerror", (err) => console.log(`[pageerror] ${err.message}`))
	page.on("console", (msg) => {
		if (msg.type() === "error" || msg.type() === "warning") {
			console.log(`[console.${msg.type()}] ${msg.text()}`)
		}
	})

	// Стаб диалога должен установиться до выполнения бандла приложения
	await page.addInitScript(DIALOG_STUB)
	await page.reload({ waitUntil: "domcontentloaded" })
	await explorerTrigger(page).waitFor({ state: "visible", timeout: 60_000 })
})

test.afterAll(async () => {
	await page?.close().catch(() => {})
})

test("открывает тестовую папку и строит дерево", async () => {
	await explorerTrigger(page).click()
	await selectFolderButton(page).click()

	const items = page.locator("[role='treeitem']")
	await expect(items).toHaveCount(4, { timeout: 30_000 })
	// Папки перед файлами, по алфавиту
	await expect(items.filter({ hasText: "sub" })).toHaveCount(1)
	await expect(items.filter({ hasText: "a.txt" })).toHaveCount(1)
	await expect(items.filter({ hasText: "readonly.txt" })).toHaveCount(1)
	await expect(items.filter({ hasText: "z.md" })).toHaveCount(1)
})

test("открывает файл, правит и сохраняет по Ctrl+S", async () => {
	await treeItem(page, "a.txt").click()
	await expect(page.locator(".monaco-editor")).toBeVisible({ timeout: 60_000 })
	await expect(page.locator(".view-lines")).toContainText("content A line")

	// Правка: флаг «изменён» появляется
	await page.locator(".monaco-editor").click()
	await page.keyboard.type("XYZ")
	const dot = page.locator("[data-component='tab-icon__changeCircle']")
	await expect(dot).toBeVisible()

	// Ctrl+S в фокусе редактора: файл на диске обновлён, флаг снят
	await page.keyboard.press("Control+s")
	await expect
		.poll(() => readFileSync(join(STATE.folder, "a.txt"), "utf8"), { timeout: 20_000 })
		.toContain("XYZ")
	await expect(dot).toHaveCount(0)
})

test("R-2: открывает read-only файл", async () => {
	await treeItem(page, "readonly.txt").click()
	const tabs = tab(page, "readonly.txt")
	await expect(tabs).toBeVisible({ timeout: 30_000 })
	await expect(page.locator(".view-lines")).toContainText("read only content stays")
})

test("R-1: сохранение фонового таба не сбрасывает changed у активного", async () => {
	// Открываем z.md и правим оба файла
	await treeItem(page, "z.md").click()
	await expect(tab(page, "z.md")).toBeVisible({ timeout: 30_000 })

	await tab(page, "a.txt").click()
	await page.locator(".monaco-editor").click()
	await page.keyboard.type("A2")
	await expect(page.locator("[data-component='tab-icon__changeCircle']")).toBeVisible()

	await tab(page, "z.md").click()
	await page.locator(".monaco-editor").click()
	await page.keyboard.type("ZZZ")
	await expect(page.locator("[data-component='tab-icon__changeCircle']")).toBeVisible()

	// z.md — активный таб (иначе диалог размонтируется при уходе ховера, см. R-6), закрываем
	// его с сохранением. Кнопка закрытия появляется по mouseenter на кружке «изменён» (8×8);
	// физический hover на кружке вызывает осцилляцию «кружок ↔ крестик» (курсор оказывается
	// на краю крестика, mouseleave возвращает кружок), поэтому шлём синтетический mouseover
	const zTab = tab(page, "z.md")
	const zDot = zTab.locator("[data-component='tab-icon__changeCircle']")
	await zDot.dispatchEvent("mouseover", { bubbles: true })
	// Chakra UI v3: CloseButton рендерится как .chakra-button с aria-label="Close"
	await zTab.locator("[aria-label='Close']").click()

	await page.getByRole("button", { name: "save", exact: true }).click()
	await expect(zTab).toHaveCount(0, { timeout: 30_000 })
	await expect
		.poll(() => readFileSync(join(STATE.folder, "z.md"), "utf8"), { timeout: 20_000 })
		.toContain("ZZZ")

	// Главное регрессионное проверка: у a.txt (снова активного) флаг «изменён» на месте
	await expect(page.locator("[data-component='tab-icon__changeCircle']")).toBeVisible()
	await expect(tab(page, "a.txt")).toBeVisible()
})

test("R-3: split добавляет панель, закрытие таба убирает её", async () => {
	await tab(page, "a.txt").click()
	await page.locator("[data-component='workspace-additions'] button").click()
	await expect(page.locator("[data-component='workspace']")).toHaveCount(2, { timeout: 30_000 })

	// Закрываем таб во втором воркспейсе. Копия наследует changed=true от оригинала
	// (R-8: split шарит объект таба), поэтому закрытие идёт через диалог «сохранить?»
	const lastTab = page.locator("[role='tab']", { hasText: "a.txt" }).last()
	const lastDot = lastTab.locator("[data-component='tab-icon__changeCircle']")
	await expect(lastDot).toBeVisible({ timeout: 15_000 })
	await lastDot.dispatchEvent("mouseover", { bubbles: true })
	await lastTab.locator("[aria-label='Close']").click()
	await page.getByRole("button", { name: "no", exact: true }).click()

	await expect(page.locator("[data-component='workspace']")).toHaveCount(1, { timeout: 30_000 })
})
