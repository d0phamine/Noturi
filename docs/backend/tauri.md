# Бэкенд: Tauri (src-tauri)

**Файлы:** `src-tauri/src/main.rs`, `src-tauri/src/lib.rs`, `src-tauri/tauri.conf.json`,
`src-tauri/Cargo.toml`, `src-tauri/capabilities/default.json`

## main.rs

Точка входа: атрибут `windows_subsystem = "windows"` для релиза (без консольного окна на Windows) и
вызов `noturi_lib::run()`.

## lib.rs — конфигурация приложения

- **Плагины**: `dialog`, `fs`, `opener`.
- **`invoke_handler`**: только шаблонная команда `greet` из стартового шаблона Tauri. ⚠️ Фронтенд её
  не вызывает; других кастомных команд нет.
- **MCP-bridge** (`tauri-plugin-mcp-bridge` 0.13): подключается только внутри `#[cfg(debug_assertions)]`
  — в релиз не попадает. Через него ИИ-инструменты (Tauri MCP-сервер из `opencode.json`, который не
  коммитится) подключаются к живому приложению для виртуального тестирования — сценарии в `AGENTS.md`.
- **`setup`**: окно создаётся программно (`WebviewWindowBuilder`, id `"main"`), потому что в
  `tauri.conf.json` `app.windows: []`. Размер 1200×800, заголовок пустой.
- **macOS-ветка**: прозрачный титлбар (`TitleBarStyle::Transparent`), фон окна подстраивается под
  системную тему (`ThemeChanged` → `set_background_color`).

### ⚠️ Известная проблема macOS-ветки

Внутри macOS-блоков используется переменная `window`, которая нигде не определена — окно
сохраняется в `_window`. На Windows код вырезается условной компиляцией, поэтому сборка проходит;
**на macOS текущий `lib.rs` не соберётся** до исправления (например, `let window = win_builder.build()?;`).

## capabilities/default.json — права окна `main`

- `core:default`, `opener:default`, `dialog:allow-open` (только открытие диалога).
- `fs:default` + широкий набор: `read-all`, `write-all`, `read-dir`, `exists`, `mkdir`, `remove`,
  `rename`, `copy-file`, `stat`, `lstat`, `watch`; явные скоупы `fs:allow-read-dir`,
  `fs:allow-read-text-file`, `fs:allow-write-text-file` и `fs:allow-open` с путём `**/*`.
  Явные скоупы обязательны: `read-all`/`write-all` включают команды, но без скоупа пути команды
  всё равно получают `forbidden path` (на этом месте E2E-тесты поймали отказ чтения/записи после
  перехода `readFile` на `readTextFile` — см. R-2 в `review.md`).
- `mcp-bridge:default` — право прописано всегда, но реально работает только в debug (плагин в
  релизе не зарегистрирован).

⚠️ Скоуп `**/*` означает: webview может читать/писать любой файл на диске в пределах выданных
разрешений. Для заметочника на текущем этапе это осознанный размах, но сужать стоит по мере
развития.

## tauri.conf.json

| Поле                     | Значение                                               |
| ------------------------ | ------------------------------------------------------ |
| `productName` / версия   | `noturi`, `0.1.0`, identifier `com.gasizov.noturi`     |
| `build.devUrl`           | `http://localhost:1420` (порт строгий, см. tooling.md) |
| `build.beforeDevCommand` | `npm run dev` (panda codegen --watch + vite)           |
| `frontendDist`           | `../dist`                                              |
| `app.windows`            | `[]` — окно создаётся в `setup`                        |
| `app.security.csp`       | `null` ⚠️                                              |
| `bundle`                 | `targets: "all"`, иконки из `icons/`                   |
| `plugins.fs`             | `requireLiteralLeadingDot: false`                      |

## Cargo.toml

- Пакет `noturi`, библиотека `noturi_lib` (`staticlib`/`cdylib`/`rlib`).
- Зависимости: `tauri 2`, `serde`, `serde_json`, `tauri-plugin-fs`, `tauri-plugin-dialog`,
  `tauri-plugin-opener`, `tauri-plugin-mcp-bridge 0.13`.
- macOS-only: `cocoa 0.26`.

## Сгенерированное

`src-tauri/gen/` и `src-tauri/target/` — артефакты, в git не попадают, руками не правятся.
