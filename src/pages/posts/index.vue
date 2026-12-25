<script setup lang="ts">
import { computed } from 'vue'
import { HomeLayout } from '@/components/layouts/home'
import { PostCard } from '@/components/post-card'
import { CollectionTemplate } from '@/components/templates/collection'
import { getPosts } from '@/lib/contents/post'

definePage({ meta: { greeting: 'Hello' } })
const meta = computed(() => ({
  title: 'Posts',
  description: 'A collection of all my posts.',
  draft: false,
}))

const posts = computed(() => getPosts())
</script>

<template>
  <HomeLayout v-bind="{ meta }">
    <CollectionTemplate :title="meta.title" :tagline="meta.description">
      <PostCard v-for="post in posts" :key="post.path" :post="post" />
    </CollectionTemplate>
  </HomeLayout>
</template>
