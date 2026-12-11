<script setup lang="ts">
interface CardProps {
  title: string;
}

const props = defineProps<CardProps>();
</script>

<template>
  <div class="card">
    <div class="card-title">{{ props.title }}</div>
    <div class="card-body"><slot></slot></div>
  </div>
</template>
