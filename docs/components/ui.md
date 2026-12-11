# Компоненты `components/ui` — простые UI-компоненты

**Каталог:** `src/components/ui/`. Не знают про сторы — только props и рендер.
Реэкспортируются из `src/components/index.ts`.

## ExplorerFileIcon — иконка файла по имени

**Файлы:** `src/components/ui/ExplorerFileIcon/index.tsx`, `mapping.ts`
Основано на иконках `@react-symbols/icons`. Порядок разрешения (`getIcon`):

1. точное имя файла (`fileIconMapping.fileName`: `package.json`, `Cargo.toml`, `tauri.conf.json`, …);
2. regex-паттерны (`filePattern`: тесты `.test.ts`, `.stories.*`, Docker, Angular, Redux, lock-файлы, i18n…);
3. последнее расширение (`.ts`, `.md`, `.rs`, …);
4. составное расширение (`.d.ts`, `.css.ts`) — достигается только если простого нет в карте;
5. fallback — `Document`.

⚠️ Шаг 4 почти недостижим: у `.d.ts` шаг 3 найдёт `.ts`. Составные имена имеют смысл только для
расширений, отсутствующих в карте.

Объём карты: ≈110 точных имён, ≈40 паттернов, ≈180 расширений. Здесь же живут два маленьких
помощника: `FolderExplorerIcon` (Folder/FolderOpen) и `ChevronExplorerIcon` (ChevronDown/Right).

## ExplorerFolderIcon — иконка папки по имени

**Файлы:** `src/components/ui/ExplorerFolderIcon/index.tsx`

- **Открытая папка всегда `FolderOpen`** — специальные иконки (src → `FolderSrc`, components →
  `FolderReact` и т.д.) видны только в закрытом состоянии. ⚠️
- Закрытая: точное имя (регистронезависимо) → regex-паттерн (`__tests__`, `*.config`, скрытые
  `.*`) → fallback `Folder`.

## TabIcon — иконка на вкладке (закрытие)

**Файлы:** `src/components/ui/TabIcon/index.tsx`

| `type`    | Обычное состояние    | На ховер                     |
| --------- | -------------------- | ---------------------------- |
| `close`   | Chakra `CloseButton` | —                            |
| `unsaved` | белый кружок 8×8     | превращается в `CloseButton` |

Клик останавливает всплытие (`stopPropagation`), чтобы не активировать вкладку. ⚠️ Цвет кружка
захардкожен (`background: "white"`) — на светлой теме теряется.

## SimpleDialog — диалог подтверждения

**Файлы:** `src/components/ui/SimpleDialog/index.tsx`

Compound-компонент: `SimpleDialog` + статические `SimpleDialog.Trigger` и `SimpleDialog.Content`
(собирается через `Object.assign`, дети разбираются по `child.type`).

Props: `onApprove`, `onCancel`, `title`, `titleIcon`, `approveText`, `cancelText`, `children`.
Внутри — управляемый Chakra `Dialog.Root` (`lazyMount`, `closeOnEscape`), портал, футер с двумя
кнопками (`cancel` слева, `approve` справа, размер `2xs`).

Единственное использование — диалог сохранения при закрытии изменённой вкладки в `WorkspaceTabs`.
