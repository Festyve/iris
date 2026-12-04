# Iris Original in Figma

1. Install the repo’s dependencies with Node 22 or newer and run `node build.mjs`.
2. In Figma Design, use **Plugins → Development → Import plugin from manifest…** and choose the root `manifest.json`.
3. Run Iris and leave **Build workflow** on **Original**. Pick **Device type** (Desktop + mobile, Desktop, or Mobile) and **Pages** (1–3). The default is one semantic page at two device sizes.
4. Optionally choose up to eight local PNG, JPEG, or WebP references. Enter a brief and choose **Build**. A named Figma section holds the page frames, with desktop and mobile variants paired when chosen.
5. To revise copy, select **Edit page** and enter e.g. `Change headline to Find a clear horizon` or `Set CTA to Plan a visit`, then choose **Apply**. Only that semantic page changes, across its requested devices. Figma layers can also be edited directly. Use **New** to start a separate design.

Original does not need a session key, API, or model. Its offline composer is deterministic and covers a bounded set of layout/diagram families. It does not make a functioning website, understand all briefs, or offer general natural-language edits. Frames contain native text, rectangles, ellipses, and where applicable vectors; desktop and mobile use separate arrangements, not a scalable image or Figma auto-layout components.

Palette, structure and detail draw from different reference images. Local selections are considered first; bundled vault stats fill gaps. Visual extraction is limited to colour, contrast, density and aspect. It does not infer semantics, reconstruct screenshot layouts or copy source pixels into these frames. The Versions description retains the chosen source names and how they were used. The shared vault index includes PNG site captures and cached traits for bundled Pinterest/X/user JPEG and WebP images. The cache contains no source pixels, and its metadata is ignored if the corresponding file changes. To regenerate it after changing those assets, install Pillow in a dev environment and run `node scripts/index-figma-vault.mjs` (optional `PYTHON` selects that interpreter).

Explicit **Vault template** and the website library remain separate from Original. Connected workflows may require the local Iris server as before.

## Verification

From the root:

```sh
node build.mjs
node --test tests/figma-original.test.cjs
node --test tests/browser/figma-plugin-original.test.cjs
```

The browser test needs Playwright Chromium installed, or set `IRIS_CHROMIUM` to a compatible Chromium binary. It exercises the actual generated iframe offline with local reference files. The renderer test drives the Figma host API through a mock and checks the native node types, document readback, and reopening. These checks do not replace a live Figma run.
