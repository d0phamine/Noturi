# Обёртки `components/ui-chakra` — Chakra UI

**Каталог:** `src/components/ui-chakra/`. Официальные сниппеты Chakra UI v3, адаптированные под
проект. Реэкспорт — `src/components/ui-chakra/index.ts`.

## provider.tsx — корневой провайдер

`Provider` = `ChakraProvider value={system}` + `ColorModeProvider`. Подключается в `router.tsx`
вокруг всего дерева. `system` — Chakra-система с токенами проекта (`src/styles/system.ts`,
подробнее в [styling.md](../styling.md)).

## color-mode.tsx + use-color-mode.ts — цветовые режимы

- `ColorModeProvider` — обёртка над `ThemeProvider` из **next-themes** (`attribute="class"`).
- `useColorMode()` — мостик над `useTheme()`: возвращает `colorMode`, `setColorMode`, `toggleColorMode`.
  Используется `MonacoEditor` для выбора темы редактора.
- `useColorModeValue(light, dark)` — выбор значения по режиму.
- `ColorModeButton`, `ColorModeIcon`, `LightMode`, `DarkMode` — определены, **но в UI не
  подключены** ⚠️: отдельного переключателя темы в приложении сейчас нет, обе цветовые системы
  следуют настройке ОС (см. [architecture.md](../architecture.md)).

## toaster.tsx + create-toaster.ts — тосты

`createToaster({ placement: "bottom-end", pauseOnPageIdle: true })` + компонент `Toaster`
(портал, рендер по тосту: спиннер для `loading`, индикатор, title/description, action, close).

⚠️ `<Toaster />` **не смонтирован** ни в `router.tsx`, ни где-либо ещё — вызовы `toaster.create(...)`
сейчас не покажут уведомление, пока компонент не добавят в дерево.

## tooltip.tsx — тултип

`Tooltip` (forwardRef): props `content`, `showArrow`, `portalled`, `portalRef`, `contentProps`,
`disabled`. Не используется в приложении — сниппет на будущее.

## Итог по использованию

| Экспорт                 | Используется         |
| ----------------------- | -------------------- |
| `Provider`              | да (`router.tsx`)    |
| `useColorMode`          | да (`MonacoEditor`)  |
| `ColorModeButton` и пр. | нет ⚠️               |
| `Toaster` / `toaster`   | нет (не смонтирован) |
| `Tooltip`               | нет                  |
