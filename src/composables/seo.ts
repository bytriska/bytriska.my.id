import type { BaseMeta } from '@/types'
import { useSeoMeta } from '@unhead/vue'
import { toValue } from 'vue'
import { getOgUrl, OG_IMAGE_FORMAT, OG_IMAGE_SIZES } from '@/lib/og'

const SITE_TITLE = 'Triska Mahfud Khoiri'
const SITE_TITLE_TEMPLATE = '%s | Bytriska'
const SITE_URL = 'https://bytriska.my.id'

export function useSeo(meta: BaseMeta) {
  const title = SITE_TITLE_TEMPLATE.replace('%s', meta.title ?? SITE_TITLE)
  const ogImageUrl = getOgUrl(meta, { origin: SITE_URL })

  useSeoMeta({
    title,
    description: meta.description,
    ogTitle: title,
    ogDescription: meta.description,
    ogImage: {
      url: toValue(ogImageUrl),
      type: `image/${OG_IMAGE_FORMAT}`,
      alt: meta.title,
      width: OG_IMAGE_SIZES.default?.width,
      height: OG_IMAGE_SIZES.default?.height,
    },
  })
}
