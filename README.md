# Noturi

Настольное приложение для заметок и работы с текстовыми файлами, построенное на **Tauri 2 + React 19 + TypeScript**. Интерфейс вдохновлён редакторами кода: панель проводника, вкладки файлов, несколько воркспейсов (сплитов) и редактор Monaco.

---

## Содержание

1. [Технологический стек](#технологический-стек)
2. [Структура проекта](#структура-проекта)
3. [Архитектура фронтенда](#архитектура-фронтенда)
4. [Архитектура бэкенда (src-tauri)](#архитектура-бэкенда-src-tauri)
5. [Состояние (MobX-сторы)](#состояние-mobx-сторы)
6. [Тестирование через Tauri MCP](#тестирование-через-tauri-mcp)
7. [Запуск и сборка](#запуск-и-сборка)
8. [Линтинг и форматирование](#линтинг-и-форматирование)
9. [Текущий статус](#текущий-статус)

---

## Технологический стек

| Слой             | Технологии                                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Десктоп-оболочка | Tauri 2 (Rust, edition 2021)                                                                                                                                                  |
| UI               | React 19, Chakra UI 3, Panda CSS (стили-«рецепты» генерируются в `src/styles/panda`)                                                                                          |
| Язык             | TypeScript ~5.8 (strict), Rust 2021                                                                                                                                           |
| Сборка           | Vite 7, `@tauri-apps/cli`                                                                                                                                                     |
| Состояние        | MobX 6 + `mobx-react-lite`                                                                                                                                                    |
| Редактор         | `@monaco-editor/react` + темы из `src/themes/*.json`                                                                                                                          |
| Прочее           | `react-router-dom` 7 (HashRouter), `react-accessible-treeview` (дерево файлов), `react-hotkeys-hook`, `lucide-react` / `react-icons` (иконки), `next-themes` (цветовая схема) |

Tauri-плагины (Rust-сторона): `dialog`, `fs`, `opener`, `mcp-bridge` (только debug-сборки).

---

## Структура проекта

```
Noturi/
├── src/                        # Фронтенд (React + TypeScript)
│   ├── assets/                 # Статика (svg)
│   ├── components/             # Переиспользуемые компоненты
│   │   ├── logic/              # Составные блоки логики
│   │   │   ├── AccordionExplorerItem/   # Пункт аккордеона в проводнике
│   │   │   ├── WorkspaceAdditions/      # Доп. элементы воркспейса
│   │   │   ├── WorkspaceContent/        # Содержимое воркспейса (табы + редактор)
│   │   │   └── WorkspaceTabs/           # Полоса вкладок
│   │   ├── ui/                 # Простые UI-компоненты
│   │   │   ├── ExplorerFileIcon/        # Иконка файла в дереве
│   │   │   ├── ExplorerFolderIcon/      # Иконка папки в дереве
│   │   │   ├── SimpleDialog/            # Диалог
│   │   │   └── TabIcon/                 # Иконка на вкладке
│   │   ├── ui-chakra/          # Обёртки над Chakra UI
│   │   │   ├── provider.tsx    # ChakraProvider (+ система цветов)
│   │   │   ├── color-mode.tsx  # Переключение светлой/тёмной темы
│   │   │   ├── toaster.tsx     # Тосты
│   │   │   └── tooltip.tsx     # Тултипы
│   │   └── index.ts
│   ├── features/               # Крупные фичи приложения (папка = фича)
│   │   ├── ControlPanel/       # Левая вертикальная панель с иконками
│   │   ├── Explorer/           # Проводник (аккордеон: open editors / workspace / timeline)
│   │   ├── FileSearch/         # Поиск по файлам (заглушка)
│   │   ├── MonacoEditor/       # Редактор Monaco
│   │   ├── Workspace/          # Ряд воркспейсов (горизонтальный сплит)
│   │   ├── WorkspaceTreeView/  # Дерево файлов выбранной папки
│   │   └── index.ts
│   ├── layouts/
│   │   └── MainLayout/         # Общая рамка окна
│   ├── pages/
│   │   └── MainPage/           # Единственная страница: ControlPanel + Splitter
│   ├── store/                  # MobX-сторы (глобальное состояние)
│   ├── styles/                 # global.css, токены Panda CSS
│   │   └── panda/              # Сгенерированный код Panda (не редактировать)
│   ├── themes/                 # ~50 тем Monaco в формате JSON
│   ├── utils/                  # Утилиты (сортировка дерева, typeguards)
│   ├── main.tsx                # Точка входа
│   └── router.tsx              # HashRouter + Chakra Provider, маршрут "/"
├── src-tauri/                  # Бэкенд (Rust)
│   ├── capabilities/           # Права windows (fs, dialog, opener, mcp-bridge)
│   ├── icons/                  # Иконки приложения
│   ├── src/
│   │   ├── lib.rs              # Конфигурация Tauri, плагины, создание окна
│   │   └── main.rs             # Точка входа
│   ├── tauri.conf.json         # Конфиг Tauri (окно, бандл, dev-сервер)
│   └── Cargo.toml
├── opencode.json               # Локальный конфиг OpenCode (MCP-серверы) — в .gitignore
├── panda.config.ts             # Конфиг Panda CSS
├── vite.config.ts              # Конфиг Vite (порт 1420, алиасы)
├── eslint.config.js            # ESLint (flat config)
└── .prettierrc                 # Prettier (табы, CRLF, без «;»)
```

---

## Архитектура фронтенда

### Поток рендера

```
main.tsx → router.tsx → MainPage → MainLayout
                                 ├─ ControlPanel (иконки: explorer, fileSearch)
                                 └─ Splitter (30/70)
                                     ├─ Левая панель: Explorer | FileSearch (по controlPanelActiveEl)
                                     └─ Правая панель: WorkSpace
                                          └─ N воркспейсов (горизонтальный Splitter)
                                               └─ WorkspaceContent (табы + MonacoEditor)
```

- **`MainPage`** — собирает макет: `ControlPanel` слева, дальше `Splitter`; левая панель показывает `Explorer` или `FileSearch` в зависимости от активного элемента контроль-панели. Пока ничего не выбрано — показывается только `ControlPanel`.
- **`WorkSpace`** — держит горизонтальный `Splitter`, каждая панель = отдельный воркспейс со своими вкладками. Размеры панелей перераспределяются при добавлении/удалении воркспейса.
- **`Explorer`** — аккордеон с секциями _open editors / workspace / timeline_; в секции _workspace_ — кнопка «Select folder» либо дерево файлов.
- **`WorkspaceTreeView`** — дерево файлов на `react-accessible-treeview`; иконки из `components/ui`, сортировка — папки перед файлами, по алфавиту.
- **`MonacoEditor`** — оборачивает Monaco; регистрирует темы `githubDark`/`githubLight` (выбор по color mode), вешает хоткей **Ctrl/Cmd+S → сохранение файла**. Содержимое синхронизируется со стором при смене активного файла и при вводе.
- **`FileSearch`** — каркас без логики (планируется поиск по файлам).

### Алиасы путей

Настроены в `vite.config.ts` и `tsconfig.json`: `@/*`, `@components/*`, `@features/*`, `@store/*`, `@pages/*`, `@layouts/*`, `@utils/*`, `@styles/*`, `@themes/*` и др. Часть (`@api`, `@hooks`, `@types`, `@services`) зарезервирована на будущее.

### Стили

Стили пишутся через Panda CSS «рецепты» (`style.ts` рядом с компонентом), кодогенерация — `panda codegen` (идёт автоматически в `npm run dev` / `npm run build`). Токены темы определены в `src/styles/tokens.ts`, условия `dark` — по `prefers-color-scheme`. Папка `src/styles/panda` **генерируется** — руками не править.

---

## Архитектура бэкенда (src-tauri)

- **`lib.rs`**
    - Регистрирует плагины: `dialog`, `fs`, `opener`.
    - **MCP Bridge** (`tauri-plugin-mcp-bridge`) подключается только в debug-сборках (`#[cfg(debug_assertions)]`) — в релиз он не попадает. Используется для подключения ИИ-инструментов к живому приложению (см. [Тестирование](#тестирование-через-tauri-mcp)).
    - В `setup` программно создаёт окно `main` (1200×800, заголовок пустой). На macOS — прозрачный титлбар и фон, подстраивающийся под системную тему (`ThemeChanged`).
    - Команда `greet` — шаблонная, из стартового шаблона Tauri.
- **`capabilities/default.json`** — права окна `main`: `core`, `mcp-bridge:default`, `opener:default`, `dialog:allow-open` и широкий набор `fs:*` (чтение/запись/переименование/удаление/наблюдение, пути `**/*`).
- **`tauri.conf.json`**
    - `identifier`: `com.gasizov.noturi`, версия `0.1.0`.
    - Dev-сервер фронта: `http://localhost:1420` (порт фиксированный, `strictPort`).
    - Прод-сборка: `frontendDist: ../dist`, бандл — все платформы.
- **`Cargo.toml`**: библиотека `noturi_lib` (staticlib/cdylib/rlib), зависимости `tauri`, `serde`, `serde_json`, плагины `fs`, `dialog`, `opener`, `mcp-bridge`; на macOS дополнительно `cocoa`.

Генерируемые пути `src-tauri/gen/` и `src-tauri/target/` игнорируются git'ом.

---

## Состояние (MobX-сторы)

Все сторы создаются в `src/store/index.ts` и доступны через `useStores()` (React-контекст). Компоненты-потребители оборачиваются в `observer`.

| Стор                       | Ответственность                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`FsStore`**              | Работа с файловой системой через `@tauri-apps/plugin-fs` и `plugin-dialog`: выбор корневой папки (нативный диалог), рекурсивное построение дерева `FileTree` (папки → файлы, по алфавиту), чтение файла в текст, запись файла.                                                                                                                                                                                               |
| **`WorkspaceStore`**       | Воркспейсы и вкладки. `WorkspaceDataType` = { id, tabs, activeWsTabId, previousActiveTabId, tabHistory }. Операции: создание/удаление пустых воркспейсов, сплит (`splitWorkspace`), добавление/закрытие таба (с умным выбором нового активного по истории), отметка «изменён» (`changed`) синхронно во всех табах одного файла, сохранение (`saveFileTab` → `FsStore.writeFile`). Раскрытые узлы дерева (`expandedTreeIds`). |
| **`CommonComponentStore`** | Прочий UI-стейт: активный элемент контроль-панели (`explorer` / `fileSearch` / `null`).                                                                                                                                                                                                                                                                                                                                      |

Ключевые типы: `FileTabDataType` — вкладка файла (уникальный `id`, `filePath`, `content`, `originalContent`, флаг `changed`); один файл может быть открыт в нескольких воркспейсах — контент синхронизируется через `updateTabsStatusAcrossWorkspaces`.

---

## Тестирование через Tauri MCP

В проекте нет unit-тестового фреймворка — проверка работоспособности выполняется **виртуально, на живом приложении, через MCP**:

1. **Rust-сторона**: плагин `tauri-plugin-mcp-bridge` включён в `lib.rs` только для debug-сборок, право `mcp-bridge:default` выдано в `capabilities/default.json`.
2. **Сторона агента**: `opencode.json` (не коммитится) регистрирует локальный MCP-сервер `@hypothesi/tauri-mcp-server`.

Сценарий проверки:

```bash
npm run tauri dev   # MCP-bridge активен только в debug-сборке
```

Затем агент подключается к запущенному приложению через Tauri MCP и прогоняет сценарии в живом UI: выбор папки, открытие файла, редактирование, Ctrl+S, работа вкладок и воркспейсов, переключение тем — с проверкой отсутствия ошибок в консоли.

> ⚠️ В production-сборке (`tauri build`) MCP-bridge отсутствует — это защита от доступа ИИ-инструментов к релизному приложению.

---

## Запуск и сборка

Требования: **Node.js ≥ 18 + npm**, **Rust toolchain** (stable), платформенные зависимости Tauri (см. [tauri.app](https://tauri.app/start/prerequisites/)).

```bash
npm install          # установка зависимостей (+ panda codegen через prepare)
npm run tauri dev    # разработка: Vite (1420) + окно Tauri, HMR
npm run dev          # только фронтенд в браузере, без Tauri-обёртки
npm run tauri build  # прод-сборка (дистрибутивы в src-tauri/target/release/bundle)
npm run preview      # предпросмотр собранного фронта
npm run format       # Prettier по всему проекту
```

---

## Линтинг и форматирование

**TypeScript**

```bash
npx tsc --noEmit      # проверка типов (строгий режим, noUnusedLocals/Parameters)
npx eslint src        # ESLint (typescript-eslint, react-hooks, react-refresh)
npx prettier --check .
```

**Rust** (выполнять в `src-tauri/`)

```bash
cargo fmt             # форматирование
cargo clippy --all-targets   # линтер
cargo check           # быстрая проверка компиляции
```

Стиль кода фиксирует `.prettierrc`: табы (ширина 4), CRLF, без точек с запятой, двойные кавычки, `printWidth: 100`, без висячих запятых; порядок импортов сортирует `@trivago/prettier-plugin-sort-imports` (react → внешние → алиасы `@/…` → относительные → css).

---

## Текущий статус

Реализовано: открытие папки и дерево файлов, открытие файлов в табах, несколько воркспейсов (сплиты), редактирование и сохранение (Ctrl+S), светлая/тёмная темы, выбор темы Monaco из `src/themes`.

В разработке / заглушки: поиск по файлам (`FileSearch`), секции _open editors_ и _timeline_ в проводнике, «дополнения» воркспейса.
