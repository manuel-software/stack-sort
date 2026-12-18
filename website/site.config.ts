// Per-repo settings. Everything else in website/ is the shared template from
// docs template (templates/docs-fumadocs in the pipeline repo); keep repo-specific values here.
export const site = {
  name: "push_swap",
  repo: "mlrcbsousa/push_swap",
  branch: "main",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "push_swap",
  description: "Sort a list of integers with two stacks and eleven moves, in as few moves as possible. A C program with a radix sort for large inputs, tested by a replaying checker, and visualised in the browser through WebAssembly.",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "/push_swap",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs)
  demo: true,
  portfolio: "https://manuel.software/projects/push_swap",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://mlrcbsousa.github.io/push_swap",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "push_swap: 500 numbers sorted on two stacks, drawn as bars",
};
