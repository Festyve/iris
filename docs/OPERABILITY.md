# Iris operability checks

Three surfaces share the local Iris checkout. A successful build on one does not prove the others work.

| Surface | Entry point | What should work without provider credentials |
| --- | --- | --- |
| Iris editable-board app | Local server root, `http://localhost:4739/` | Open editable canvas, guided and automatic board composition, supported local edits, and board export. For tests of authenticated local routes, use the Browser link the server prints. |
| Browser Studio | `http://localhost:4739/studio/` | Import a local vault snapshot, select references, generate one or more pages, preview device sizes, clarify and approve a scoped change, restore a version, and download offline HTML. |
| Figma development plugin | Import this repo's `manifest.json` in Figma Desktop | Offline Original and Build End-to-End, editable frames, one or more pages, and selected-page headline/CTA changes within the supported grammar. Native installation and readback are checked separately from panel smoke tests. |

## Keep these checks separate

1. **Local application checks:** Boot from a clean checkout and run the app without provider credentials. It should not silently use a hosted model. Confirm the browser can reload local work and the exported HTML opens offline.
2. **Configured provider checks:** The private server link unlocks the provider controls. A configured API key is not proof that credentials, provider quota or a model work. Gemini must be selected explicitly before the app sends a brief and selected textual reference fields. Guide Me edits stay local. Treat application configuration, a mocked HTTP response, and a live provider result as distinct forms of evidence.
3. **Figma host checks:** Test the built plugin iframe and its native node messages first, then import the manifest into a disposable Figma Design file. Build one page on both device targets, check native editability, change a selected page, and close/reopen the plugin. Confirm legacy reconstruction explicitly rather than mistaking it for Original.
4. **Optional services:** Verify the local archive and each sponsor integration separately. Missing credentials or a missing optional runtime should preserve the local design workflows; an unavailable service should explain how to recover rather than show a false success. See [the integration map](INTEGRATIONS.md).

No test uses real provider credentials or uploads a private design unless it is explicitly run as a live test.
