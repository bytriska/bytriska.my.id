<script lang="ts">
import type { MarkdownFrontmatter, MarkdownHeading } from '@/lib/markdown/types'
import { useRoute } from 'vue-router'
import { HomeLayout } from '@/components/layouts/home'
import { PostLayout } from '@/components/layouts/post'
import { ArticleTemplate } from '@/components/templates/article'

export interface MarkdownWrapperProps {
  frontmatter: MarkdownFrontmatter
  toc: MarkdownHeading[]
}

export interface MarkdownWrapperSlots {
  default?: () => any
}
</script>

<script setup lang="ts">
defineProps<MarkdownWrapperProps>()
defineSlots<MarkdownWrapperSlots>()

const route = useRoute()
</script>

<template>
  <PostLayout v-if="$props.frontmatter.layout === 'post'" :frontmatter="$props.frontmatter" :toc="$props.toc">
    <ArticleTemplate :title="$props.frontmatter.title" :tagline="$props.frontmatter.description">
      <section class="prose">
        <slot />
      </section>
    </ArticleTemplate>
  </PostLayout>
  <HomeLayout v-else-if="$props.frontmatter.layout === 'home'" :frontmatter="$props.frontmatter" :toc="$props.toc">
    <ArticleTemplate :title="$props.frontmatter.title" :tagline="$props.frontmatter.description">
      <section class="prose">
        <slot />
      </section>
    </ArticleTemplate>
  </HomeLayout>
  <main v-else class="prose">
    <slot />
  </main>
</template>
