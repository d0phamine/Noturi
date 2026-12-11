# CommonComponentStore — общий UI-стейт

**Файлы:** `src/store/CommonComponentStore.ts`
**Зависимости:** `mobx`.

## Назначение

Сюда складывается UI-стейт, не относящийся ни к файлам, ни к воркспейсам. Сейчас в нём ровно одна
вещь — активный элемент контроль-панели.

## Типы и состояние

```ts
type ControlPanelActiveElType = "explorer" | "fileSearch" | null

interface ICommonComponentStore {
	controlPanelActiveEl: ControlPanelActiveElType
}
```

Начальное значение — `null`: боковая панель скрыта, видна только `ControlPanel`.

## Методы

- `setControlPanelActiveEl(el)` — записывает значение. Вызывается из `ControlPanel`
  (`onValueChange` вертикальных табов). Табы Chakra `deselectable`, поэтому повторный клик по
  активной иконке записывает `null` и панель скрывается.

## Потребители

- `MainPage` — по значению решает, показывать ли сплит и что в левой панели (`Explorer` или
  `FileSearch`).
- `ControlPanel` — пишет значение.

## Нюансы ⚠️

- Отладочный `console.log` в сеттере.
- Тип — юнион из строк: добавление новой секции панели требует правки и здесь, и в `MainPage`
  (свитч по строкам).
