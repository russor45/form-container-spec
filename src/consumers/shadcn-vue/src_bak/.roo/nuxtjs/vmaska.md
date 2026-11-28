Usage with Vue
Maska provides custom Vue directive for use with input:

<input v-maska:argument.modifier="value">
Copy to clipboardErrorCopied
argument is a name of the bound variable (see example below)
modifier modifier for bound variable value, could be one of:
masked (default): variable will get a masked value (as in v-model)
unmasked: variable will get an unmasked (raw) value
completed: variable will be boolean, showing that mask is completed
value could be one of:
string for the mask value (should be enclosed in additional quotation marks: "'#-#'")
object with a default options
Minimal example
Import vMaska directive and apply it to the input:

Composition API

<script setup>
  import { vMaska } from "maska/vue"
</script>

<template>
  <input v-maska="'#-#'">
</template>
Copy to clipboardErrorCopied
Options API
Please note that the mask value is enclosed in additional quotation marks: "'#-#'".

Set mask options
To set default options for the mask, pass options via directive value:

Composition API

<script setup lang="ts">
  import { reactive } from "vue"
  import { vMaska } from "maska/vue"
  import type { MaskInputOptions } from "maska"

  // could be plain object too
  const options = reactive<MaskInputOptions>({
    mask: "#-#",
    eager: true
  })
</script>

<template>
  <input v-maska="options" data-maska-reversed>
</template>
Copy to clipboardErrorCopied
Options API
You can override default options with data-maska- attributes on the input. In the example above we set eager mode using options and reversed mode using data-maska-reversed attribute.

Sometimes using directive value is the only way to configure a mask, because you don’t have access to the input element: for example, when using Maska with Vuetify.

Bind value
To get masked value you can use standard v-model directive on the input. But if you want to access an unmasked (raw) value or get to know when mask is completed, you can use directive argument and (optionally) directive modifier:

Composition API

<script setup>
  import { ref } from "vue"
  import { vMaska } from "maska/vue"

  const maskedValue = ref('')
  const unmaskedValue = ref('')

  defineExpose({ unmaskedValue }) // make sure you expose the bound variable
</script>

<template>
  <input v-maska:unmaskedValue.unmasked="'#-#'" v-model="maskedValue">

Masked value: {{ maskedValue }}
Unmasked value: {{ unmaskedValue }}
</template>
Copy to clipboardErrorCopied
Make sure you expose the bound variable using defineExpose macro.

Options API
If you want to access both unmasked and completed values, you can use @maska event.

Usage with Nuxt
To use Maska in Nuxt 3 you can make a simple plugin. Create file maska.ts in plugins folder:

import { vMaska } from "maska/vue"

export default defineNuxtPlugin((nuxtApp) => {
nuxtApp.vueApp.directive("maska", vMaska)
})
Copy to clipboardErrorCopied
Now you can use v-maska directive in your app:

<input v-maska="'#-#'" />
Copy to clipboardErrorCopied
Global registration of directive
Vue 3
import { createApp } from "vue"
import { vMaska } from "maska/vue"

createApp({}).directive("maska", vMaska)

// or in case of CDN load
Vue.createApp({}).directive("maska", Maska.vMaska)
