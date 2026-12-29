<script setup lang="ts">
import { computed } from 'vue'
import { HomeLayout } from '@/components/layouts/home'
import { PostCard } from '@/components/post-card'
import { CollectionTemplate } from '@/components/templates/collection'
import postEntries from 'virtual:page-collections/post'

definePage({ meta: { greeting: 'Hello' } })
const meta = computed(() => ({
  title: 'Posts',
  description: 'A collection of all my posts.',
  draft: false,
}))

</script>

<template>
  <HomeLayout v-bind="{ meta }">
    <CollectionTemplate :title="meta.title" :tagline="meta.description">
      <PostCard v-for="post in postEntries" :key="post.path" :post="post" />
    </CollectionTemplate>
  </HomeLayout>
</template>
