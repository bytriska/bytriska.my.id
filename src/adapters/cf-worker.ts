import { handler } from '@/entry-server'

/**
 * Entry to prerender page on the build process
 */
export const prerenderEntry = handler
export default {
  fetch: handler,
}
