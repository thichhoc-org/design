# AvatarGroup

A row of overlapping avatars with a "+N" for the rest: who is in a class,
who has seen a post. React `AvatarGroup` ↔ Flutter `ThAvatarGroup`, built on
[Avatar](avatar.md).

## Anatomy

```
 (LA)(TH)(MĐ)(+5)
```

Avatars of one `size`, each overlapping the previous one by a quarter of
its diameter (sm 2, md 2.5, lg 3.5 units) and ringed in `paper`
(`Th.borderStrong`, 2) so the edges read. The overflow avatar shows "+N" on
`paper-shade` in `ink-soft`, in the avatar's initials type. Earlier avatars
sit on top (the first is fully visible).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ name, src? }[]` (Flutter `List<ThAvatarGroupItem>`) | — | In order of importance. |
| `max` | number | `5` | Avatars shown before "+N"; the rest are counted. |
| `size` | `sm` · `md` · `lg` | `md` | |
| `label` | string | — | The group's name: "Thành viên lớp 6A". |

## Accessibility

Web: `role="group"` named `label`; every avatar keeps its name (`role="img"`),
the overflow reads "{count} người khác" (strings `morePeople`). Flutter: the
same as one container with each avatar's label. Not interactive — wrap it in
a button or link to open the full list.

## Tokens used

As Avatar, plus `paper` (ring), `paper-shade`, `ink-soft`; `space-unit`.
