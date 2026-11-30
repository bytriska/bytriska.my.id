import type { VariantProps } from 'tailwind-variants'
import { tv } from 'tailwind-variants'

export const tabsVariants = tv({
  slots: {
    root: 'cn-tabs group/tabs flex data-[orientation=horizontal]:flex-col',
    list: [
      'cn-tabs-list relative inline-flex w-fit items-center justify-center',
      'group-data-[orientation=horizontal]/tabs:h-8',
      'group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col',
    ],
    trigger: [
      'cn-tabs-trigger relative z-[1] inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap transition-all',
      'disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
      'group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start',
    ],
    indicator: [
      'cn-tabs-indicator absolute transition-[translate,width,height] duration-200',

      // size + position
      'group-data-[orientation=horizontal]/tabs:left-0 group-data-[orientation=horizontal]/tabs:w-(--reka-tabs-indicator-size) group-data-[orientation=horizontal]/tabs:translate-x-(--reka-tabs-indicator-position)',
      'group-data-[orientation=vertical]/tabs:top-0 group-data-[orientation=vertical]/tabs:h-(--reka-tabs-indicator-size) group-data-[orientation=vertical]/tabs:translate-y-(--reka-tabs-indicator-position)',

      // default variant
      'group-data-[variant=default]/tabs:group-data-[orientation=horizontal]/tabs:top-1/2 group-data-[variant=default]/tabs:group-data-[orientation=horizontal]/tabs:-translate-y-1/2 group-data-[variant=default]/tabs:group-data-[orientation=horizontal]/tabs:h-(--reka-tabs-indicator-thickness)',
      'group-data-[variant=default]/tabs:group-data-[orientation=vertical]/tabs:left-1/2 group-data-[variant=default]/tabs:group-data-[orientation=vertical]/tabs:-translate-x-1/2 group-data-[variant=default]/tabs:group-data-[orientation=vertical]/tabs:w-(--reka-tabs-indicator-thickness)',

      // line variant
      'group-data-[variant=line]/tabs:group-data-[orientation=horizontal]/tabs:bottom-[-1.5px] group-data-[variant=line]/tabs:group-data-[orientation=horizontal]/tabs:h-0.5',
      'group-data-[variant=line]/tabs:group-data-[orientation=vertical]/tabs:right-[-1px] group-data-[variant=line]/tabs:group-data-[orientation=vertical]/tabs:w-0.5',
    ],
    content: 'cn-tabs-content flex-1 outline-none',
  },
})

export interface TabsVariantsProps extends VariantProps<typeof tabsVariants> {}
