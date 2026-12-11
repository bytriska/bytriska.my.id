<script lang="ts">
export interface TableWrapperProps {
  label?: string
}

export interface TableWrapperSlots {
  default?: () => any
}
</script>

<script setup lang="ts">
withDefaults(defineProps<TableWrapperProps>(), {label: 'Scrollable table'})
defineSlots<TableWrapperSlots>()
</script>

<template>
  <div
    tabindex="0"
    role="region"
    :aria-label="$props.label"
    class="table__wrapper"
  >
    <slot></slot>
  </div>
</template>