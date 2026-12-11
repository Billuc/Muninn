<script setup lang="ts">
import BackButton from "@/components/common/BackButton.vue";
import Button from "@/components/common/Button.vue";
import Card from "@/components/common/Card.vue";
import DateSelect from "@/components/common/DateSelect.vue";
import Select from "@/components/common/Select.vue";
</script>

<template>
  <div class="grid grid-cols-3 gap-4 m-8">
    <BackButton></BackButton>
    <Button>Hello World!</Button>
    <Card title="Card title" class="bg-red-500">Card Body</Card>
    <DateSelect></DateSelect>
    <Select
      :options="[
        { value: '1', label: 'Option A' },
        { value: '2', label: 'Option B' },
      ]"
      :model-value="'1'"
    ></Select>
  </div>
</template>
