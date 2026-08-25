import { defineConfig } from 'vite';

// `base: './'` makes every emitted asset reference relative to
// dist/index.html itself, rather than the domain root. That means this
// build works unmodified whether it's hosted at:
//   https://example.com/                (root)
//   https://example.com/games/neon-dash/ (subpath - our actual target)
//   file://.../dist/index.html           (even opened directly, offline)
//
// If this project ever needs a *fixed* known subpath instead (e.g. for
// a portal that requires absolute asset URLs), change this to the
// literal path: base: '/games/neon-dash/'. Relative is preferred here
// since it needs no coordination with however the final host serves it.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
