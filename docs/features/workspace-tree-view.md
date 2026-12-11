# WorkspaceTreeView — дерево файлов

**Файлы:** `src/features/WorkspaceTreeView/index.tsx`, `style.ts`
**Использует:** `FsStore`, `WorkspaceStore`, `react-accessible-treeview`, иконки из `@/components`
(`ChevronExplorerIcon`, `ExplorerFileIcon`, `ExplorerFolderIcon`), `isFileTreeMetadata` из `@/utils`.

## Назначение

Рендерит дерево выбранной папки и открывает файлы во вкладках при клике.

## Конвейер данных

```
FsStore.selectedFileTree (FileTree[])
  → convertToTreeWithMetadata()   метаданные {path, isDirectory} прячутся в metadata узла
  → искусственный корень {id: "root", name: "Root"}
  → flattenTree()                 плоский список для react-accessible-treeview
```

## Поведение

- **Клик по файлу** (`onNodeSelect` → `selectHandler`):
    1. `FsStore.readFile(metadata)` читает содержимое; при ошибке чтения (`undefined`) открытие
       прерывается — таб не создаётся;
    2. если воркспейсов нет — `createWorkspace()` + добавление таба;
    3. если активный воркспейс уже содержит таб с этим `filePath` — просто активируется существующий
       таб (дедупликация в рамках воркспейса);
    4. иначе создаётся новый `FileTabDataType` (uuid, `content = originalContent`, `changed: false`) и
       добавляется в активный воркспейс.
- **Клик по папке** — раскрывает/сворачивает; состояние раскрытия живёт в
  `WorkspaceStore.expandedTreeIds` (`onExpand` → `setExpandedTreeIds`). Выделение папки при этом
  тоже срабатывает, но таб для папки не создаётся (guard `!metadata.isDirectory` + typeguard
  `isFileTreeMetadata`).
- **Выделение следует за активным табом**: `selectedIds` вычисляется из `filePath` активного таба
  активного воркспейса — открытый в редакторе файл подсвечен в дереве.

## Рендер узла (`nodeRenderer`)

- Папка: шеврон (`ChevronExplorerIcon`) + `ExplorerFolderIcon`; файл: спейсер-заглушка вместо
  шеврона + `ExplorerFileIcon`.
- Отступ по уровню вложенности: вариант `level` рецепта `workspaceTreeViewElemRecipe`, уровень
  ограничен 0…10 через `getLimitedLevel` (глубже — отступ не растёт). ⚠️ Ширина отступов растёт
  неравномерно (6px за уровень до 4-го, потом 2px).
- Имя файла обрезается без переноса (`textOverflow: clip`).

## Стили

- `workspaceTreeViewRecipe` — контейнер на всю ширину.
- `workspaceTreeViewElemRecipe` — строка узла: hover/selected фон через semantic-токены
  (`bg.secondary`), выделение — инсет-обводка `colors.primary.400`.
- `workspaceTreeViewSpacerRecipe` — квадратик-заглушка под шеврон у файлов.

## Нюансы ⚠️

- `selectedIds` вычисляется на каждый рендер (не хранится) — на больших деревьях это линейный поиск.
- Дерево не обновляется при изменениях на диске (watch из capabilities не используется).
- `catchSelectedId()` и `selectHandler` — camelCase-функции внутри компонента; конвертер дерева —
  на верхнем уровне модуля.
