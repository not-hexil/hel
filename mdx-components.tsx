import type { MDXComponents } from "mdx/types";
import { asset } from "@/lib/asset";

export function useMDXComponents(): MDXComponents {
  return {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    img: ({ src, ...rest }) => <img {...rest} src={typeof src === "string" ? asset(src) : src} />,
  };
}
