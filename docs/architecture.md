# Архитектура

## Слои

```
┌──────────────────────────────────────────────────────┐
│ Tauri 2 (Rust): окно, плагины dialog/fs/opener,       │
│ mcp-bridge (только debug)        → backend/tauri.md   │
├──────────────────────────────────────────────────────┤
│ WebView: React 19 SPA                                 │
│   страницы/фичи/компоненты  ← observе → MobX-сторы    │
│   сторы ходят в ФС напрямую через                     │
│   @tauri-apps/plugin-fs и plugin-dialog               │
└──────────────────────────────────────────────────────┘
```

Кастомных Rust-команд нет (в бэкенде зарегистрирована только шаблонная `greet`, фронтенд её не вызывает).
Вся работа с файлами идёт из фронтенда через JS API плагинов Tauri.

## Поток рендера

```
main.tsx (StrictMode)
└── router.tsx: HashRouter + Chakra Provider (ui-chakra)
    └── MainPage                        src/pages/MainPage
        └── MainLayout (рамка окна)     src/layouts/MainLayout
            ├── ControlPanel            иконки: explorer, fileSearch (+ Settings-заглушка)
            └── Splitter 30/70          только когда controlPanelActiveEl ≠ null
                ├── левая панель:  Explorer | FileSearch  (по controlPanelActiveEl)
                └── правая панель: WorkSpace
                    └── N воркспейсов (горизонтальный Splitter, панели = id воркспейсов)
                        └── WorkspaceContent (по workspaceId)
                            ├── WorkspaceTabs     полоса вкладок
                            ├── WorkspaceAdditions (только у активного воркспейса)
                            └── MonacoEditor      (по workspaceId)
```

Единственный маршрут — `/` (`src/router.tsx`). Роутер нужен как каркас под будущие страницы.

## Поток данных

- **Единственный источник истины** — MobX-сторы. Синглтоны создаются в `src/store/index.ts` и
  раздаются через React-контекст `useStores()`; потребители — компоненты в `observer`.
- Синхронные мутации — прямые вызовы методов сторов; асинхронные (чтение дерева папок) — через
  `runInAction` (`FsStore`).
- UI-события (клики по дереву, вкладкам, сплитам) → методы `WorkspaceStore` /
  `CommonComponentStore` → реактивный перерендер наблюдателей.
- Файловые операции: `WorkspaceTreeView` → `FsStore.readFile` / `WorkspaceStore.saveFileTab` →
  `FsStore.writeFile` → плагин `fs` → ОС.

## Модель воркспейсов и файлов

- `WorkspaceDataType` — панель сплита: свой набор табов, активный таб, история активности табов
  (`tabHistory`), поле `previousActiveTabId`.
- Один и тот же файл может быть открыт в нескольких табах в разных воркспейсах. Контент и флаг
  `changed` синхронизируются **по `filePath`** между всеми табами (`WorkspaceStore.
updateTabsStatusAcrossWorkspaces`, приватный).
- `id` таба уникален даже для одного файла — поэтому «split» создаёт независимую вкладку с тем же
  файлом.
- Удаление воркспейса происходит неявно: воркспейс исчезает, когда в нём не остаётся табов
  (`deleteEmptyWorkspace`), а `lastDeletedWsId` сообщает фиче `WorkSpace`, какую панель сплита
  убрать.

## Цветовые режимы (две независимые системы)

1. **Panda CSS** — условие `dark` в `panda.config.ts` это `@media (prefers-color-scheme: dark)`.
   Вся UI-палитра (semantic-токены `bg.*`, `text.*`, `border.*`) переключается по настройке ОС.
2. **next-themes** (`ColorModeProvider`, класс на `<html>`) — источник `colorMode` для выбора темы
   Monaco (`githubDark` / `githubLight`) в `MonacoEditor`.

Пока обе системы следуют системе ОС и согласованы; отдельного переключателя в UI нет — сниппет
`ColorModeButton` определён (`src/components/ui-chakra/color-mode.tsx`), но нигде не подключён. ⚠️
Если в будущем добавить ручное переключение через next-themes, Panda продолжит следовать ОС —
потребуется синхронизация.

## Проверка работоспособности

Unit-тестового фреймворка нет. Приложение проверяется вживую через Tauri MCP (плагин
`tauri-plugin-mcp-bridge`, активен только в debug-сборке) — сценарии в `AGENTS.md`, детали в
[backend/tauri.md](./backend/tauri.md).
