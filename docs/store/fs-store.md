# FsStore — файловая система

**Файлы:** `src/store/FsStore.ts`
**Зависимости:** `@tauri-apps/plugin-dialog` (выбор папки), `@tauri-apps/plugin-fs` (чтение/запись),
`uuid`, `sortFileTreeByAlphabet` из `@/utils`.

## Назначение

Хранит выбранную пользователем корневую папку и её дерево файлов, а также выполняет примитивные
операции чтения/записи файлов. Никакой логики вкладок здесь нет — это «транспортный» стор.

## Типы

```ts
interface FileTreeMetadata {
	path: string // полный путь
	isDirectory: boolean
}

interface FileTree extends FileTreeMetadata {
	id: string // uuid v4, генерируется заново при каждом построении дерева
	name: string
	children?: FileTree[]
}
```

## Состояние (`FsStoreData: IFsStore`)

| Поле               | Тип                  | Описание                                    |
| ------------------ | -------------------- | ------------------------------------------- |
| `selectedPath`     | `string \| null`     | Путь выбранной корневой папки               |
| `selectedFileTree` | `FileTree[] \| null` | Дерево папки; `null`, пока папка не выбрана |

## Методы

### `setSelectedFolder()` — публичный

Открывает нативный диалог выбора папки (`open({ multiple: false, directory: true, recursive: true })`).
Если пользователь выбрал папку — рекурсивно строит дерево и записывает его в стор через `runInAction`.

### `setSelectedFolderTree(path)` — приватный

Рекурсивный `readDir`: сначала все папки, затем все файлы, каждая группа по алфавиту
(регистронезависимо, через `sortFileTreeByAlphabet`). Каждому узлу присваивается свежий `uuid`.

### `readFile(fileMetadata)` — публичный

Читает файл в текст через `readTextFile(path)` в `try/catch`. Для директорий возвращает `undefined`;
при ошибке чтения (например, файл занят или недоступен) логирует ошибку и возвращает `undefined` —
вызывающий `WorkspaceTreeView` не открывает таб.

### `writeFile(filePath, content)` — публичный

`writeTextFile(filePath, content)`. Вызывается из `WorkspaceStore.saveFileTab`.

## Взаимодействия

- `Explorer` — кнопка «Select folder» вызывает `setSelectedFolder`.
- `Explorer`/`WorkspaceTreeView` — читают `selectedFileTree`.
- `WorkspaceTreeView` — вызывает `readFile` при клике по файлу.
- `WorkspaceStore` — держит ссылку на `FsStore` и вызывает `writeFile` при сохранении.

## Нюансы ⚠️

- `id` узлов дерева — новые uuid при каждом построении. Значит раскрытые узлы (`expandedTreeIds` в
  `WorkspaceStore`) сбрасываются при повторном выборе папки — они не переживают перестроение дерева.
- Остались отладочные `console.log` (`setSelectedFolder`, `writeFile`).
- Ошибки диалога/чтения гасятся в `try/catch` с `console.error` — пользовательского сообщения об
  ошибке нет (см. R-13 в `review.md`); при ошибке чтения `readFile` возвращает `undefined`, и таб
  просто не открывается.
