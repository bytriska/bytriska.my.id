import { createHead } from '@unhead/vue/client'
import { createApp } from '@/app'
import { createRouter } from '@/router'

const head = createHead()
const router = createRouter()
const app = createApp()
app.use(head)
app.use(router)

router.isReady().then(() => {
  app.mount('#app')
})
