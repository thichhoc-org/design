# Upload

Choosing files to send — a button, a drop zone, or a grid of picture cards —
and the list of chosen files with their progress, errors, retry and remove.
React `Upload` ↔ Flutter `ThUpload`. **Uploading stays in the app**: the
component validates and reports files through callbacks, and shows the
status the app sets on each file.

## Anatomy

```
button        [⇪ Tải tệp lên]   [📷 Chụp ảnh] (phones, `camera`)
dropzone      ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   dashed rule-strong border, radius lg;
              │        ☁  Kéo thả tệp vào đây  │   drag over: accent border, accent-soft fill
              │      hoặc bấm để chọn tệp      │   the whole zone is one button
              └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
file list     📄 bai-tap.pdf        1,2 MB    [×]   done (name links to `url`)
              📄 anh-lop.png  ▓▓▓▓░░ 60 %     [×]   uploading: Progress line sm
              📄 de-thi.docx  Tải lên không thành công  [↻] [×]   error: danger text + retry
picture-card  ┌────┐ ┌────┐ ┌────┐                square tiles, 24 space units (96), wrap;
              │img │ │ ◔  │ │ +  │                cover thumbnails; uploading: circle Progress;
              └────┘ └────┘ └────┘                error: danger veil + retry; last: the add tile
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `disabled`, `required`, `name` | | | Field props. The rejection message shows in the error slot when there is no `error`. |
| `variant` | `button` · `dropzone` · `picture-card` | `button` | Flutter `ThUploadVariant`. |
| `accept` | string | — | As `<input accept>`: `"image/*,.pdf"`. Checked on drop too. |
| `maxSize` | number (bytes) | — | Larger files are rejected (strings `fileTooLarge`, size as "5 MB"). |
| `maxCount` | number | — | Beyond it, files are rejected (`tooManyFiles`); the button and add tile hide at the limit. `1` replaces the file. |
| `multiple` | boolean | `maxCount !== 1` | |
| `camera` | boolean | `false` | Phones (coarse pointer): a "Chụp ảnh" button opening the camera (`capture="environment"`, images only). Flutter: shown when `onCamera` is set. |
| `value` / `defaultValue` | `UploadFile[]` | — | The file list. `{ id, name, size?, status: uploading · done · error, progress? (0–100), error?, url?, thumbnail?, file? }`. Flutter `ThUploadFile` (`thumbnail` is an `ImageProvider?`). |
| `onValueChange` | `(files) => void` | — | Any change the component makes (added in uncontrolled mode, removed). |
| `onSelect` | `(files: File[]) => void` | — | Accepted new files. Controlled: the app adds entries (status `uploading`) and starts the upload. Uncontrolled: the component also adds them as `done` with `file` set (a plain form). |
| `onReject` | `(rejections) => void` | — | `{ file, reason: size · type · count }[]`. |
| `onRetry` | `(file) => void` | — | The retry button on an `error` file. |
| `onRemove` | `(file) => boolean \| void` | — | `false` keeps the file. |

Flutter: Flutter has no file picker of its own, so `ThUpload` takes
`onPick: VoidCallback?` (the app opens `file_picker` / `image_picker`, then
validates with `ThUpload.validate(name:, size:, accept:, maxSize:, count:,
maxCount:, strings:)` and updates `files`) and `onCamera`. Desktop drag and
drop needs a plugin and is left to the app. `ThUpload.formatSize(bytes,
locale)` ↔ web `formatFileSize(bytes, locale)` ("1,2 MB" / "1.2 MB").

## Accessibility

- The button / zone / add tile open the system picker (a hidden
  `<input type="file">`); the zone is a `button` described by the hint.
- The list is a `list`; each row names its status (strings `uploading`,
  `uploaded`, `uploadFailed` or the file's `error`) and progress
  (`role="progressbar"`); retry is named strings `retry`, remove strings
  `removeFile` with the name. Status changes are announced politely.
- Picture tiles: the image `alt` is the file name.

## Tokens used

`rule-strong`, `accent`, `accent-soft`, `paper-card`, `paper-shade`, `danger`,
`ink`, `ink-soft`, `ink-faint`, `scrim`; `radius-lg`, `radius-md`; `hit`,
`icon`, `icon-lg`; `text-body`, `text-small`, `text-label`;
`duration-fast`. Progress (#35) for the bars.

`@thichhoc-org/css`: `.th-dropzone` — a `<label>` around a file input, the drop
zone look for a static form.
