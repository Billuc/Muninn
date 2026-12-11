<script setup lang="ts">
import { format, parse } from "date-fns";
import { computed } from "vue";
import "cally";
import uniqueId from "lodash/uniqueId";

interface DateSelectProps {
  modelValue?: Date;
}

const props = defineProps<DateSelectProps>();
const emit = defineEmits(["update:model-value"]);
const dateFormat = "yyyy-MM-dd";
const id = uniqueId("date-select-");
const popoverId = uniqueId("cally-popover-");

const dateValue = computed(() =>
  props.modelValue ? format(props.modelValue, dateFormat) : "Pick a date"
);

const onUpdateDate = (event: Event) => {
  const v = (event.target as HTMLInputElement).value;
  typeof v == "string" &&
    emit("update:model-value", parse(v, dateFormat, new Date()));
};
</script>

<template>
  <div>
    <button
      :popovertarget="popoverId"
      class="input input-border"
      :id="id"
      :style="'anchor-name:--' + id"
    >
      {{ dateValue }}
    </button>
    <div
      popover
      :id="popoverId"
      class="dropdown bg-base-100 rounded-box shadow-lg"
      :style="'position-anchor:--' + id"
    >
      <calendar-date class="cally" @change="onUpdateDate">
        <svg
          aria-label="Previous"
          class="fill-current size-4"
          slot="previous"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
        >
          <path d="M15.75 19.5 8.25 12l7.5-7.5"></path>
        </svg>
        <svg
          aria-label="Next"
          class="fill-current size-4"
          slot="next"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
        >
          <path d="m8.25 4.5 7.5 7.5-7.5 7.5"></path>
        </svg>
        <calendar-month></calendar-month>
      </calendar-date>
    </div>
  </div>
</template>
