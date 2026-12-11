# Компоненты `components/logic` — составные блоки

**Каталог:** `src/components/logic/`
Промежуточный слой между фичами и простыми UI-компонентами: каждый блок знает про сторы.

## WorkspaceContent — содержимое одного воркспейса

**Файлы:** `src/components/logic/WorkspaceContent/`
Prop: `workspaceId`. Компоновка воркспейса:

```
┌ data-component="workspace" ──────────────┐
│ header: WorkspaceTabs [WorkspaceAdditions]│
│ content: MonacoEditor                     │
└──────────────────────────────────────────┘
```

- `WorkspaceAdditions` рендерится **только у активного воркспейса**.
- Если воркспейса с таким id больше нет в сторе — рендерит `null`.
- `contentRef` заведён, но нигде не используется ⚠️ (задел под что-то — возможно, drag&drop табов).

## WorkspaceTabs — полоса вкладок

**Файлы:** `src/components/logic/WorkspaceTabs/`
Prop: `workspaceId`. Контролируемые Chakra `Tabs`: `value = activeWsTabId`, смена →
`setActiveWorkspace` + `setActiveFileTabIdInWorkspace`.

- Активный таб автоскроллится в поле зрения (`scrollIntoView` по `activeWsTabId`).
- Ховер по табу показывает кнопку закрытия; иконка закрытия — `TabIcon`
  (`type={tab.changed ? "unsaved" : "close"}`).
- Клик по крестику **неизменённого** таба закрывает его сразу (`tabIconHandler` со
  `stopPropagation`).
- Клик по крестику **изменённого** таба открывает `SimpleDialog` «Do you want to save the changes…»:
    - `save` → `saveFileTab(tab)` + `deleteFileTab`;
    - `no` → `deleteFileTab` без сохранения.
- Правая граница под вкладками (`workspaceTabsListBorder`) получает вариант `bg: "noTabs"`, если
  табов нет.
- Активная тень таба показывается только в активном воркспейсе (`shouldShowActiveShadow`).

## WorkspaceAdditions — доп. кнопки активного воркспейса

**Файлы:** `src/components/logic/WorkspaceAdditions/`

| Кнопка     | Условие                                    | Действие                                   |
| ---------- | ------------------------------------------ | ------------------------------------------ |
| `ScanEye`  | активный таб — Markdown (`isMarkdownFile`) | нет обработчика — заглушка превью ⚠️       |
| `Columns2` | есть активный таб                          | `WorkspaceStore.splitWorkspace(activeTab)` |

Markdown определяется через `isMarkdownFile` из `@/utils/extensions`.

## AccordionExplorerItem — пункт аккордеона проводника

**Файлы:** `src/components/logic/AccordionExplorerItem/`
Обёртка над `Accordion.Item` с едиными рецептами: `{ item: { value, title }, children }`.
Используется секциями `open editors` / `workspace` / `timeline` в `Explorer`.

## Соглашения

- Все блоки — `observer` (кроме `AccordionExplorerItem`, ему стор не нужен).
- Имя data-атрибута совпадает с именем рецепта (`data-component="workspace-tabs-container"` и т.п.).
