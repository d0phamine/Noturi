import { writeTextFile } from "@tauri-apps/plugin-fs"

import { beforeEach, describe, expect, it, vi } from "vitest"

import { FsStore } from "@/store/FsStore"
import { type FileTabDataType, WorkspaceStore } from "@/store/WorkspaceStore"

vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }))
vi.mock("@tauri-apps/plugin-fs", () => ({
	readDir: vi.fn(),
	readTextFile: vi.fn(),
	writeTextFile: vi.fn()
}))

const makeStore = () => {
	const store = new WorkspaceStore(new FsStore())
	return { store, writeTextFile: vi.mocked(writeTextFile) }
}

const makeTab = (filePath: string, fileName: string): FileTabDataType => ({
	id: `${fileName}-${Math.random().toString(36).slice(2)}`,
	filePath,
	fileName,
	content: "",
	originalContent: "",
	changed: false
})

const tabByPath = (store: WorkspaceStore, filePath: string): FileTabDataType | undefined =>
	store.WorkspaceStoreData.workspaces
		.flatMap((ws) => ws.tabs)
		.find((t) => t.filePath === filePath)

/** Открывает файлы в воркспейсе и делает каждый изменённым */
const openAndChange = (store: WorkspaceStore, wsId: string, tabs: FileTabDataType[]) => {
	tabs.forEach((tab) => store.addTabToWorkspace(tab, wsId))
	tabs.forEach((tab) => {
		store.setActiveFileTabIdInWorkspace(wsId, tab.id)
		store.setFileChanged(`${tab.fileName} edits`, wsId)
	})
}

beforeEach(() => {
	vi.clearAllMocks()
})

describe("WorkspaceStore.saveFileTab — R-1", () => {
	it("снимает changed только у сохранённого файла, активный таб остаётся изменённым", async () => {
		const { store, writeTextFile } = makeStore()
		const wsId = store.createWorkspace()
		const a = makeTab("C:\\tmp\\a.txt", "a.txt")
		const b = makeTab("C:\\tmp\\b.md", "b.md")
		openAndChange(store, wsId, [a, b])

		// A — активный таб с несохранёнными правками
		store.setActiveFileTabIdInWorkspace(wsId, a.id)
		expect(tabByPath(store, a.filePath)?.changed).toBe(true)

		// Сохраняем фоновый таб B (как из диалога закрытия)
		store.saveFileTab(tabByPath(store, b.filePath))
		await vi.waitFor(() => {
			expect(tabByPath(store, b.filePath)?.changed).toBe(false)
		})

		expect(writeTextFile).toHaveBeenCalledWith(b.filePath, `${b.fileName} edits`)
		// Главное: флаг «изменён» у активного файла A должен сохраниться
		expect(tabByPath(store, a.filePath)?.changed).toBe(true)
	})

	it("снимает changed у копий файла в других воркспейсах (синхронизация по filePath)", async () => {
		const { store } = makeStore()
		const ws1 = store.createWorkspace()
		const a = makeTab("C:\\tmp\\a.txt", "a.txt")
		store.addTabToWorkspace(a, ws1)
		store.setActiveFileTabIdInWorkspace(ws1, a.id)
		store.setFileChanged("draft", ws1)

		// split: тот же файл во втором воркспейсе
		store.splitWorkspace(tabByPath(store, a.filePath)!)
		const ws2 = store.WorkspaceStoreData.activeWorkspaceId
		expect(ws2).not.toBe(ws1)

		store.saveFileTab(tabByPath(store, a.filePath))
		await vi.waitFor(() => {
			expect(tabByPath(store, a.filePath)?.changed).toBe(false)
		})
		// Обе копии файла должны быть «чистыми»
		const copies = store.WorkspaceStoreData.workspaces
			.flatMap((ws) => ws.tabs)
			.filter((t) => t.filePath === a.filePath)
		expect(copies).toHaveLength(2)
		copies.forEach((copy) => expect(copy.changed).toBe(false))
	})
})

describe("WorkspaceStore.deleteFileTab — выбор нового активного таба", () => {
	it("после закрытия активного таба активируется последний по истории", () => {
		const { store } = makeStore()
		const wsId = store.createWorkspace()
		const a = makeTab("C:\\tmp\\a.txt", "a.txt")
		const b = makeTab("C:\\tmp\\b.txt", "b.txt")
		const c = makeTab("C:\\tmp\\c.txt", "c.txt")
		;[a, b, c].forEach((tab) => store.addTabToWorkspace(tab, wsId))
		;[a, b, c].forEach((tab) => store.setActiveFileTabIdInWorkspace(wsId, tab.id))

		store.deleteFileTab(c.id, wsId)

		const ws = store.WorkspaceStoreData.workspaces.find((w) => w.id === wsId)
		expect(ws?.activeWsTabId).toBe(b.id)
	})

	it("закрытие последнего таба воркспейса удаляет воркспейс и сбрасывает активный", () => {
		const { store } = makeStore()
		const ws1 = store.createWorkspace()
		const only = makeTab("C:\\tmp\\only.txt", "only.txt")
		store.addTabToWorkspace(only, ws1)

		store.deleteFileTab(only.id, ws1)

		expect(store.WorkspaceStoreData.workspaces).toHaveLength(0)
		expect(store.WorkspaceStoreData.activeWorkspaceId).toBe("")
	})
})
