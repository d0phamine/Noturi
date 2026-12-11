# Утилиты (src/utils)

**Каталог:** `src/utils/`. Реэкспорт: `utils/index.ts` → `sortFileTreeByAlphabet`;
`utils/typeguards/index.ts` → `isFileTreeMetadata`.

## sortFileTreeByAlphabet

**Файлы:** `src/utils/sortFileTreeByAlphabet.ts`

Компаратор `DirEntry` (тип из `@tauri-apps/plugin-fs`): сравнение `name.toLowerCase()`, папки и
файлы сортируются **раздельно** — разделение на группы делает вызывающий `FsStore.
setSelectedFolderTree` (filter + sort + concat).

## typeguards / isFileTreeMetadata

**Файлы:** `src/utils/typeguards/isFileTreeMetadata.ts`

`(value: unknown) => value is FileTreeMetadata` — проверка `path: string` и `isDirectory: boolean`.
Используется в `WorkspaceTreeView.selectHandler`, чтобы отличать метаданные узла дерева от прочего.

## extensions / isMarkdownFile

**Файлы:** `src/utils/extensions.ts`

`isMarkdownFile(fileName)` — определяет `.md` / `.markdown` / `.mdx`.

⚠️ Реализация косвенная: расширение резолвится через **карту иконок** `fileIconMapping` (из
`@/components`) и сравнивается с иконкой markdown-файлов. Работает, но утилита оказывается
сцепленной с модулем иконок; надёжнее проверять расширения напрямую.

## Нюансы ⚠️

- Зарезервированные алиасы `@utils` подключены в Vite/TS, но часть утилит импортируют по глубокому
  пути (`@/utils/extensions`, `@/utils/typeguards`) в обход `utils/index.ts` — реэкспорт неполный.
