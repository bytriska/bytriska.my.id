import * as v from 'valibot'

const isoDate = v.pipe(
  v.union([v.string(), v.date()]),
  v.transform(d => new Date(d).toISOString())
)

const base = {
  title: v.string(),
  description: v.string(),
  draft: v.optional(v.boolean(), false),
}

export const schemas = {
  home: v.object({ ...base, layout: v.literal('home') }),

  post: v.object({
    ...base,
    layout: v.literal('post'),

    author: v.string(),
    slug: v.string(),
    date: isoDate,

    readingTime: v.optional(v.number()),
    tags: v.optional(v.array(v.string()), []),
  }),
}

export type Layout = keyof typeof schemas
export type FrontmatterOf<L extends Layout> = v.InferOutput<(typeof schemas)[L]>
