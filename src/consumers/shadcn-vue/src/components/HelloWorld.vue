<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ msg: string }>()

const count = ref(0)
</script>

<template>
  <h1 class="text-3xl font-bold text-primary mb-4">{{ msg }}</h1>

  <div class="rounded-lg border p-6 bg-card text-card-foreground shadow-md mb-4 flex flex-col items-center gap-2">
    <button
      type="button"
      @click="count++"
      class="px-4 py-2 rounded bg-primary text-primary-foreground font-medium hover:bg-primary/80 transition"
    >
      count is {{ count }}
    </button>
    <p class="text-sm text-muted-foreground">
      Edit <code class="bg-muted px-1 rounded text-xs">components/HelloWorld.vue</code> to test HMR
    </p>
  </div>

  <p class="mt-2 text-sm">
    Check out
    <a href="https://vuejs.org/guide/quick-start.html#local" target="_blank" class="text-primary underline hover:text-primary/80 transition">
      create-vue
    </a>, the official Vue + Vite starter
  </p>
  <p class="mt-2 text-sm">
    Learn more about IDE Support for Vue in the
    <a
      href="https://vuejs.org/guide/scaling-up/tooling.html#ide-support"
      target="_blank"
      class="text-primary underline hover:text-primary/80 transition"
    >
      Vue Docs Scaling up Guide
    </a>.
  </p>
  <p class="read-the-docs mt-2 text-xs text-muted-foreground">Click on the Vite and Vue logos to learn more</p>
</template>

<!-- Removed unused style block to fix missing end tag error -->
