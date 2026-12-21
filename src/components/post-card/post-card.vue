<script lang="ts">
import type { PostEntry } from '@/lib/contents/types'
import { UserIcon } from '@lucide/vue'
import { useTimeAgo } from '@vueuse/core'
import { computed } from 'vue'
import { Link } from '@/components/ui/link'

export interface PostCardProps {
  post: PostEntry
}
</script>

<script setup lang="ts">
const props = defineProps<PostCardProps>()

const postHref = computed(() => props.post.path)
const postFrontmatter = computed(() => props.post.frontmatter)
const publishedAt = useTimeAgo(postFrontmatter.value.date)
</script>

<template>
  <div class="relative flex flex-col gap-y-2 p-4 rounded-md border">
    <h3 class="font-semibold text-lg text-ui-content-highlighted outline-none">
      <Link
        :href="postHref"
        block
        class="justify-start text-base text-foreground font-medium px-0 after:absolute after:inset-0"
      >
        {{ postFrontmatter.title }}
      </Link>
    </h3>
    <div class="flex items-center text-ui-content-muted text-sm">
      <UserIcon aria-hidden="true" class="inline-block mr-1 -mt-px size-3.5" />{{
        postFrontmatter.author
      }}
      · {{ publishedAt
      }}{{ postFrontmatter.readingTime ? ` · ${postFrontmatter.readingTime} min read` : '' }}
    </div>
  </div>
</template>
