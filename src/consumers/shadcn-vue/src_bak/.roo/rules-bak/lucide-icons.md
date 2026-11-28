# Lucide Icons Folder Usage

The `@/.roo/lucide-icons` folder contains Lucide icon name lists, split alphabetically for efficient lookup and context management.

## How to Find an Icon

- Each file is named `icon-[letter].txt` and contains all Lucide icons starting with that letter.
- For example, if you need an umbrella icon, check [`icon-u.txt`](icon-u.txt:1).
- Open the file matching the first letter of your desired icon name to see all available options.
- If you cannot find the icon the first time, try a different name or check a different file. Repeat this process up to three times.
- If you still cannot find a suitable icon after three attempts, ask the user for assistance with the desired icon.
- The list in each file is sorted alphabetically by the Lucide icon Vue component name to be used.
- Use the component name exactly as it appears in the list, including any prefixes or suffixes.

## Example Usage

```ts
import {
  ActivityIcon,
  FingerprintIcon,
  SproutIcon,
  TelescopeIcon,
} from 'lucide-vue-next'
```

```vue
<FingerprintIcon :size="120" class="mx-auto text-muted-foreground" />
```

## File List

- `icon-a.txt` — Icons starting with A
- `icon-b.txt` — Icons starting with B
- ...
- `icon-z.txt` — Icons starting with Z
