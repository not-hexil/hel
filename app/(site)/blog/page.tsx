import type { Metadata } from "next";
import Link from "next/link";
import { Raccoon } from "@/components/heist/raccoon";
import { PostList, PostMeta } from "@/components/post-list";
import { getPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Technical posts by helix on kernels, Rust, Wayland, machine learning and building things.",
};

export default async function Blog() {
  const [latest, ...older] = await getPosts();
  return (
    <div className="blog wrap">
      <header>
        <h1>Lab notes</h1>
        <p className="lede">More grounded, technical notes, instead of <a href="https://not-hexil.github.io/cartographier-le-chaos/">my other blog</a> where the pen runs wild and free.</p>
      </header>
      <section className="latest">
        <Raccoon pose="peek" />
        {latest ? (
          <>
            <h2><Link href={`/blog/${latest.slug}/`}>{latest.title}</Link></h2>
            <div>
              <p className="lead">{latest.summary}</p>
              {latest.tags.length > 0 && <p className="tags">{latest.tags.join(", ")}</p>}
              <PostMeta post={latest} />
            </div>
          </>
        ) : (
          <PostList posts={[]} />
        )}
      </section>
      {older.length > 0 && (
        <section>
          <h2 className="visually-hidden">Older posts</h2>
          <PostList posts={older} />
        </section>
      )}
    </div>
  );
}
