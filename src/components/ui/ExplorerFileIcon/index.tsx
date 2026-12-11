import { Document } from "@react-symbols/icons"

import React, { FC } from "react"

import { ChevronDown, ChevronRight, Folder, FolderOpen } from "lucide-react"

import { type IconComponent, fileIconMapping } from "./mapping"

interface FileIconProps {
	fileName: string
	size?: number
	className?: string
}

export const ExplorerFileIcon: React.FC<FileIconProps> = ({ fileName, className }) => {
	const getIcon = (): IconComponent => {
		// 1. Проверяем точное совпадение имени файла
		if (fileIconMapping.fileName?.[fileName]) {
			return fileIconMapping.fileName[fileName]
		}

		// 2. Проверяем паттерны
		if (fileIconMapping.filePattern) {
			for (const { pattern, icon } of fileIconMapping.filePattern) {
				if (pattern.test(fileName)) {
					return icon
				}
			}
		}

		// 3. Проверяем расширение
		const ext = "." + fileName.split(".").pop()
		if (fileIconMapping.extension?.[ext]) {
			return fileIconMapping.extension[ext]
		}

		// 4. Проверяем составные расширения (.test.ts, .d.ts и т.д.)
		const parts = fileName.split(".")
		if (parts.length > 2) {
			const compoundExt = "." + parts.slice(-2).join(".")
			if (fileIconMapping.extension?.[compoundExt]) {
				return fileIconMapping.extension[compoundExt]
			}
		}

		// Default fallback
		return Document
	}

	const IconComponent = getIcon()

	return <IconComponent className={className} />
}

export const FolderExplorerIcon: FC<{ isOpen: boolean }> = ({ isOpen }) =>
	isOpen ? <FolderOpen /> : <Folder />

export const ChevronExplorerIcon: FC<{ isOpen: boolean }> = ({ isOpen }) =>
	isOpen ? <ChevronDown /> : <ChevronRight />
