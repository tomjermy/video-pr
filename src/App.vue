<script setup lang="ts">
import EditorShell from "@/components/editor/EditorShell.vue";
</script>

<template>
  <div id="app-root">
    <EditorShell />
  </div>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#app,
#app-root {
  margin: 0;
  width: 100%;
  height: 100%;
}

body {
  font-family:
    "Segoe UI",
    system-ui,
    sans-serif;
  background: #14161a;
}
</style>
