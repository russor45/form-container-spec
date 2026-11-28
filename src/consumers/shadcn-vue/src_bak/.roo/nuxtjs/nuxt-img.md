---
title: Configuration
description: Nuxt Image is configured with sensible defaults.
---

To configure the image module and customize its behavior, you can use the `image` property in your `nuxt.config`:

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    // Options
  },
})
```

## `inject`

By default Nuxt Image v1 adopts a composable approach. If you do not use the components no additional code will be added to your bundle. But if you wish to globally initialize an `$img` helper that will be available throughout your application, you can do so.

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    inject: true,
  },
})
```

## `quality`

The quality for the generated image(s).

You can also override this option at the component level by using the [`quality` prop](/usage/nuxt-img#quality).

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    quality: 80,
  },
})
```

## `format`

Default: `['webp']`

You can use this option to configure the default format for your images used by `<NuxtPicture>`. The available formats are `webp`, `avif`, `jpeg`, `jpg`, `png`, and `gif`. The order of the formats is important, as the first format that is supported by the browser will be used. You can pass multiple values like `['avif', 'webp']`.

You can also override this option at the component level by using the [`format` prop](/usage/nuxt-picture#format).

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    format: ['webp'],
  },
})
```

## `screens`

List of predefined screen sizes.

These sizes will be used to generate resized and optimized versions of an image (for example, with the [`sizes`](/usage/nuxt-img#sizes) modifier).

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    // The screen sizes predefined by `@nuxt/image`:
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
      '2xl': 1536,
    },
  },
})
```

::note
We share the same naming and sizes as [Tailwind CSS](https://tailwindcss.com/docs/responsive-design), with the addition of `xs` and `xxl` (for backwards compatibility).
::

## `domains`

To enable image optimization on an external website, specify which domains are allowed to be optimized. This option will be used to detect whether a remote image should be optimized or not. This is needed to ensure that external URLs can't be abused.

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    domains: ['nuxtjs.org'],
  },
})
```

## `presets`

Presets are collections of pre-defined configurations for your projects. Presets will help you to unify images all over your project.

::code-group

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    presets: {
      avatar: {
        modifiers: {
          format: 'jpg',
          width: 50,
          height: 50,
        },
      },
    },
  },
})
```

```vue [index.vue]
<template>
  <NuxtImg preset="avatar" src="/nuxt-icon.png" />
</template>
```

::

## `providers`

In order to create and use a [custom provider](/advanced/custom-provider), you need to use the `providers` option and define your custom providers.

::code-group

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    providers: {
      random: {
        provider: '~/providers/random',
        options: {},
      },
    },
  },
})
```

```vue [index.vue]
<template>
  <NuxtImg provider="random" src="main.png" width="300" height="169" />
</template>
```

::

## `provider`

Default: `ipx` (or `ipxStatic` if used with a static nitro preset, such as if you are running `nuxt generate`)

We can specify default provider to be used when not specified in component or when calling `$img`.

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    provider: 'twicpics',
    twicpics: {
      baseURL: 'https://nuxt-demo.twic.pics',
    },
  },
})
```

### `modifiers`

You can set default modifiers for the selected provider.

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    provider: 'cloudinary',
    cloudinary: {
      baseURL: 'https://res.cloudinary.com/<company>/image/fetch',
      modifiers: {
        effect: 'sharpen:100',
        quality: 'auto:best',
      },
    },
  },
})
```

## `densities`

Default: `[1, 2]`

Specify a value to work with `devicePixelRatio` > 1 (these are devices with retina display and others). You must specify for which `devicePixelRatio` values you want to adapt images.

You can [read more about `devicePixelRatio` on MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio).

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    densities: [1, 2, 3],
  },
})
```

## `dir`

Default: `public`

This option allows you to specify the location of the source images when using the `ipx` or `ipxStatic` provider.

For example you might want the source images in `assets/images` directory rather than the default `public` directory so the source images don't get copied into `dist` and deployed:

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    dir: 'assets/images',
  },
})
```

**Notes:**

- For `ipxStatic` provider, if images weren't crawled during generation (unreachable modals, pages or dynamic runtime size), changing `dir` from `public` causes 404 errors.
- For `ipx` provider, make sure to deploy customized `dir` as well.
- For some providers (like vercel), using a directory other than `public/` for assets is not supported since resizing happens at runtime (instead of build/generate time) and source fetched from the `public/` directory (deployment URL)

## `alias`

This option allows you to specify aliases for `src`.

When using the default ipx provider, URL aliases are shortened on the server-side.
This is especially useful for optimizing external URLs and not including them in HTML.

When using other providers, aliases are resolved in runtime and included in HTML. (only the usage is simplified)

**Example:**

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    domains: ['images.unsplash.com'],
    alias: {
      unsplash: 'https://images.unsplash.com',
    },
  },
})
```

**Before** using alias:

```vue
<NuxtImg src="https://images.unsplash.com/<id>" />
```

Generates:

```html
<img src="/_ipx/https://images.unsplash.com/<id>" />
```

**After** using alias:

```vue
<NuxtImg src="/unsplash/<id>" />
```

Generates:

```html
<img src="/_ipx/unsplash/<id>" />
```

## Both usage and output are simplified!

title: <NuxtImg>
description: Discover how to use and configure the Nuxt Image component.
links:

- label: Source
  icon: i-simple-icons-github
  to: https://github.com/nuxt/image/blob/main/src/runtime/components/nuxt-img.ts
  size: xs

---

`<NuxtImg>` is a drop-in replacement for the native `<img>` tag.

- Uses built-in provider to optimize local and remote images
- Converts `src` to provider optimized URLs
- Automatically resizes images based on `width` and `height`
- Generates responsive sizes when providing `sizes` option
- Supports native lazy loading as well as other `<img>` attributes

## Usage

`<NuxtImg>` outputs a native `img` tag directly (without any wrapper around it). Use it like you would use the `<img>` tag:

```vue
<NuxtImg src="/nuxt-icon.png" />
```

Will result in:

```html
<img src="/nuxt-icon.png" />
```

::note
With [default provider](/get-started/providers), you should put `/nuxt-icon.png` inside `public/` directory for Nuxt 3 make the above example work.
::

## Props

### `custom`

The `custom` prop determines whether `<NuxtImg>` should render as a simple `<img>` element or only serve as a provider for custom rendering. When set to `true`, it disables the default rendering behavior, allowing full control over how the image is displayed. This is useful for implementing custom functionalities, such as placeholders.

When using the `custom` prop, `<NuxtImg>` passes necessary data and attributes to its default slot. You can access the following values via the `v-slot` directive:

- `imgAttrs`: Attributes for the `<img>` element (e.g., `alt`, `width`, `height`, `srcset`, `sizes`).
- `src`: The computed image source URL.
- `isLoaded`: A boolean indicating whether the image has been loaded.

#### Example Usage

```vue
<NuxtImg
  src="/images/nuxt.png"
  alt="image"
  width="400"
  height="400"
  :custom="true"
  v-slot="{ src, isLoaded, imgAttrs }"
>
  <!-- Show the actual image when loaded -->
  <img
    v-if="isLoaded"
    v-bind="imgAttrs"
    :src="src"
  >

  <!-- Show a placeholder while loading -->
  <img
    v-else
    src="https://placehold.co/400x400"
    alt="placeholder"
  >
</NuxtImg>
```

This approach ensures flexibility for custom rendering scenarios, while `<NuxtImg>` continues to handle image optimization and data provisioning behind the scenes.

### `src`

Path to image file

`src` should be in the form of an absolute path for static images in `public/` directory.
Otherwise path that is expected by provider that starts with `/` or a URL.

```vue
<NuxtImg src="/nuxt.png" />
```

For image optimization when using external URLs in `src`, we need to whitelist them using [`domains`](/get-started/configuration#domains) option.

### `width` / `height`

Specify width/height of the image.

- Use desired width/height for static sized images like icons or avatars
- Use original image width/height for responsive images (when using [`sizes`](#sizes))

### `alt`

Although Nuxt Image does not apply any special handling, it's worth mentioning the `alt` attribute. It is a [native](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/alt) global attribute that specifies an alternate text for an image, if the image cannot be displayed.

It _should always_ be provided.

- The text should describe the image if the image contains information
- The text should explain where the link goes if the image is inside an `<a>` element
- Use `alt=""` if the image is only for decoration

```vue
<NuxtImg src="/nuxt.png" alt="My image file description" />
```

### `sizes`

Specify responsive sizes.

This is a space-separated list of screen size/width pairs. You can [see a list of the defined screen sizes here](/get-started/configuration#screens).

By default Nuxt generates _responsive-first_ sizing.

- If you omit a screen size prefix (like `sm:`) then this size is the 'default' size of the image. Otherwise, Nuxt will pick the smallest size as the default size of the image.
- This default size is used up until the next specified screen width, and so on. Each specified size pair applies _up_ - so `md:400px` means that the image will be sized `400px` on `md` screens and up.

**Example:**

```vue
<NuxtImg src="/logos/nuxt.png" sizes="100vw sm:50vw md:400px" />
```

### `densities`

To generate special versions of images for screens with increased pixel density.

**Example:**

```vue
<NuxtImg src="/logos/nuxt.png" height="50" densities="x1 x2" />

<!--
<img
  src="/_ipx/w_50/logos/nuxt.png" 
  srcset="/_ipx/w_100/logos/nuxt.png x2"
/>
-->
```

### `placeholder`

Display a placeholder image before the actual image is fully loaded.

You can also use the [custom prop](/usage/nuxt-img#custom) to make any placeholder you want.

The placeholder prop can be either a string, a boolean, a number, or an array. The usage is shown below for each case.

```vue
<!-- Automatically generate a placeholder based on the original image -->
<NuxtImg src="/nuxt.png" placeholder />

<!-- Set a width, height for the automatically generated placeholder  -->
<NuxtImg src="/nuxt.png" :placeholder="[50, 25]" />

<!-- Set a width, height, quality & blur for the automatically generated placeholder  -->
<NuxtImg src="/nuxt.png" :placeholder="[50, 25, 75, 5]" />

<!-- Set the width & height of the automatically generated placeholder, image will be a square -->
<NuxtImg src="/nuxt.png" :placeholder="15" />

<!-- Provide your own image -->
<NuxtImg src="/nuxt.png" placeholder="./placeholder.png" />
```

You can also leverage [`useImage()`](/usage/use-image) to generate a placeholder image based on the original image, can be useful if the source is an SVG or you want better control on the modifiers:

```vue
<template>
  <NuxtImg
    src="/nuxt.svg"
    :placeholder="img(`/nuxt.svg`, { h: 10, f: 'png', blur: 2, q: 50 })"
  />
</template>

<script setup lang="ts">
const img = useImage()
</script>
```

### `placeholder-class`

When using a placeholder, you can use `placeholder-class` to apply a class to the original underlying `<img>` element (while the placeholder is being rendered).

```vue
<!-- Apply a static class to the original image -->
<NuxtImg src="/nuxt.png" placeholder placeholder-class="custom" />

<!-- Apply a dynamic class to the original image -->
<NuxtImg src="/nuxt.png" placeholder :placeholder-class="custom" />
```

::tip
If you need to apply some CSS to only the _loaded_ image you can do so with something like:

```css
img:not(.my-placeholder-class) {
  /* styles here */
}
```

::

### `provider`

Use other provider instead of default [provider option](/get-started/configuration#provider) specified in `nuxt.config`

**Example:**

::code-group

```vue [index.vue]
<template>
  <NuxtImg
    provider="cloudinary"
    src="/remote/nuxt-org/blog/going-full-static/main.png"
    width="300"
    height="169"
  />
</template>
```

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    cloudinary: {
      baseURL: 'https://res.cloudinary.com/nuxt/image/upload',
    },
  },
})
```

::

### `preset`

Presets are predefined sets of image modifiers that can be used create unified form of images in your projects.

::note
We can define presets using [presets options](/get-started/configuration#presets) in `nuxt.config`
::

::code-group

```vue [index.vue]
<template>
  <NuxtImg preset="cover" src="/nuxt-icon.png" />
</template>
```

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  image: {
    presets: {
      cover: {
        modifiers: {
          fit: 'cover',
          format: 'jpg',
          width: 300,
          height: 300,
        },
      },
    },
  },
})
```

::

### `format`

In case you want to serve images in a specific format, use this prop.

```vue
<NuxtImg format="webp" src="/nuxt-icon.png" />
```

Available formats are `webp`, `avif`, `jpeg`, `jpg`, `png`, `gif` and `svg`. If the format is not specified, it will respect the default image format.

### `quality`

The quality for the generated image(s).

```vue
<NuxtImg src="/nuxt.jpg" quality="80" width="200" height="100" />
```

### `fit`

The `fit` property specifies the size of the images.
There are five standard values you can use with this property.

- `cover`: (default) Preserving aspect ratio, ensure the image covers both provided dimensions by cropping/clipping to fit
- `contain`: Preserving aspect ratio, contain within both provided dimensions using 'letterboxing' where necessary.
- `fill`: Ignore the aspect ratio of the input and stretch to both provided dimensions.
- `inside`: Preserving aspect ratio, resize the image to be as large as possible while ensuring its dimensions are less than or equal to both those specified.
- `outside`: Preserving aspect ratio, resize the image to be as small as possible while ensuring its dimensions are greater than or equal to both those specified.

```vue
<NuxtImg fit="cover" src="/nuxt-icon.png" width="200" height="100" />
```

::note
Some providers support other values.
::

### `modifiers`

In addition to the standard modifiers, each provider might have its own additional modifiers. Because these modifiers depend on the provider, refer to its documentation to know what can be used.

Using the `modifiers` prop lets you use any of these transformations.

**Example:**

```vue
<NuxtImg
  provider="cloudinary"
  src="/remote/nuxt-org/blog/going-full-static/main.png"
  width="300"
  height="169"
  :modifiers="{ roundCorner: '0:100' }"
/>
```

### `preload`

In case you want to preload the image, use this prop. This will place a corresponding `link` tag in the page's head.

```vue
<NuxtImg src="/nuxt-icon.png" preload />
```

### `loading`

This is a [native](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/loading) attribute that provides a hint
to the browser on how to handle the loading of an image which is outside the viewport.
It is [supported](https://caniuse.com/loading-lazy-attr) by the latest version of all major browsers since March 2022.

Set `loading="lazy"` to defer loading of an image until it appears in the viewport.

```vue
<NuxtImg src="/nuxt-icon.png" loading="lazy" />
```

### `nonce`

This is a [native](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/nonce) global attribute that defines a cryptographic nonce (number used once) that can be used by Content Security Policy to determine whether or not a given fetch will be allowed to proceed for a given element.
Providing a nonce allows you to avoid using the CSP `unsafe-inline` directive, which would allowlist _all_ inline script or styles.

```vue
<template>
  <NuxtImg src="/nuxt-icon.png" :nonce="nonce" />
</template>

<script setup lang="ts">
// useNonce is not provided by @nuxt/image but might be
// provided by another module, for example nuxt-security
const nonce = useNonce()
</script>
```

## Events

Native events emitted by the `<img>` element contained by `<NuxtImg>` and `<NuxtPicture>` components are re-emitted and can be listened to.

**Example:** Listen to the native `onLoad` event from `<NuxtImg>`

```vue
<NuxtImg
  src="/images/colors.jpg"
  width="500"
  height="500"
  @load="doSomethingOnLoad"
/>
```

---

title: <NuxtPicture>
description: Discover how to use and configure the Nuxt Picture component.
links:

- label: Source
  icon: i-simple-icons-github
  to: https://github.com/nuxt/image/blob/main/src/runtime/components/nuxt-picture.ts
  size: xs

---

`<NuxtPicture>` is a drop-in replacement for the native `<picture>` tag.

Usage of `<NuxtPicture>` is almost identical to [`<NuxtImg>`](nuxt-img) but also allows serving modern formats like `webp` when possible.

Learn more about the [`<picture>` tag on MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/picture).

::warning
Unlike the native [`<picture>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/picture), `<NuxtPicture>` currently doesn't support using multiple image sources. See [#309](https://github.com/nuxt/image/issues/309) for more info.
::

## Props

::tip
See props supported by [`<NuxtImg>`](/usage/nuxt-img#props)
::

### `format`

Format on pictures can be used to serve images in multiple formats. A legacy format will be generated automatically. So in the example below avif, webp and png would be generated. They will be added in the same order they are added to the format attribute.

```vue
<NuxtPicture format="avif,webp" src="/nuxt-icon.png" />
```

Available formats are `webp`, `avif`, `jpeg`, `jpg`, `png`, and `gif`. If the format is not specified, it will respect the default image format.

### `legacyFormat`

Format used for fallback. Default is conditional:

- If original format supports transparency (`png`, `webp`, and `gif`), `png` is used for fallback
- Otherwise `jpeg` is used for fallback

### `imgAttrs`

Allows you to set additional HTML-attributes on the `img` element.

**Example:**

```vue
<NuxtPicture
  src="/nuxt-icon.png"
  :imgAttrs="{
    id: 'my-id',
    class: 'my-class',
    style: 'display: block',
    'data-my-data': 'my-value',
  }"
/>
```

---

title: useImage()
description: A Vue composable that returns a helper function to generate
optimized image URLs.
links:

- label: Source
  icon: i-simple-icons-github
  to: https://github.com/nuxt/image/blob/main/src/runtime/composables.ts
  size: xs

---

Sometimes you might need to use a generated image URL directly with applied transformations instead of the `<NuxtImg>` and `<NuxtPicture>` components. This is where `useImage()` comes in (and the helper function it returns, which you will often see referenced directly as `$img` or `img`).

## Usage

```js
const img = useImage()

img(src, modifiers, options)
```

**Example:** Generate image URL for `backgroundImage` style.

```js
const img = useImage()

const backgroundStyles = computed(() => {
  const imgUrl = img('https://github.com/nuxt.png', { width: 100 })

  return { backgroundImage: `url('${imgUrl}')` }
})
```

### `img.getSizes`

```js
const img = useImage()

img.getSizes(src, { sizes, modifiers })
```

::warning
Unstable: `getSizes` API might change or be removed.
::

**Parameters:**

- `src`: (string) Source to original image id
- `sizes`: (string) List of responsive image sizes ({breakpoint}:{size}{unit})
- `modifiers`: (object) Modifiers passed to provider for resizing and optimizing
  - `width`: resize to the specified width (in pixels)
  - `height`: resize to specified height (in pixels)
  - `quality`: Change image quality (0 to 100)
  - `format`: Change the image format
  - (any other custom provider modifier)
- `options`: (object)
  - `provider`: (string) Provider name other than default (see [providers](/get-started/configuration#providers))
  - `preset`: Use a [preset](/get-started/configuration#presets)

**Example:** Responsive srcset with Vuetify `v-img`

```html
<template>
  <v-img
    :lazy-src="img(src, { width: 10, quality: 70 })"
    :src="img(src, { height, quality: 70 })"
    :srcset="_srcset.srcset"
    :height="height"
    :sizes="_srcset.sizes"
  />
</template>

<script setup lang="ts">
  const props = defineProps({
    height: {
      type: [Number, String],
      default: 500,
    },
    src: {
      type: String,
      default: '/img/header-bg.jpg',
    },
  })

  const img = useImage()

  const _srcset = computed(() => {
    return img.getSizes(props.src, {
      sizes: 'xs:100vw sm:100vw md:100vw lg:100vw xl:100vw',
      modifiers: {
        format: 'webp',
        quality: 70,
        height: props.height,
      },
    })
  })
</script>
```
