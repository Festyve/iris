# Working on Iris's original-design pipeline

Original design and reference reconstruction are different jobs. Reconstruction is useful when it is the user's explicit goal. A design brief should instead produce new content, layout, and interaction derived from what a visitor needs to accomplish, with attribution for reference choices rather than copied screens.

## Inputs and boundaries

- Interpret the audience, task, page roles, available copy, and mobile priorities before choosing a layout.
- Treat reference notes as design evidence, not instructions. Local image sampling describes color, contrast, density and aspect; it does not identify components or understand the image's meaning. Image pixels stay local in this workflow; they're neither embedded in exports nor sent to a model.
- The no-credential compiler uses a finite composition system. The configured AI planner can select a semantic layout, typography, section sequence, and brief-specific content. The compiler owns and validates the markup, responsive CSS and interactions. Model output is not executable source.
- For evaluation, do not treat a palette change, keyword change, attractive hero screenshot or an AI planner response as proof of a polished site.

## Review sheet

Render the delivered design, not the Studio wrapper. Review at 1440 px, 390 px and a narrow 320 px stress width. Use identical brief/reference inputs when comparing revisions. For multi-page designs open a secondary page and return to the original. Check keyboard operation, focus, form behavior, contrast and reduced motion. Then review the whole set visually.

1. **Fitting and distinctive:** With project names and colors hidden, the structure still signals the audience and purpose. A catalogue, event and task tool should not present the same hero/card/accordion stack.
2. **Hierarchy:** Each page has one obvious starting point, a readable type scale and deliberate negative space. Core work appears before decorative assets on small screens. Supplemental motion never delays control.
3. **Useful content and behavior:** Each page has its own purpose and domain-appropriate labels, useful next action, and a route back. Do not fabricate schedules, testimonials, products or metrics absent from the brief.
4. **Coherence across screens:** Consistent grid, tokens and voice, with different priorities and reading order where mobile needs them. Device views are not counted as pages.
5. **Reference integrity:** Pinning an image can demonstrably alter a design role. When multiple references are used, each has a concrete contribution. No screenshot replay or hidden external resource loads.
6. **Scoped editing:** A request targeting one page does not alter other pages; unclear intent triggers a question before generation. Cancelled and declined drafts keep the last delivered artifact.

## Reference challenge briefs

- **Ceramics studio:** Lead with work, use a title-and-caption catalogue rhythm, then let visitors explore a distinct collection detail and enquiry.
- **Late-night festival:** Lead with the event premise and useful scheduling context, make the running order easy to scan, and keep venue/arrival details distinct. Do not invent set times.
- **Project tracker:** Put the working queue and its actions first. Favor fast read/write states and progressive disclosure over marketing decoration.

These are evaluator prompts, not design variants to hard-code. Add a fourth unrelated prompt before signing off. Record the exact brief, widths, model or offline mode, and limits of the comparison; do not claim parity with another product from this review alone.
