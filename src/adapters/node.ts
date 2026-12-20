import { handler } from '@/entry-server'
import { webToNodeHandler } from '@/lib/node-http'
import { isSsrRequest } from '@/lib/request'

export default webToNodeHandler((req: Request) => (isSsrRequest(req) ? handler(req) : undefined))
