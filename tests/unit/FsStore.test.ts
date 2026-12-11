import { type DirEntry, readDir, readTextFile } from "@tauri-apps/plugin-fs"

import { beforeEach, describe, expect, it, vi } from "vitest"

import { type FileTreeMetadata, FsStore } from "@/store/FsStore"

vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }))
vi.mock("@tauri-apps/plugin-fs", () => ({
	readDir: vi.fn(),
	readTextFile: vi.fn(),
	writeTextFile: vi.fn()
}))

const fileMeta = (path: string): FileTreeMetadata => ({ path, isDirectory: false })

const entry = (name: string, isDirectory: boolean): DirEntry => ({
	name,
	isDirectory,
	isFile: !isDirectory,
	isSymlink: false
})

beforeEach(() => {
	vi.clearAllMocks()
})

describe("FsStore.readFile", () => {
	it("возвращает содержимое файла при успешном чтении", async () => {
		vi.mocked(readTextFile).mockResolvedValue("hello world")

		const store = new FsStore()
		await expect(store.readFile(fileMeta("C:\\tmp\\a.txt"))).resolves.toBe("hello world")
		expect(readTextFile).toHaveBeenCalledWith("C:\\tmp\\a.txt")
	})

	it("возвращает undefined при ошибке чтения, не пробрасывая исключение (R-2)", async () => {
		vi.mocked(readTextFile).mockRejectedValue(new Error("access denied"))
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})

		const store = new FsStore()
		// Read-only/занятый файл: раньше openFs(write+append) падал и ошибка уходила
		// в unhandled rejection — теперь чтение должно безопасно отдать undefined
		await expect(store.readFile(fileMeta("C:\\tmp\\readonly.txt"))).resolves.toBeUndefined()
		expect(errorSpy).toHaveBeenCalled()

		errorSpy.mockRestore()
	})

	it("возвращает undefined для директории", async () => {
		const store = new FsStore()
		await expect(
			store.readFile({ path: "C:\\tmp", isDirectory: true })
		).resolves.toBeUndefined()
	})
})

describe("FsStore.setSelectedFolder", () => {
	it("строит дерево: папки перед файлами, по алфавиту, с полными путями", async () => {
		const { open } = await import("@tauri-apps/plugin-dialog")
		vi.mocked(open).mockResolvedValue("C:\\tmp\\root")
		vi.mocked(readDir).mockImplementation(async (dir) => {
			if (dir.toString() === "C:\\tmp\\root") {
				return [entry("zeta.txt", false), entry("sub", true), entry("Alpha.txt", false)]
			}
			return [entry("b.txt", false)]
		})

		const store = new FsStore()
		await store.setSelectedFolder()

		expect(store.FsStoreData.selectedPath).toBe("C:\\tmp\\root")
		const names = store.FsStoreData.selectedFileTree?.map((node) => node.name)
		// Сначала папки, затем файлы, каждая группа по алфавиту
		expect(names).toEqual(["sub", "Alpha.txt", "zeta.txt"])

		const sub = store.FsStoreData.selectedFileTree?.[0]
		// Смешанные разделители (корень с "\", дети через "/") — известный дефект R-12;
		// когда починим — обновить ожидание на "C:\\tmp\\root\\sub"
		expect(sub?.path).toBe("C:\\tmp\\root/sub")
		expect(sub?.children?.[0]?.name).toBe("b.txt")
		// id узлов — валидные uuid
		expect(sub?.children?.[0]?.id).toMatch(/^[0-9a-f-]{36}$/)
	})
})
