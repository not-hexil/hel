# hel

My personal website: a hand-drawn machine that comes apart as you scroll, a blog, and a small low-poly game about the people I am made of. You play the raccoon.

Built with Next.js, React and Three.js, and exported as plain files to GitHub Pages.

## Run it

You need Node.js 22.18 or later and pnpm.

```sh
pnpm install
pnpm dev      # http://localhost:3000
pnpm test
pnpm lint
pnpm build    # plain files in out/
```

Every push to `main` publishes the site.

## Find your way

| Where | What |
|---|---|
| `app/` | Pages, styles and design tokens |
| `components/heist/` | The machine on the home page |
| `components/mosaic/` | The game at `/mosaic/`, one file per person in `pranks/` |
| `content/blog/` | Posts in MDX; `draft: true` keeps one off the published site |
| `lib/` | The 3D stage, the cast, saved progress and other logic |

## Docs

- [Technical guide](docs/technical-guide.md): how it works, and how to make your own
- [Design](docs/design.md): the visual rules

## Licence and credits

The code is [MIT](LICENSE). Artwork, models and music have their own terms: see the credits for the [raccoons](assets/raccoon/CREDITS.md), [models](assets/models/CREDITS.md) and [music](assets/audio/CREDITS.md).
