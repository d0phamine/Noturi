import { describe, expect, it } from "vitest"

import { computeSplitterLayout } from "@/features/Workspace/splitterSizes"

const sum = (sizes: number[]): number => sizes.reduce((acc, s) => acc + s, 0)
const closeTo = (actual: number[], expected: number): boolean =>
	actual.every((s) => Math.abs(s - expected) < 1e-6)

describe("computeSplitterLayout — R-3", () => {
	it("первый воркспейс занимает всю ширину, без NaN и нулей", () => {
		const layout = computeSplitterLayout([], [], ["a"])
		expect(layout.ids).toEqual(["a"])
		expect(layout.sizes).toEqual([100])
		expect(sum(layout.sizes)).toBeCloseTo(100, 6)
	})

	it("несколько новых воркспейсов делят пространство поровну", () => {
		const layout = computeSplitterLayout([], [], ["a", "b", "c"])
		expect(layout.sizes).toEqual([100 / 3, 100 / 3, 100 / 3])
	})

	it("сплит: существующие панели сжимаются пропорционально своей доле", () => {
		const layout = computeSplitterLayout(["a", "b"], [30, 70], ["a", "b", "c"])
		expect(layout.ids).toEqual(["a", "b", "c"])
		// a отдал 30% своей доли, b — 70% своей; сумма сохраняется
		expect(layout.sizes[0]).toBeCloseTo(20, 6)
		expect(layout.sizes[1]).toBeCloseTo(46.666666, 4)
		expect(layout.sizes[2]).toBeCloseTo(100 / 3, 6)
		expect(sum(layout.sizes)).toBeCloseTo(100, 6)
	})

	it("закрытие воркспейса отдаёт его размер оставшимся пропорционально", () => {
		const layout = computeSplitterLayout(["a", "b"], [50, 50], ["a"])
		expect(layout.ids).toEqual(["a"])
		expect(layout.sizes).toEqual([100])
	})

	it("закрытие нескольких воркспейсов сразу не рассинхронизирует расклад", () => {
		const layout = computeSplitterLayout(["a", "b", "c"], [40, 30, 30], ["a"])
		expect(layout.ids).toEqual(["a"])
		expect(layout.sizes).toEqual([100])
	})

	it("удаление одной из панелей сохраняет пропорции оставшихся", () => {
		const layout = computeSplitterLayout(["a", "b", "c"], [50, 20, 30], ["a", "b"])
		expect(layout.ids).toEqual(["a", "b"])
		// Освободившиеся 30 делятся пропорционально; сумма остаётся 100
		expect(sum(layout.sizes)).toBeCloseTo(100, 6)
		expect(layout.sizes[0]).toBeGreaterThan(50)
		expect(layout.sizes[1]).toBeGreaterThan(20)
	})

	it("без изменений возвращает те же массивы (идентичность ссылок)", () => {
		const ids = ["a", "b"]
		const sizes = [40, 60]
		const layout = computeSplitterLayout(ids, sizes, ["a", "b"])
		expect(layout.ids).toBe(ids)
		expect(layout.sizes).toBe(sizes)
	})

	it("рассинхрон размеров (длина не совпадает) откатывается к равным долям", () => {
		// Защита от битого стейта: prevSizes.len !== prevIds.len
		const layout = computeSplitterLayout(["a", "b"], [100], ["a", "b", "c"])
		expect(layout.ids).toEqual(["a", "b", "c"])
		expect(closeTo(layout.sizes, 100 / 3)).toBe(true)
	})
})
