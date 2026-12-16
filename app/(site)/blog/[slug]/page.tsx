import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostMeta } from "@/components/post-list";
import { getPosts } from "@/lib/posts";

export const dynamicParams = false;

const NO_POSTS = "none";

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: NO_POSTS }];
}

type Props = { params: Promise<{ slug: string }> };

async function findPost({ params }: Props) {
  const { slug } = await params;
  return (await getPosts()).find((p) => p.slug === slug);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const post = await findPost(props);
  return post ? { title: post.title, description: post.summary } : {};
}

export default async function PostPage(props: Props) {
  const post = await findPost(props);
  if (!post) notFound();
  const { default: Content } = await import(`@/content/blog/${post.slug}.mdx`);
  return (
    <article className="post wrap">
      <div className="wire" aria-hidden="true" />
      <header>
        <h1>{post.title}</h1>
        <div>
          <PostMeta post={post} />
          {post.tags.length > 0 && <p className="tags">{post.tags.join(", ")}</p>}
        </div>
        <p className="lede">{post.summary}</p>
      </header>
      <div className="prose">
        <Content />
      </div>
      <p className="back"><Link href="/blog/">All posts</Link></p>
    </article>
  );
}
