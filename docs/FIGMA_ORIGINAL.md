# Iris Original in Figma

1. Install the repo’s dependencies with Node 22 or newer and run `node build.mjs`.
2. In Figma Design, use **Plugins → Development → Import plugin from manifest…** and choose the root `manifest.json`.
3. Run Iris and leave **Build workflow** on **Original**. Pick **Device type** (Desktop + mobile, Desktop, or Mobile) and **Pages** (1–3). The default is one semantic page at two device sizes.
4. Optionally choose up to eight local PNG, JPEG, or WebP references. Enter a brief and choose **Build**. A named Figma section holds the page frames, with desktop and mobile variants paired when chosen.
5. To revise copy, select **Edit page** and enter e.g. `Change headline to Find a clear horizon` or `Set CTA to Plan a visit`, then choose **Apply**. Only that semantic page changes, across its requested devices. Figma layers can also be edited directly. Use **New** to start a separate design.

Original does not need a session key, API, or model. Its offline composer is deterministic and covers a bounded set of layout/diagram families. It does not make a functioning website, understand all briefs, or offer general natural-language edits. Frames contain native text, rectangles, ellipses, and where applicable vectors; desktop and mobile use separate arrangements, not a scalable image or Figma auto-layout components.

Palette, structure and detail draw from different reference images. Local selections are considered first; bundled vault stats fill gaps. Visual extraction is limited to colour, contrast, density and aspect. It does not infer semantics, reconstruct screenshot layouts or copy source pixels into these frames. The Versions description retains the chosen source names and how they were used. The shared vault index includes PNG site captures and cached traits for bundled Pinterest/X/user JPEG and WebP images. The cache contains no source pixels, and its metadata is ignored if the corresponding file changes. To regenerate it after changing those assets, install Pillow in a dev environment and run `node scripts/index-figma-vault.mjs` (optional `PYTHON` selects that interpreter).

**Vault template** is separate from Original. Choose from its suggestions, type the template label, or explicitly request a supported capture by name (for example, `recreate vercel`). **Surprise me** remains the random option. **Build end-to-end** also works offline by default in Figma, using the Original composer and the same device and page controls. Enable **Use the optional local service** to use the connected planner instead. The full website library and **Guide me** use the local Iris server and its session key; local planning does not need model credentials. A bare legacy Browser tab can choose **Build end-to-end** without a key; the private launch link still opens the connected workflow. Speech and provider-backed behavior require their respective integrations.

## Verification

From the root:

```sh
node build.mjs
node --test tests/figma-original.test.cjs
node --test tests/browser/figma-plugin-original.test.cjs
```

The browser test needs Playwright Chromium installed, or set `IRIS_CHROMIUM` to a compatible Chromium binary. It exercises the actual generated iframe offline with local reference files. The renderer test drives the Figma host API through a mock and checks the native node types, document readback, and reopening. These checks do not replace a live Figma run.
