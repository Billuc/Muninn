<script setup lang="ts">
import { useRouter } from "vue-router";

interface BackButtonProps {
  name?: string;
}

const props = defineProps<BackButtonProps>();
const router = useRouter();

const onClick = () =>
  router.push({
    name: props.name,
  });
</script>

<template>
  <button class="btn btn-ghost" @click="onClick">Back</button>
</template>
