import type { PageRecord } from '../page-context/types.ts'
import { html } from './utils.ts'

export function defaultTemplate(props: PageRecord) {
  return html`
    <div
      tw="size-full flex flex-col justify-between bg-[oklch(1_0_0)] text-[oklch(0.148_0.004_228.8)] p-16"
    >
      <div tw="flex flex-col gap-4">
        <h1 tw="text-7xl font-extrabold text-ellipsis line-clamp-2 text-pretty m-0">
          ${props.meta.title ?? ''}
        </h1>
        <p tw="text-4xl text-ellipsis line-clamp-2 text-pretty m-0">
          ${props.meta.description ?? ''}
        </p>
      </div>
      <div tw="flex flex-row gap-2">
        <p tw="text-3xl font-semibold m-0">Bytriska</p>
      </div>
    </div>
  `
}
