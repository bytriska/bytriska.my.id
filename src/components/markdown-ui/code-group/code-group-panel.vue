<script lang="ts">
import { TabsContent } from '@/components/ui/tabs'

export interface CodeGroupPanelProps {
  tabId: string
}

export interface CodeGroupPanelSlots {
  default: () => any
}
</script>

<script setup lang="ts">
defineProps<CodeGroupPanelProps>()
defineSlots<CodeGroupPanelSlots>()
</script>

<template>
  <TabsContent :value="$props.tabId" class="code-group__tabpanel">
    <slot />
  </TabsContent>
</template>
