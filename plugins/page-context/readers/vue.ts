import type { PageMeta, PageReader } from '../types.ts'
import fs from 'node:fs'
import { babelParse, parse } from 'vue/compiler-sfc'

export function createVueReader(): PageReader { 
  return {
    test: /\.vue$/,
    async read(file) {
      const source = await fs.promises.readFile(file, 'utf-8')
      return { meta: extractDefinePageMeta(source, file) }
    },
  }
}

/** Statically reads `definePage({ meta })`, only literal values are supported */
export function extractDefinePageMeta(source: string, file: string): PageMeta {
  const { descriptor } = parse(source, { filename: file })

  for (const block of [descriptor.scriptSetup, descriptor.script]) {
    if (!block) continue

    const { program } = babelParse(block.content, {
      sourceType: 'module',
      plugins: ['typescript', 'jsx'],
    })

    for (const statement of program.body) {
      if (statement.type !== 'ExpressionStatement') continue

      const call = statement.expression
      if (call.type !== 'CallExpression') continue
      if (call.callee.type !== 'Identifier' || call.callee.name !== 'definePage') continue

      const options = unwrap(call.arguments[0])
      if (options?.type !== 'ObjectExpression') return {}

      const meta = options.properties.find(
        (p: any) => p.type === 'ObjectProperty' && getKey(p) === 'meta'
      ) as any

      return meta ? (toLiteral(meta.value, file) as PageMeta) : {}
    }
  }

  return {}
}

function unwrap(node: any): any {
  while (node?.type === 'TSAsExpression' || node?.type === 'TSSatisfiesExpression') {
    node = node.expression
  }
  return node
}

function getKey(property: any): string | undefined {
  if (property.computed) return
  return property.key.type === 'Identifier' ? property.key.name : String(property.key.value)
}

function toLiteral(input: any, file: string): unknown {
  const node = unwrap(input)

  switch (node?.type) {
    case 'StringLiteral':
    case 'NumericLiteral':
    case 'BooleanLiteral':
      return node.value
    case 'NullLiteral':
      return null
    case 'TemplateLiteral':
      if (node.expressions.length === 0) return node.quasis[0].value.cooked
      break
    case 'UnaryExpression':
      if (node.operator === '-' && node.argument.type === 'NumericLiteral') {
        return -node.argument.value
      }
      break
    case 'ArrayExpression':
      return node.elements.map((element: any) => toLiteral(element, file))
    case 'ObjectExpression':
      return Object.fromEntries(
        node.properties.map((property: any) => {
          const key = property.type === 'ObjectProperty' ? getKey(property) : undefined
          if (key === undefined) {
            throw new Error(`[page-context] ${file}: definePage meta must use plain properties`)
          }
          return [key, toLiteral(property.value, file)]
        })
      )
  }

  throw new Error(`[page-context] ${file}: definePage meta must only contain literal values`)
}
