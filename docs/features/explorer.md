# Explorer — проводник

**Файлы:** `src/features/Explorer/index.tsx`, `style.ts`
**Использует:** `FsStore`, `WorkspaceTreeView`, `AccordionExplorerItem` (`@/components`).

## Назначение

Левая панель проводника в духе VS Code: аккордеон из трёх секций.

## Структура

`Accordion.Root` (`collapsible`, `multiple`, по умолчанию раскрыта `"workspace"`):

| Секция         | Содержимое                                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `open editors` | Пустая заглушка (`AccordionExplorerItem` без children) ⚠️                                                                    |
| `workspace`    | Если `FsStore.selectedFileTree` есть — `<WorkspaceTreeView />`; иначе кнопка **Select folder** (`FsStore.setSelectedFolder`) |
| `timeline`     | Пустая заглушка ⚠️                                                                                                           |

Заголовок панели — строка `explorer` (`explorerHeaderRecipe`).

## Взаимодействия

- `FsStore` — источник дерева и действие «выбрать папку».
- `WorkspaceTreeView` — рендер дерева выбранной папки (см. его страницу).

## Нюансы ⚠️

- Секции «open editors» и «timeline» — каркас без содержимого.
- `FileSearch` переиспользует рецепты `explorerRecipe`/`explorerHeaderRecipe` из этой фичи (импорт из
  `@/features/Explorer/style`) — связность через стили, а не через общий модуль.
