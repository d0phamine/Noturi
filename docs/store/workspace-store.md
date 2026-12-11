# WorkspaceStore — воркспейсы и вкладки

**Файлы:** `src/store/WorkspaceStore.ts`
**Зависимости:** `mobx`, `uuid`, `FsStore` (внедряется через конструктор — см. `src/store/index.ts`).

## Назначение

Центральный стор: управляет воркспейсами (панелями сплита), вкладками файлов, историей активности
табов, флагом «изменён» и раскрытыми узлами дерева. Вся логика вкладок/сплитов/сохранения — здесь.

## Типы

```ts
type FileTabDataType = {
	id: string // уникальный ID вкладки (независимо от файла)
	filePath: string // путь к файлу (общий для копий таба в разных воркспейсах)
	fileName: string
	content: string // текущее содержимое
	originalContent: string // содержимое на момент открытия
	changed: boolean // есть несохранённые правки
}

type WorkspaceDataType = {
	id: string
	tabs: FileTabDataType[]
	activeWsTabId: string
	previousActiveTabId: string // предыдущий активный таб
	tabHistory: string[] // история активных табов [oldest ... newest]
}
```

## Состояние (`WorkspaceStoreData: IWorkspaceStore`)

| Поле                | Тип                   | Описание                                                                  |
| ------------------- | --------------------- | ------------------------------------------------------------------------- |
| `workspaces`        | `WorkspaceDataType[]` | Список воркспейсов (панелей сплита)                                       |
| `activeWorkspaceId` | `string`              | Активный воркспейс (куда открываются новые файлы); `""` если пусто        |
| `lastDeletedWsId`   | `string`              | ID последнего удалённого воркспейса — сигнал фиче `WorkSpace` сжать сплит |
| `expandedTreeIds`   | `string[]`            | Раскрытые узлы дерева проводника                                          |

Вычисляемое: `activeWorkspace` — воркспейс по `activeWorkspaceId`.

## Публичный API

| Метод                                        | Поведение                                                                                                                                                                                                                                                                   |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createWorkspace()`                          | Создаёт пустой воркспейс, делает его активным, возвращает id                                                                                                                                                                                                                |
| `deleteEmptyWorkspace()`                     | Удаляет **все** воркспейсы без табов; если активный был пуст — активным становится первый оставшийся. Пишет `lastDeletedWsId`                                                                                                                                               |
| `setActiveFileTabIdInWorkspace(wsId, tabId)` | Меняет активный таб конкретного воркспейса: пишет `previousActiveTabId`, двигает `tabHistory` (свежий таб — в конец; ⚠️ ограничение истории — 10, комментарий в коде говорит «50»)                                                                                          |
| `setActiveWorkspace(wsId)`                   | Меняет активный воркспейс (клик по панели/вкладке/пустому полю редактора)                                                                                                                                                                                                   |
| `addTabToWorkspace(tab, wsId)`               | Добавляет таб; если воркспейс был пуст — таб сразу активный                                                                                                                                                                                                                 |
| `deleteFileTab(tabId, wsId?)`                | Закрытие таба с умным выбором нового активного: сначала свежий таб из истории, затем первый оставшийся. Пишет `lastDeletedWsId`, если закрылся последний таб воркспейса. В конце каскадно вызывает `deleteEmptyWorkspace` и, если нужно, переносит фокус в другой воркспейс |
| `splitWorkspace(tab)`                        | Создаёт новый воркспейс и кладёт в него копию таба (split вправо)                                                                                                                                                                                                           |
| `saveFileTab(tab?)`                          | `FsStore.writeFile(tab.filePath, tab.content)`; при успехе снимает `changed` у **всех табов сохранённого файла** (через `updateTabsStatusAcrossWorkspaces` по `filePath`)                                                                                                   |
| `setFileChanged(content, wsId)`              | Вызывается из `MonacoEditor.onChange`: мутирует `content` активного таба и синхронизирует **все** табы этого `filePath` (content + `changed: true`)                                                                                                                         |
| `setExpandedTreeIds(id, isExpanded)`         | Добавляет/убирает id раскрытого узла дерева                                                                                                                                                                                                                                 |
| `expandTreeAncestors(ids[])`                 | Добавляет набор предков (сейчас не вызывается из UI — задел)                                                                                                                                                                                                                |

Приватный: `updateTabsStatusAcrossWorkspaces(filePath, content, changed)` — синхронизация всех табов
одного файла по всем воркспейсам. Табы заменяются новыми объектами (иммутабельное обновление).

## Взаимодействия

- `WorkspaceTreeView` — создаёт воркспейсы/табы при открытии файлов, читает/пишет `expandedTreeIds`,
  дедуплицирует открытие по `filePath` внутри активного воркспейса.
- `WorkspaceTabs` — активация/закрытие табов, диалог сохранения при закрытии изменённого.
- `WorkspaceAdditions` — кнопка split → `splitWorkspace`.
- `MonacoEditor` — `setFileChanged`, `saveFileTab`, `setActiveWorkspace`.
- `WorkSpace` (фича) — читает `workspaces`; панели сплита сверяются с воркспейсами по id.

## Нюансы ⚠️

- **Закрытие изменённого таба**: решение «сохранить/не сохранить» принимает `SimpleDialog` в
  `WorkspaceTabs`; стор сам файл не проверяет.
- История табов ограничена 10 элементами, хотя комментарий в коде обещает 50.
- `deleteFileTab` всегда сбрасывает `previousActiveTabId` в `""` у затронутого воркспейса.
- Ошибка записи при `saveFileTab` уходит в `console.error` — пользовательского уведомления нет
  (см. R-13 в `review.md`).
