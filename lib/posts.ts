import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type Post = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  draft: boolean;
  minutes: number;
};

export function parsePost(slug: string, data: unknown, source: string): Post {
  const d = (data ?? {}) as Record<string, unknown>;
  const text = (key: string) => {
    const value = d[key];
    if (typeof value !== "string" || !value.trim()) throw new Error(`content/blog/${slug}.mdx: "${key}" is missing`);
    return value;
  };
  const date = text("date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error(`content/blog/${slug}.mdx: "date" must be YYYY-MM-DD`);
  }
  if (d.draft !== undefined && typeof d.draft !== "boolean") {
    throw new Error(`content/blog/${slug}.mdx: "draft" must be true or false`);
  }
  return {
    slug,
    title: text("title"),
    date,
    summary: text("summary"),
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    draft: d.draft === true,
    minutes: Math.ceil(source.replace(/^---[\s\S]*?\n---/, "").trim().split(/\s+/).length / 220),
  };
}

export function listPosts(posts: Post[], showDrafts: boolean) {
  return posts.filter((p) => showDrafts || !p.draft).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPosts() {
  const folder = path.join(process.cwd(), "content", "blog");
  const files = await readdir(folder);
  const posts = await Promise.all(
    files
      .filter((f) => f.endsWith(".mdx"))
      .map(async (f) => {
        const slug = f.slice(0, -4);
        const { frontmatter } = await import(`@/content/blog/${slug}.mdx`);
        return parsePost(slug, frontmatter, await readFile(path.join(folder, f), "utf8"));
      }),
  );
  return listPosts(posts, process.env.NODE_ENV === "development");
}

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
