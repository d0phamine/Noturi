import { Splitter, useSlotRecipe, useSplitter } from "@chakra-ui/react"

import { FC, Fragment, useEffect, useRef, useState } from "react"

import { observer } from "mobx-react-lite"

import { useStores } from "@/store"

import { WorkspaceContent } from "@/components"

import { mainPageSplitterRecipe } from "@/pages/MainPage/style"

import { computeSplitterLayout } from "./splitterSizes"
import { workspaceSplitContainerRecipe } from "./style"

const INITIAL_SIZE = 100

export const WorkSpace: FC = observer(() => {
	const { WorkspaceStore } = useStores()
	const { workspaces } = WorkspaceStore.WorkspaceStoreData

	const splitterRecipe = useSlotRecipe({
		recipe: mainPageSplitterRecipe
	})
	const splitterStyle = splitterRecipe()

	const [panelIds, setPanelIds] = useState<string[]>([])
	const [splitterSizes, setSplitterSizes] = useState<number[]>([])

	// Зеркала стейта: эффект должен видеть актуальные значения, а не замыкание
	// на момент прошлого запуска (иначе расчёт размеров идёт по устаревшим данным)
	const panelIdsRef = useRef<string[]>([])
	const splitterSizesRef = useRef<number[]>([])

	const syncSizes = (sizes: number[]) => {
		splitterSizesRef.current = sizes
		setSplitterSizes(sizes)
	}

	// Сверка панелей сплита с воркспейсами по id: ровно одна ветка пересчёта за прогон,
	// конфликтующих setState нет. Логика распределения — в splitterSizes.ts (покрыта юнит-тестами).
	useEffect(() => {
		const layout = computeSplitterLayout(
			panelIdsRef.current,
			splitterSizesRef.current,
			workspaces.map((ws) => ws.id),
			INITIAL_SIZE
		)
		if (layout.ids === panelIdsRef.current) {
			return
		}

		panelIdsRef.current = layout.ids
		setPanelIds(layout.ids)
		syncSizes(layout.sizes)
	}, [workspaces])

	const splitterConfig = useSplitter({
		panels: panelIds.map((id: string) => ({ id, minSize: 15 })),
		size: splitterSizes,
		orientation: "horizontal",
		onResize: (details) => {
			syncSizes(details.size)
		}
	})

	const panels = splitterConfig.getItems()

	return (
		<div data-component="workspace-split-container" className={workspaceSplitContainerRecipe()}>
			<Splitter.RootProvider value={splitterConfig} css={splitterStyle.root}>
				{panels.map((panel) => (
					<Fragment key={panel.id}>
						{panel.type === "panel" && (
							<Splitter.Panel id={panel.id} css={splitterStyle.panel}>
								{workspaces.some((ws) => ws.id === panel.id) && (
									<WorkspaceContent workspaceId={panel.id} />
								)}
							</Splitter.Panel>
						)}
						{panel.type === "handle" && (
							<Splitter.ResizeTrigger id={panel.id} css={splitterStyle.resizeTrigger}>
								<Splitter.ResizeTriggerSeparator
									css={splitterStyle.resizeTriggerSeparator}
								/>
							</Splitter.ResizeTrigger>
						)}
					</Fragment>
				))}
			</Splitter.RootProvider>
		</div>
	)
})
