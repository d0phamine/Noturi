# Стили: Panda CSS + токены

**Файлы:** `panda.config.ts`, `postcss.config.cjs`, `src/styles/tokens.ts`, `src/styles/system.ts`,
`src/styles/global.css`, сгенерированное `src/styles/panda/` (не редактировать).

## Как устроены стили

- Стили компонентов — **рецепты Panda** в `style.ts` рядом с компонентом:
    - простые рецепты — `cva({ base, variants })` из `@/styles/panda/css`;
    - slot-рецепты для составных Chakra-компонентов — `defineSlotRecipe` (Chakra) + `useSlotRecipe`
      в компоненте, стили слотов раскладываются через `css={tabsStyles.root}` и т.п.
- В JSX используется атрибут `data-component="<имя>"` — устойчивая точка для селекторов и отладки.
- Кодогенерация: `panda codegen` (автоматически в `prepare`/`dev`/`build`), вывод в
  `src/styles/panda`. Папка генерируется — руками не править (см. AGENTS.md).
- PostCSS: плагин `@pandacss/dev/postcss` (`postcss.config.cjs`).

## Конфиг (`panda.config.ts`)

- `preflight: true`, `jsxFramework: "react"`, `include: ./src/**/*.{js,jsx,ts,tsx}`.
- **Условие `dark` = `@media (prefers-color-scheme: dark)`** — тёмная палитра Panda следует
  настройке ОС (не next-themes! см. architecture.md).
- Токены: `themeTokens` + `semanticTokens` из `src/styles/tokens.ts`.

## Токены (`src/styles/tokens.ts`)

### `themeTokens` (базовые)

- Цвета: `primary` (синий 50–900), `gray` (включая нестандартные 750/850/900), `black` (50–950),
  `red`, `green`, `orange`.
- Шрифты: JetBrains Mono Variable везде (`body`, `heading`, `mono`).
- Размеры/веса/межстрочные/трекинг, `radii`, `spacing` (2xs…96), `shadows`, `durations`, `easings`,
  `zIndex` — стандартный набор под Chakra-имена.

### `semanticTokens` (смысловые, пара base/_dark)

- `bg.accent / subAccent / primary / secondary / tertiary`
- `text.primary / secondary / tertiary`
- `border.primary / secondary`
- `success / error / warning / info`
- `buttons.solid / solid_hover / contrast / fg / muted`

Semantic-токены — основной способ задавать цвет в рецептах (`bg: "bg.primary"`, `color:
"text.secondary"`), чтобы светлая/тёмная темы работали сами.

## Chakra-система (`src/styles/system.ts`)

`createSystem(defaultConfig, customConfig)` с теми же токенами — используется `ChakraProvider` в
`router.tsx`. То есть токены проекта доступны и Panda-рецептам, и стандартным компонентам Chakra.

## global.css

- Слои Panda: `@layer reset, base, tokens, recipes, utilities`.
- Шрифт подключается через `@use "@fontsource-variable/jetbrains-mono"` (Sass-синтаксис в `.css`
  файле; sass-пакеты есть в devDependencies).
- `html/body/#root` — 100% высоты, `overflow: hidden`, скроллбары скрыты (`::-webkit-scrollbar`).

## Нюансы ⚠️

- `dark`-условие Panda и `colorMode` next-themes — независимые механизмы; при добавлении ручного
  переключателя темы их нужно синхронизировать.
- В рецептах встречаются локальные варианты вроде `bg: "noTabs"` (`WorkspaceTabs`) — вариант
  рецепт-специфичный, не токен.
