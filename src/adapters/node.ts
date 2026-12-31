import { handler } from '@/entry-server'
import { webToNodeHandler } from '@/lib/node-http'
import { isSsrRequest } from '@/lib/request'

/**
 * Entry to prerender page on the build process
 */
export const prerenderEntry = handler
export default webToNodeHandler((req: Request) => (isSsrRequest(req) ? handler(req) : undefined))
