import { useHead, useSeoMeta } from '@unhead/vue'
import pages from 'virtual:page-collections/all'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

/** Call once in `App.vue` */
export function usePageSeo() {
  const route = useRoute()
  const meta = computed(() => {
    const path = route.path.replace(/(?<=.)\/$/, '')
    return pages.find(page => page.path === path)?.meta
  })

  useSeoMeta({
    title: () => meta.value?.title,
    description: () => meta.value?.description,
    ogTitle: () => meta.value?.title,
    ogDescription: () => meta.value?.description,
    ogUrl: () => meta.value?.url,
    ogType: () => meta.value?.type,
    ogImage: () => meta.value?.ogImage,
    twitterCard: () => (meta.value?.ogImage ? 'summary_large_image' : 'summary'),
  })
  useHead({ link: () => (meta.value ? [{ rel: 'canonical', href: meta.value.url }] : []) })
}
