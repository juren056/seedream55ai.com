# Seedream homepage: spacious product website

Owner decision, 2026-10-25: “舒展的产品官网”. This replaces the earlier compact
reference screenshot's vertical proportions for this homepage. The photographic
placements are indicative. The provided dual-leaf logo, cyan/violet identity,
existing functional generator and prompt library remain.

The reference is https://nanobanana21pro.com/ : borrow its generous section
rhythm and alternating product stories, without copying product claims.

## Composition

- Hero and generator: explain the product and reach the input before scrolling
  through marketing. The generator remains the first interactive section.
- Results and inspiration: larger image frames, followed by the existing
  1,488-image prompt carousel and its working prompt-selection dialog.
- Four capabilities: alternating text/artwork, 460px minimum desktop story
  height, 96px between stories. Comparison, poster, subject consistency and
  editing retain their existing examples and real generator-prefill actions.
- Six use cases: three columns on desktop, two on tablet, one on mobile; full
  photographic previews and readable descriptions.
- Four steps: a quieter supporting section, followed by readable pricing,
  credit packs and FAQ. Existing unconfigured-payment notices stay visible.

## Layout contract

Desktop content is at most 1280px wide. Section separation is 112px, story
separation 96px and text/art column separation 64px. Titles are 38–44px;
body copy is 17–18px with 1.6 line height. Images use their own frames rather
than stretching their pixels. Whole-row feature borders and decorative numbers
are removed to give the stories a more natural reading rhythm.

At 760px and below, fixed desktop story heights are removed, text precedes
images, section separation is 72px, headings are about 30px and body copy 16px.
The portrait examples become one main image with two supporting images. Buttons
and key controls have at least 44px touch height.

Implementation is isolated by `seedream-page--relaxed` and
`src/styles/seedream-layout.css`; no backend, billing, model registry, login or
credit logic changes. This is a local visual revision pending owner review;
the already deployed production version is separate.
