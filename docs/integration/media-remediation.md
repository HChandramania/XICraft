# Hero media issue and minimal replacement

## Issue and owner direction

On 6 December 2026 the owner confirmed that source/publication rights for the existing `hero-stadium.jpg` and `hero.mp4` are unverified. The owner instructed Phase5E to continue unrelated testing, preserve the hero layout/typography/colour/identity, identify a minimal original or licensed replacement, and exclude unverified media from production redistribution. Public accessibility and possession of a file do not establish publication rights.

## Proposed replacement and implementation

The minimal replacement is an original code-based football pitch: dark green/charcoal CSS lighting, simple striped field geometry and standard pitch markings in inline SVG. `components/layout/football-backdrop.tsx` contains the authored source, without third-party photographs, video, crests, fonts or media downloads. This retains the existing hero frame, title, copy, navigation, featured card, gradients and lime/green/charcoal palette. The same component supplies the existing soft inner-page glow. A future appropriately licensed image/video remains an alternative only after its exact source and permissions are recorded; it is unnecessary for the current supported journey.

The unverified image/video were moved from `frontend/public` to ignored `data/unapproved/phase5e-media/`, with absolute source/target workspace checks, no overwrite, and SHA256 equality before/after. This preserves the owner's originals locally while preventing public serving. Their intended tracked deletions are part of this phase, not an accidental loss of user work. No unverified content is copied into this document or the replacement.

The stopped frontend's generated `.next` directory was removed after resolving/checking its path inside the workspace, including stale optimized-image caches, before a clean production rebuild. Old image/video source paths, image-loader imports and `NEXT_PUBLIC_HERO_VIDEO_BASE` loading were removed from active consumers. The browser acceptance suite requires old public paths to return404 and the hero to render without image/video source elements; screenshots verify the retained layout at desktop/mobile/tablet sizes. Details/results are in the Phase5E report.

## Separate repository-publication prerequisite

Prior commits still contain the old binary media. Removing files from the current public directory does not erase Git history. The phase did not rewrite history or publish a repository. Before any public repository publication, the owner must either establish rights or explicitly authorize a sanitized repository/history publication process. Do not push the existing history as though this artifact exclusion resolved historical redistribution.

## Evidence and limitations

Local-only relocation hashes are recorded in ignored `tmp/phase5e/media-relocation.json`; the phase-start manifest permits verifying original bytes. Clean-build scans and HTTP/browser checks are reported separately from rights evidence. This remediation resolves inclusion/serving of these assets in the current production artifact; it does not clear historical replay, third-party football data, public repository history or other release gates.
