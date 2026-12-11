# FileSearch — поиск по файлам (заглушка)

**Файлы:** `src/features/FileSearch/index.tsx`

## Текущее состояние

Каркас без логики: контейнер с заголовком `fileSearch`, контент пустой. Показывается в левой панели
`MainPage`, когда `CommonComponentStore.controlPanelActiveEl === "fileSearch"`.

Стили переиспользуют `explorerRecipe`/`explorerHeaderRecipe` из `@/features/Explorer/style`. ⚠️
Связность через импорт чужих стилей — при редизайне Explorer поменяется и заглушка.

## Планируемое поведение

Поиск по файлам воркспейса (см. «Текущий статус» в корневом `README.md` и секции заглушек в
`docs/`).
