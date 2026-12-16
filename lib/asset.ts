const prefix = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (src: string, base = prefix) => (/^\/(?!\/)/.test(src) ? base + src : src);
