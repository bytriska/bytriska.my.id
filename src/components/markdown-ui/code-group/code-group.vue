<script lang="ts">
import { FileIcon } from '@lucide/vue'
import { TabsList, TabsRoot, TabsTrigger } from '@/components/ui/tabs'

export interface CodeGroupTab {
  id: string
  language: string
  title: string
}

export interface CodeGroupProps {
  tabs: CodeGroupTab[]
}

export interface CodeGroupSlots {
  default: () => any
}
</script>

<script setup lang="ts">
defineProps<CodeGroupProps>()
defineSlots<CodeGroupSlots>()
</script>

<template>
  <TabsRoot :default-value="$props.tabs.length > 0 ? $props.tabs[0].id : undefined">
    <TabsList class="mb-2">
      <TabsTrigger v-for="tab in $props.tabs" :key="tab.id" :value="tab.id">
        <FileIcon aria-hidden="true" />
        <span>{{ tab.title }}</span>
      </TabsTrigger>
    </TabsList>
    <slot />
  </TabsRoot>
</template>
