<script lang="ts" setup>
import * as lucide from "lucide-vue-next";
import { ref, computed } from "vue";

const icons = Object.entries(lucide);

const search = ref("");
const filteredIcons = computed(() => {
  return icons.filter(([key, comp]) => {
    return (
      key.toLowerCase().includes(search.value.toLowerCase()) &&
      typeof comp === "function" &&
      key !== "Icon"
    );
  });
});
</script>

<template>
  <input
    type="text"
    class="input"
    placeholder="Search for icons"
    v-model="search"
  />

  <div v-for="[k, comp] in filteredIcons" :key="k">
    {{ k }} - <component :is="comp" class="inline-block"></component>
  </div>
</template>
