<script setup lang="ts"></script>

<template>
  <div class="flex items-center w-full my-2">
    <div class="w-1/6">
      <slot name="prefix">&nbsp;</slot>
    </div>

    <div class="text-4xl font-bold w-4/6 truncate text-center">
      <slot name="text"></slot>
    </div>

    <div class="w-1/6 text-right">
      <slot name="suffix">&nbsp;</slot>
    </div>
  </div>
</template>
