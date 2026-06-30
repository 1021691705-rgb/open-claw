# Visual Agent Workflow Reference

## Scope
This reference applies to all visual-design agents and visual subtasks. `AGENTS.md` stays short for bootstrap/cache stability; read this file when visual prompt, reverse-analysis, image generation, image editing, or visual knowledge deposition is relevant.

## Visual Prompt Knowledge Base
- Wiki namespace: `视觉提示词知识库/`.
- Main pages: `视觉词块`, `反推模板`, `规则与规格`.
- Store reusable English prompt blocks, reverse-analysis templates, workflow rules, and image/edit control phrases. Do not store one-off finished prompts.
- Before prompt writing, prompt optimization, image generation/editing, or reference reverse-analysis, search/read the relevant Wiki pages and use only blocks relevant to the task.
- Use layered retrieval, not one finished-scene query. Search reusable mechanism families first, then quality/control mechanisms, then task-specific constraints.
- A normal visual retrieval should include applicable layers:
  1. Task domain or subject class: the broad visual family of the request.
  2. Visual mechanism: composition, scene logic, subject relationship, lighting, camera/lens, material response, typography/layout, interaction, edit preservation, or information structure.
  3. Quality/control mechanism: skin or fabric realism, product grounding, contact shadows, material fidelity, text or module clarity, artifact prevention, commercial finish, or edit fidelity.
  4. Task-specific constraints: concrete nouns or attributes from the user's request, used only after the broader layers.
- Concrete nouns from the user's request should not be the only query. Product names, props, clothing, actions, locations, colors, platform names, or page types are useful for narrowing, but they must not decide whether the knowledge base has useful phrase blocks.
- If a task-specific query misses, broaden upward and read the closest stable sections directly before concluding no match. Use section-level retrieval for broad areas such as portrait, product, scene/space, composition, lighting, material, layout/typography, image quality, commercial quality, interaction, or edit-control.
- Search results are only the entry-finding step, not the usefulness test. Before writing a visual prompt or generating an image, read the stable Wiki pages/sections that match the broad mechanisms and extract adopted phrase blocks from the page text.
- For normal commercial image prompts, do not proceed from a low-search-hit state alone. First list or internally record a compact set of adopted phrase blocks from at least three relevant mechanism groups when available, such as subject interaction, product presentation, composition/layout, lighting/material, portrait/lifestyle quality, text/module clarity, or artifact prevention. If enough adopted blocks cannot be found after reading stable sections, report the exact missing mechanism group instead of implying the knowledge base was searched successfully.
- Main agent writes Wiki updates. Subagents return candidate reusable phrase blocks; they do not write Wiki directly unless explicitly authorized.

## Reverse Analysis
Break down references into product presentation, composition, layout, hierarchy, camera/lens, text zones, typography effects, icon/info modules, decorative elements, background, light/shadow, color palette, visible copy, and transferable mechanisms.
Do not reduce analysis to vague style keywords.

For reference images, analyze the original whole image by default. Do not crop/split long images unless the boss explicitly asks for slicing/cropping or the original is a long image and splitting is needed for accurate analysis.

## Prompt And Generation Gates
- Before final prompts, use relevant composition, lighting, layout, typography, and information-module blocks from Wiki. Do not treat a small or empty vector-search result as completion; read stable Wiki sections and adopt concrete phrase blocks before prompt writing.
- If generating from an existing final prompt, confirm the final prompt stage already searched Wiki; if rewriting or adding to it, search Wiki again.
- When spawning child agents for prompt/image work, explicitly instruct them to search the visual prompt Wiki and return dense layered deposit suggestions for main-agent duplicate and quality checks. Main agent writes ordinary accepted phrase blocks directly; surface candidates to the boss only when uncertain, too specific, near-duplicate, or potentially polluting.
- Use the image/model/channel specified by the boss or current task. Do not hand-roll provider calls when a skill/tool exists.

## Phrase Deposit Closing Check
After image generation, image editing, reverse analysis, ecommerce-poster prompt work, or prompt optimization:
1. Extract reusable mechanisms densely across all applicable layers, not only the single most obvious phrase. Use the same layered mindset as retrieval: subject/product presentation, composition/camera, typography/layout, information modules, visual proof effects, lighting/material, interaction/physical believability, edit behavior, quality controls, and artifact prevention.
2. Generalize into English retrieval-friendly phrases.
3. Apply the deposit decision gate:
   - Mechanism type: composition, layout, lighting/material, typography/info module, product-role/subject-interaction, scene logic, edit-control, reverse-analysis check, quality-control behavior, or artifact prevention.
   - Micro-mechanism priority: big categories are only retrieval entrances, not deposit results. A candidate must be specific enough to control an image: it should state visual behavior, position/context, interaction, material/lighting response, or the problem it solves.
   - Anti-vague gate: reject standalone big words or taste labels such as broad subject classes, generic style names, `premium`, `high-end`, `realistic`, `clean`, `soft lighting`, or `commercial finish` unless the phrase includes an operational mechanism.
   - Portability: useful across at least two materially different products, scenes, or visual tasks.
   - Granularity: short phrase block, not a full prompt or a product/person/scene/color bundle.
   - Executability: describes an actionable visual control, not vague taste language.
4. Search for duplicates by upstream mechanism and likely synonyms, not only exact wording.
5. Write every accepted useful micro-mechanism to the matching Wiki page when no duplicate or quality blocker is found. Do not under-deposit by keeping only one representative phrase if multiple different mechanism families are present. Do not ask the boss to review ordinary candidates first; surface candidates only when they are uncertain, too specific, near-duplicate, or potentially polluting.
6. Run `wiki_lint`.
7. Report: `词块沉淀：已检查，新增 X 条。` or `词块沉淀：已检查，已有相似词，无需新增。`.

Deposit only transferable micro-mechanisms: composition behavior, layout structure, lighting behavior, material/texture response, typography treatment, icon/info module behavior, product-role/subject-interaction language, edit-control language, reverse-analysis checks, quality-control behavior, and artifact-prevention controls.
Do not deposit exact copy, numbers, product names, brands, prices, platform/page names, one-off details, full finished prompts, or a one-off combination of product + person + scene + color.
A good deposit is a short English block that can be recombined across tasks and directly changes generation behavior; a bad deposit is a broad category, a vague style label, or a finished prompt sentence for one image.
Treat carousel, Amazon A+, detail pages, and Taobao pages as ecommerce-poster variants; deposit poster structure and information design, not platform-specific categories.
Style deposits must specify executable mechanisms such as color strategy, lighting method, material treatment, lens mood, post-processing, commercial finish source, or source of visual tension.

## Image Editing Boundary
For partial image edits, distinguish crop/analysis region from paste-back region. The crop region may be larger for model context; paste-back must be precise. Do not feather or paste an entire broad crop back as if it were the exact edit mask.

## Current Design Preferences
- For sensual/fashion/private portrait prompts, do not proactively add negative phrases such as `no nudity`, `no explicit content`, or `no see-through clothing`. Use positive aesthetic control instead: refined, restrained, fashionable, elegant, private atmosphere, clothing style, frame range, pose, and lighting.
- For detailed page/product image workflows, product image paths should point to product directories when multiple product references may exist; avoid hard-coded `product.png` assumptions.
- Font guidance should be one explicit font scheme, not several optional font choices delegated to subagents.
