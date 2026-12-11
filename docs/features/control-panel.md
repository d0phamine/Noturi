# ControlPanel — левая вертикальная панель

**Файлы:** `src/features/ControlPanel/index.tsx`, `style.ts`
**Использует:** `CommonComponentStore`, Chakra `Tabs` (vertical), иконки `lucide-react`.

## Назначение

Узкая вертикальная полоса слева, переключающая секции боковой панели: проводник и поиск.

## Поведение

- Реализована как вертикальные `Tabs.Root` (Chakra) с `deselectable: true`: повторный клик по
  активной иконке снимает выбор → `CommonComponentStore.setControlPanelActiveEl(null)` → боковая
  панель в `MainPage` скрывается.
- Значения табов: `"explorer"` (иконка `Files`) и `"fileSearch"` (иконка `Search`). Именно эти
  строки — значения `ControlPanelActiveElType` в сторе.
- Индикатор активного таба — тонкая синяя полоска слева (см. `controlPanelTabsRecipe`).
- Кнопка `Settings` (`controlPanelSettingsRecipe`, прибита к низу через `mt: "auto"`) — **заглушка**:
  обработчика нет. ⚠️

## Стили

`controlPanelRecipe` — колонка во всю высоту с правой границей; `controlPanelFooter` определён, но
не используется (задел; фактический футер рисует `MainPage`).
