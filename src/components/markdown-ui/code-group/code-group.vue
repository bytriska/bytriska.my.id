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
  title?: string
}

export interface CodeGroupSlots {
  default: () => any
}
</script>

<script setup lang="ts">
withDefaults(defineProps<CodeGroupProps>(), { title: 'Code Examples' })
defineSlots<CodeGroupSlots>()
</script>

<template>
  <TabsRoot
    v-if="$props.tabs.length > 0"
    :default-value="$props.tabs.length > 0 ? $props.tabs[0].id : undefined"
    variant="line"
    class="code-group"
  >
    <div class="code-group__header">
      <TabsList :aria-label="$props.title" class="code-group__tablist min-w-max">
        <TabsTrigger
          v-for="tab in $props.tabs"
          :key="tab.id"
          :value="tab.id"
          class="code-group__tabitem flex-none"
        >
          <FileIcon aria-hidden="true" />
          <span>{{ tab.title }}</span>
        </TabsTrigger>
      </TabsList>
    </div>
    <slot />
  </TabsRoot>
  <slot v-else />
</template>
