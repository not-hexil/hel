import Link from "next/link";
import { formatDate, type Post } from "@/lib/posts";
import { Doodle } from "./doodle";

export const PostMeta = ({ post }: { post: Post }) => (
  <p className="meta">
    <time dateTime={post.date}>{formatDate(post.date)}</time>
    <span>{post.minutes} min read</span>
    {post.draft && <span>Draft, hidden from the published site</span>}
  </p>
);

export function PostList({ posts }: { posts: Post[] }) {
  if (!posts.length) {
    return (
      <div className="empty">
        <Doodle name="pencil" size={72} />
        <p>
          Nothing is published yet. The first post is being edited. Until then, my{" "}
          <a href="https://not-hexil.github.io/cartographier-le-chaos/">personal blog</a> is open.
        </p>
      </div>
    );
  }
  return (
    <ul className="posts">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link href={`/blog/${p.slug}/`}>
            <h3>{p.title}</h3>
            <p>{p.summary}</p>
            <PostMeta post={p} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
