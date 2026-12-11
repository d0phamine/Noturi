import { sortFileTreeByAlphabet } from "@/utils"
import { open } from "@tauri-apps/plugin-dialog"
import { readDir, readTextFile, writeTextFile } from "@tauri-apps/plugin-fs"

import { makeAutoObservable, runInAction } from "mobx"
import { v4 as uuidv4 } from "uuid"

export interface FileTreeMetadata {
	path: string
	isDirectory: boolean
}

export interface FileTree extends FileTreeMetadata {
	id: string
	name: string
	children?: FileTree[]
}

export interface IFsStore {
	selectedPath: string | null
	selectedFileTree: FileTree[] | null
}

export class FsStore {
	public FsStoreData: IFsStore = {
		selectedPath: null,
		selectedFileTree: null
	}

	constructor() {
		makeAutoObservable(this)
	}

	/**
	 * Recursive function for setting folder tree for selected folder
	 * @param {string} path - The path to the directory to read.
	 * @private
	 */

	private setSelectedFolderTree = async (path: string): Promise<FileTree[]> => {
		const entries = await readDir(path)

		const sortedDirs = entries
			.filter((elem) => elem.isDirectory)
			.sort((a, b) => sortFileTreeByAlphabet(a, b))
		const sortedFiles = entries
			.filter((elem) => !elem.isDirectory)
			.sort((a, b) => sortFileTreeByAlphabet(a, b))

		const sortedAlphabetArr = sortedDirs.concat(sortedFiles)
		const tree: FileTree[] = []

		for (const entry of sortedAlphabetArr) {
			const fullPath = `${path}/${entry.name}`

			const node: FileTree = {
				id: uuidv4(),
				name: entry.name,
				path: fullPath,
				isDirectory: entry.isDirectory
			}

			if (entry.isDirectory) {
				node.children = await this.setSelectedFolderTree(fullPath)
			}

			tree.push(node)
		}

		return tree
	}

	/**
	 * Function for setting active folder and create FileTree for FileExplorer
	 * @public
	 */

	public setSelectedFolder = async () => {
		try {
			const path = await open({
				multiple: false,
				directory: true,
				recursive: true
			})
			console.log(path, "path")
			if (path) {
				const tree = await this.setSelectedFolderTree(path)
				runInAction(() => {
					this.FsStoreData.selectedPath = path
					this.FsStoreData.selectedFileTree = tree
					console.log(tree)
				})
			}
		} catch (error) {
			console.error(error)
		}
	}

	/**
	 * Function for reading file as text
	 * @param {FileTreeMetadata} fileMetadata - file metadata
	 * @returns {Promise<string | undefined>} file content, undefined on error or for directories
	 * @public
	 */

	public readFile = async (fileMetadata: FileTreeMetadata): Promise<string | undefined> => {
		if (fileMetadata.isDirectory) return undefined

		try {
			return await readTextFile(fileMetadata.path)
		} catch (error) {
			console.error("File read error", fileMetadata.path, error)
			return undefined
		}
	}

	/**
	 * Function for writing file
	 * @param {string} filePath - path to file
	 * @param {string} content - file content
	 * @public
	 */

	public writeFile = async (filePath: string, content: string) => {
		console.log(filePath, "saving file")
		await writeTextFile(filePath, content)
	}
}
