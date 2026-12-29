import * as v from 'valibot'

const dateSchema = v.pipe(
  v.union([v.date(), v.pipe(v.string(), v.isoDate())]),
  v.transform(value => new Date(value).toISOString())
)

export const postSchema = v.looseObject({
  layout: v.literal('post'),
  title: v.pipe(v.string(), v.nonEmpty()),
  description: v.pipe(v.string(), v.nonEmpty()),
  slug: v.pipe(v.string(), v.nonEmpty()),
  author: v.string(),
  date: dateSchema,
  publishedAt: v.optional(dateSchema),
  category: v.optional(v.string()),
  tags: v.optional(v.array(v.string()), []),
  draft: v.optional(v.boolean(), false),
})

export type PostMeta = v.InferOutput<typeof postSchema>
