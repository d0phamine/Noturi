# Тулинг и конфигурация

## npm-скрипты (`package.json`)

| Скрипт       | Что делает                                                              |
| ------------ | ----------------------------------------------------------------------- |
| `prepare`    | `panda codegen` — генерация стилей при `npm install`                    |
| `dev`        | `concurrently "panda codegen --watch" "vite"` — фронтенд без окна Tauri |
| `build`      | `panda codegen && tsc && vite build`                                    |
| `preview`    | Предпросмотр собранного фронтенда                                       |
| `tauri`      | Обёртка `@tauri-apps/cli` (`npm run tauri dev` / `tauri build`)         |
| `test`       | `vitest run` — юнит-тесты (`tests/unit/`)                               |
| `test:watch` | Vitest в watch-режиме                                                   |
| `test:e2e`   | `playwright test` — E2E на живом приложении (`tests/e2e/`)              |
| `format`     | `prettier --write .`                                                    |

## Тесты

- **Юнит (Vitest)**: `tests/unit/`, конфиг `vitest.config.ts` (алиасы заданы явно — тесты лежат
  вне `include` tsconfig). Плагины `@tauri-apps/plugin-fs`/`plugin-dialog` мокаются через
  `vi.mock`, сторы тестируются без живого приложения.
- **E2E (Playwright поверх CDP)**: `tests/e2e/`, конфиг `playwright.config.ts`. `globalSetup`
  поднимает vite с `vite.e2e.config.ts` и `cargo run` с
  `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9222`; подключается через
  `chromium.connectOverCDP`. `vite.e2e.config.ts` добавляет плагин, который в dev-зависимости
  `@tauri-apps/plugin-dialog` подменяет нативный диалог на `window.__E2E_DIALOG_PATH` — иначе
  перехват невозможен (`invoke` в `__TAURI_INTERNALS__` non-writable/non-configurable). Служебный
  файл `tests/e2e/.e2e-state.json` и логи процессов пишутся в игнорируемые пути.
- Правила и чек-лист — в `AGENTS.md` (разделы 2–3).

## Vite (`vite.config.ts`)

- Плагины: `@vitejs/plugin-react`, `vite-tsconfig-paths` (плюс явная карта `resolve.alias`).
- `server.port: 1420`, `strictPort: true` — требование Tauri; `TAURI_DEV_HOST` включает HMR по ws
  на порту 1421.
- `clearScreen: false` — не затирать вывод Rust-ошибок.
- `watch.ignored: ["**/src-tauri/**"]`.

### Алиасы путей

Заданы синхронно в `vite.config.ts` и `tsconfig.json` (`compilerOptions.paths`, без `baseUrl`):

`@/*`, `@assets`, `@components`, `@features`, `@layouts`, `@pages`, `@store`, `@themes`, `@styles`,
`@utils` — рабочие; `@api`, `@hooks`, `@services`, `@types` — **зарезервированы**, каталогов пока
нет.

## TypeScript (`tsconfig.json`)

`target/module: ESNext`, `moduleResolution: bundler`, `jsx: react-jsx`, `resolveJsonModule`
(нужен для импорта JSON-тем), `strict`, `noUnusedLocals`, `noUnusedParameters`,
`noFallthroughCasesInSwitch`, `noEmit` (типы проверяет `tsc`, сборит Vite).

## ESLint (`eslint.config.js`, flat config)

- `typescript-eslint` recommended; `eslint-plugin-react-hooks` (recommended-latest);
  `eslint-plugin-react-refresh` (vite).
- Игнорируются `dist` и генерируемая `src/styles/panda`.

## Prettier (`.prettierrc`)

Табы (ширина 4), CRLF, без точек с запятой, двойные кавычки, `printWidth: 100`, без висячих
запятых. Порядок импортов сортирует `@trivago/prettier-plugin-sort-imports`
(`importOrder`: react → внешние → алиасы `@/…` по слоям → относительные → css;
`importOrderSeparation`, `importOrderSortSpecifiers`).

⚠️ В `importOrder` осталась группа `^@gravity-ui/(.*)$` — наследие другого проекта, безвредна.

## Прочее

- `postcss.config.cjs` — плагин `@pandacss/dev/postcss`.
- `index.html` — заголовок `Tauri + React + Typescript` и favicon `/vite.svg` остались шаблонными. ⚠️
- `src/assets/react.svg` — неиспользуемый остаток шаблона Vite.
- Заявленные в `package.json` зависимости, которые код не использует: `react-hotkeys-hook`,
  `@uidotdev/usehooks` ⚠️ (кандидаты на удаление или на будущие фичи).
- `.gitignore`: `dist`, `src/styles/panda`, `src-tauri/gen`, `src-tauri/target`, `node_modules`,
  `opencode.json` (локальный конфиг OpenCode с MCP-сервером).
