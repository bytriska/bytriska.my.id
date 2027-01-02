export interface MarkdownFrontmatter {
  title: string
  description: string
  layout: string
  [key: string]: unknown
}

export interface MarkdownHeading {
  level: number;
  title: string;
  slug: string;
  link: string;
  children: MarkdownHeading[];
}
