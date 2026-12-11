export interface SplitterLayout {
	ids: string[]
	sizes: number[]
}

/**
 * Сверяет панели сплита с актуальным списком воркспейсов и пересчитывает размеры.
 *
 * - добавленные панели получают `total / count`, существующие сжимаются пропорционально своей доле;
 * - освобождённый размер удалённых панелей делится между оставшимися пропорционально их размерам;
 * - если изменений нет, возвращаются исходные массивы (по идентичности ссылок вызывающий
 *   код понимает, что пересчёт не нужен).
 */
export const computeSplitterLayout = (
	prevIds: string[],
	prevSizes: number[],
	targetIds: string[],
	initialSize = 100
): SplitterLayout => {
	const added = targetIds.filter((id) => !prevIds.includes(id))
	const removed = prevIds.filter((id) => !targetIds.includes(id))

	if (added.length === 0 && removed.length === 0) {
		return { ids: prevIds, sizes: prevSizes }
	}

	// Размер панели из прошлого расклада; если он недоступен — равная доля
	const sizeOf = (id: string): number => {
		const index = prevIds.indexOf(id)
		if (index >= 0 && prevSizes.length === prevIds.length) {
			return prevSizes[index]
		}
		return initialSize / Math.max(prevIds.length, 1)
	}

	if (added.length > 0) {
		const currentSizes = prevIds.map(sizeOf)
		const total = currentSizes.reduce((sum, size) => sum + size, 0) || initialSize
		const panelCount = prevIds.length + added.length
		const newPanelSize = total / panelCount
		const adjusted = currentSizes.map((size) => size - newPanelSize * (size / total))
		return {
			ids: [...prevIds, ...added],
			sizes: [...adjusted, ...added.map(() => newPanelSize)]
		}
	}

	const removedSize = removed.reduce((sum, id) => sum + sizeOf(id), 0)
	const remainingIds = prevIds.filter((id) => !removed.includes(id))
	const remainingSizes = remainingIds.map(sizeOf)
	const totalRemaining = remainingSizes.reduce((sum, size) => sum + size, 0) || 1
	return {
		ids: remainingIds,
		sizes: remainingSizes.map((size) => size + (removedSize * size) / totalRemaining)
	}
}
