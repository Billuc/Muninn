<script setup lang="ts">
import { computed } from "vue";

interface SelectItem {
  label: any;
  value: any;
}

interface SelectProps {
  modelValue: any | null;
  label?: string;
  options: SelectItem[];
}

const props = defineProps<SelectProps>();
const emit = defineEmits(["update:model-value"]);

const value = computed(() =>
  props.options.find((op) => op.value == props.modelValue)
);

const onUpdate = (ev: Event) =>
  emit("update:model-value", (ev.target as HTMLSelectElement).value);
</script>

<template>
  <select class="select" @input="onUpdate" :value="value?.value">
    <option
      v-for="(opt, index) in props.options"
      :key="index"
      :value="opt.value"
    >
      {{ opt == value ? "> " + opt.label + " <" : opt.label }}
    </option>
  </select>
</template>
