<script setup lang="ts">
import HelloWorld from '../components/HelloWorld.vue'
</script>

<template>
  <div class="flex flex-col items-center justify-center min-h-screen bg-background text-foreground">
    <div class="flex gap-8 mb-6">
      <a href="https://vite.dev" target="_blank" class="group">
        <img src="/vite.svg" class="h-24 transition duration-300 group-hover:drop-shadow-[0_0_2em_#646cffaa]" alt="Vite logo" />
      </a>
      <a href="https://vuejs.org/" target="_blank" class="group">
        <img src="./assets/vue.svg" class="h-24 transition duration-300 group-hover:drop-shadow-[0_0_2em_#42b883aa]" alt="Vue logo" />
      </a>
    </div>
    <HelloWorld msg="Vite + Vue" />
  </div>
</template>

