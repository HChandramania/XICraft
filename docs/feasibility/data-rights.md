# Data-rights verification

## Phase 5E review - 6 December 2026

Rechecked the existing [PitchAPI terms](https://pitchapi.dev/terms), still dated29 November2026; the provider-level decision below is unchanged. No new provider request, data grant, replay redistribution or source-data AI processing occurred. The ignored replay schema remains explicitly local-only; public packaging needs a separate recorded decision, and independent upstream evidence remains incomplete.

The owner confirmed the hero image/video rights unverified. Their public files/consumers and stale optimized cache were removed, originals retained ignored with matching hashes, and an original CSS/SVG backdrop substituted. See [media remediation](../integration/media-remediation.md) for the artifact exclusion and separate prior-Git-history publication issue. This does not certify public historical-data permission or authorize history rewriting/deployment.


## Current owner decision: PitchAPI approved primary (2026-12-05)

PitchAPI is the owner-approved primary provider for both live and historical match experiences. Provider-level usage permission is ESTABLISHED under [PitchAPI Terms of Use](https://pitchapi.dev/terms), version last updated 29 November 2026, verified 5 December 2026. The published grant covers commercial use, research, publishing, redistribution and derivative works without field-of-use limits or mandatory provider attribution. Independent third-party upstream rights verification has NOT been completed; that remains a separate residual uncertainty, not a reason to reopen provider selection or delay independent synthetic simulation.

Retain server-only credentials, ignored raw/local data, bounded requests, data minimization and immutable prefix-only snapshots with future-data leakage tests. Avoid unnecessary raw dataset redistribution and third-party crests, photos, editorial text or other copyrighted assets. Prefer minimized derived tactical summaries and engine-owned evidence for external AI; this preference does not certify independent upstream permissions or authorize sending raw payloads. Apify, Sportmonks and API-Football are inactive alternatives; no automatic fallback or renewed exhaustive provider search.

| Use / question | Current PitchAPI status | Separate residual / project policy |
|---|---|---|
| Primary live and historical provider | APPROVED by owner | Integration/coverage are technical acceptance work |
| Official API acquisition and local processing | Provider-level permission ESTABLISHED | Respect keys, quotas, plan access and rate limits |
| Public selected match facts, scores, lineups and statistics | Provider-level permission ESTABLISHED | Minimize displayed data; no independent upstream clearance claimed |
| Historical replay / derivative checkpoint bundles | Provider-level permission ESTABLISHED | Prefer minimal necessary checkpoint; no unnecessary full raw dataset redistribution |
| Research, derived features and tactical summaries | Provider-level permission ESTABLISHED | Label observations, derivations, assumptions and simulated outcomes |
| External AI use | No provider-level field-of-use restriction identified | Prefer minimized derived summaries; retain separate upstream uncertainty, privacy/security and evidence validation |
| Attribution | No mandatory PitchAPI attribution under cited terms | Third-party obligations, if applicable, remain separate |
| Crests/photos/editorial text/third-party assets | Not independently cleared | Avoid unless separately authorized |
| Independent upstream rights verification | NOT COMPLETED | Residual uncertainty; not a provider-selection or synthetic-development blocker |
| Played-filter discovery discrepancy | NON-BLOCKING issue requiring investigation | Prefer dedicated discovery where available; verify exact route and selected live snapshots |

Terms evidence: verified directly at https://pitchapi.dev/terms on2026-12-05, displayed version2026-11-29. “What you may do” establishes broad provider-level reuse; “Data” disclaims ownership of third-party competition data; “What we ask” retains access/rate-limit safeguards. No independent upstream agreements were inspected or verified. The owner approves selection based on these terms and the earlier successful API experiments. General publication/redistribution permission does not require the project to distribute raw data.

The observed date-list `status=played` discrepancy is a non-blocking provider issue requiring investigation; it does not overturn provider approval or establish that no live matches exist. Prefer the dedicated live discovery endpoint where available and appropriate, then validate selected matches through `GET /v1/matches/{id}/live`. The inspected [live reference](https://pitchapi.dev/docs/live) and [OpenAPI](https://pitchapi.dev/openapi.json) document the per-match snapshot, not a separate live-list discovery route. Confirm the dedicated discovery route/schema during integration rather than invent a path or claim it tested. Do not rely solely on the inconsistent date filter. Manual/on-demand refresh remains P0; no SSE, polling expansion or additional API requests implemented here.

The earlier matrices and Phase0B/0B.1 conclusions below are retained as dated research history. Their PitchAPI provisional/provider-permission/public-use-blocked conclusions are superseded by this owner decision. Restrictions for other sources remain unchanged. Ordinary release validation and any specific third-party restriction discovered later still apply; this update neither performs nor authorizes public deployment. No provider API call or external AI transfer occurred in this update.

## Historical research record

Inspection date: 2026-12-05 UTC. This is the project's operational permission gate, not a legal opinion. No assumption that factual scores, public accessibility or marketplace availability grants redistribution rights. No messages or registration submissions sent.

| Use | SofaScore-based Actors (1/2/3/5) | Flashscore option (5) | StatsBomb open data | Evidence / limitation |
|---|---|---|---|---|
| Actor/platform access | CONFIRMED PERMITTED, subject to account/Actor terms | CONFIRMED PERMITTED, subject to terms | NOT APPLICABLE | Authenticated read-only metadata GETs succeeded; candidate 4 access PENDING VERIFICATION (404) |
| Underlying extraction | RESTRICTED absent consent/established exception | RESTRICTED absent consent/exception | CONFIRMED PERMITTED for local noncommercial research/analysis under agreement | Access to Actor is separate from source permission |
| Local raw retention | PENDING VERIFICATION; no raw sports response acquired | PENDING VERIFICATION; none acquired | CONFIRMED PERMITTED for local research use; no external redistribution | Raw files remain ignored |
| Derived research feature retention | PENDING VERIFICATION | PENDING VERIFICATION | CONFIRMED PERMITTED for noncommercial research analysis; public app scope PENDING VERIFICATION | No calibrated or commercial-use claim |
| Public scores/statistics display | RESTRICTED absent additional rights | RESTRICTED absent additional rights | PENDING VERIFICATION for this public hiring-demo app | Publication of analysis differs from hosting data |
| Public lineup display | RESTRICTED absent additional rights | RESTRICTED absent additional rights | PENDING VERIFICATION for app; no raw roster publication approved | No blanket app-data licence established |
| Team crests/player photos | RESTRICTED without asset rights | RESTRICTED without asset rights | PENDING VERIFICATION; not collected | Dataset licence is not team/player-image licence |
| Raw data in public repository | RESTRICTED absent source permission | RESTRICTED absent source permission | RESTRICTED by agreement 1.2.1/7 | No raw data staged/tracked |
| Required attribution | PENDING VERIFICATION of licensed-use scope | PENDING VERIFICATION of licensed-use scope | CONFIRMED PERMITTED analysis requires StatsBomb credit and brand logo | README plus agreement 1.4; logo media-pack retrieval unresolved |
| Source content to external AI | PENDING VERIFICATION; blocked | PENDING VERIFICATION; blocked | PENDING VERIFICATION for derived summaries; raw third-party transfer restricted; blocked | No raw match data sent to an AI provider |

## Primary sources and inspection limits
- [Apify general terms](https://docs.apify.com/legal/general-terms-and-conditions), effective July 9, 2026: platform use and third-party services remain subject to applicable terms.
- [Actor terms](https://docs.apify.com/legal/actor-terms-and-conditions), especially 2.2 and 9: creator rules apply, and community Actors are not vetted for legal compliance. Creator access to inputs/outputs must be considered.
- [Zen README](https://apify.com/zen-studio/sofascore-scraper): its Data use section does not grant underlying-source rights.
- [Sofascore official terms](https://www.sofascore.com/de/terms-and-conditions), last update reported October 23, 2026; primary-domain indexed text exposed clauses 2.2/2.8/2.9. Direct web opens exposed only a page shell; direct local HTTP returned 403. No bypass attempted. Retain this retrieval limitation; reconfirm complete current terms with an authorized accessible copy before claiming legal clearance.
- [Flashscore official terms](https://www.flashscore.com/terms-of-use/), section 2.8-2.10: copyright/database reuse and scraping restrictions. Full relevant text accessible through web tool.
- [StatsBomb README](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/README.md): research/public analytic use and StatsBomb credit/logo.
- [StatsBomb agreement](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/LICENSE.pdf): five pages, footer last updated September 8, 2023. Downloaded locally for review; SHA-256 a5462e69aeb71a39268b760b110c5c2190a2e0cee3015ba976f66bd71f6c2bb4. Text extracted with pypdf 6.4.1; extraction has spacing/encoding defects, so ambiguous language is not broadened. Section 1.1 allows analysis/research, 1.2 restricts distributing data and commercial exploitation, 1.4 requires logo on published analysis, and 7 reserves rights. Local research is within the express research purpose; a public app, downloadable bundle or AI transfer is not automatically covered. Section 2.2 asks users to provide name/email via the resource centre; owner registration status is unknown. No registration performed on owner's behalf.
- [StatsBomb media pack](https://statsbomb.com/media-pack/): referenced by README, retrieval failed in the web tool; no unofficial logo substituted. Credit/logo and public hiring-demo scope must be resolved before publishing derived analysis/app.

No live source is approved for extraction or public deployment. StatsBomb is technically useful for local research; it is not approved for the intended public replay distribution or external AI processing. Obtain written scope covering these uses, or review a compatible source with owner approval. No waiver, legal exception or provider substitution inferred. Synthetic test data is authored in this repository and carries no claim of representing real matches.

## Owner clarification
The owner confirmed no additional written Sofascore/Flashscore/StatsBomb permission. The owner authorized investigating noncommercial hiring-demo coverage, limited factual display, derived summaries and Sportmonks/API-Football alternatives. No exception, new provider integration or public-data licence is implied by that research authorization.

## Limited facts, noncommercial analysis and derived summaries
Individual scorelines, match minutes and event facts are distinct from photos, logos, editorial text, proprietary analytic datasets and a provider's selected/verified database. The [US Copyright Office](https://www.copyright.gov/help/faq/faq-protect.html) distinguishes facts from protected expression; that is not a worldwide clearance for this application. The [EU Database Directive](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31996L0009), Articles 7-9, separately addresses database investment, repeated extraction, lawful users and possible research exceptions. Article 8 can protect insubstantial lawful-user extraction; Article 7(5) limits harmful repeated/systematic extraction. Eligibility, local implementation, contract effect and this app's jurisdiction have not been established. No blanket conclusion that every score display needs a licence, or that every small extraction is exempt, follows.

Operationally, limiting a page to a few scores reduces the amount displayed but does not establish permission for the automated extraction used to obtain it. Repeated live discovery and lineup/statistic ingestion is more than manually stating one independently obtained fact. User-authored tactical rules and engine outcomes differ from copying source event tables; simply renaming a proprietary metric or encoding it into a summary does not erase source-use restrictions. No independent fact-feed route was verified here.

For StatsBomb, the agreement's introductory research/analysis grant and allowance to share analytic conclusions support noncommercial research publication with credit/logo. Do not describe all derived analysis as prohibited. The separate prohibitions in 1.2.1 and 1.2.2 still distinguish raw data provision and commercial exploitation. A public sandbox exposing named rosters/events or downloadable checkpoint bundles is not plainly the same as publishing a short analytic conclusion. A hiring assignment with no fees is plausibly noncommercial, but career benefit/public redistribution is not addressed expressly. Public application/bundle clearance therefore remains PENDING VERIFICATION, not a definitive legal finding of illegality. A private research prototype and synthetic distributable fixtures are the current practical paths; neither substitutes for approved public live/replay P0.

### External AI boundary (proposed, not implemented)
Send no raw response, player table, event sequence, image, proprietary text or future result. Keep raw-source processing local. AI instruction interpretation can use the user's own plan/text and a project-authored allowed-action vocabulary without any provider facts. Result explanations can consume engine-owned metric references, rule traces and assumptions. Grounded diagnosis could use small, non-reconstructive derived summaries only after the source's analytic-publication/external-processing scope is established; removing names alone does not establish permission. For StatsBomb, the public-analysis grant is relevant but does not explicitly settle transfer of input data to a third-party LLM. No external AI request was made. A local model could avoid external transfer, but would not solve public-display rights and is only an alternative proposal.

### Additional rights matrix: investigated alternatives
| Use | Sportmonks | API-Football |
|---|---|---|
| Account/API access | PENDING VERIFICATION: no configured account/token tested | PENDING VERIFICATION: no account/token tested |
| Contracted API retrieval | CONFIRMED PERMITTED in documented subscribed scope; actual account scope pending | CONFIRMED PERMITTED in documented account scope; actual coverage pending |
| Raw/derived internal retention | PENDING VERIFICATION: Article 6 vs support-page conflict | PENDING VERIFICATION: intended app use stated, retention scope not explicitly established |
| Public score/stat/lineup display | PENDING VERIFICATION: support endorses display but terms need reconciliation | PENDING VERIFICATION: app use endorsed but publication licence disclaimed |
| Raw public-repository/feed redistribution | RESTRICTED absent consent | PENDING VERIFICATION; raw-data resale RESTRICTED; free redistribution is not expressly granted |
| Crests/player images | RESTRICTED without third-party asset rights | RESTRICTED without required third-party asset rights |
| Attribution obligation | PENDING VERIFICATION for approved display scope | PENDING VERIFICATION for approved display scope |
| External AI summaries | PENDING VERIFICATION | PENDING VERIFICATION |

See [alternative-providers.md](alternative-providers.md) for exact clauses, conflicting official statements and smallest free experiments. No communication was sent to providers. Proposed clarification should specify one-domain noncommercial hiring demo, selected score/lineup/stat display, bounded cache retention, offline replay bundle, derived research findings and third-party LLM processing separately.

## Phase 0B.1 update: PitchAPI (2026-12-05)
Earlier provider findings above remain the Phase 0B record. The statement that no live source was approved for extraction is superseded only for the owner's bounded PitchAPI official-API research experiment; it does not clear public deployment or authorize previously blocked scraping. Ten no-retry GETs completed under published Free access after owner configured a key. No extra written upstream permission obtained.

[PitchAPI terms](https://pitchapi.dev/terms), last updated 29 November 2026, grant use/publication/redistribution/derivatives with no mandatory credit and no Free-plan exclusion. The Data paragraph reserves third-party competition ownership; upstream source identity/authority is not demonstrated. [About](https://pitchapi.dev/about) says it compiles competition event feeds, without naming those feeds or agreements. Public legal entity/operator identity was not established from the inspected pages. No inference that a permissive reseller statement establishes every third-party right.

| Intended use | PitchAPI provider-level published permission | Upstream/public release status |
|---|---|---|
| Read official Free API within quota | CONFIRMED PERMITTED; ten GETs actually returned 200 | Bounded owner-authorized research complete; no more requests in this experiment |
| Local raw/derived research retention | CONFIRMED PERMITTED by general reuse grant, to extent provider controls rights | Raw stays ignored; underlying authority PENDING VERIFICATION |
| Public hiring-demo scores/statistics/lineups | CONFIRMED PERMITTED at provider level, no noncommercial-only restriction | PENDING VERIFICATION of upstream authority and exact public scope |
| Historical replay bundle from covered data | CONFIRMED PERMITTED at provider level through redistribution/derivative scope | PENDING VERIFICATION upstream; no bundle committed or approved replacement fixture |
| Derived tactical/statistical summaries | CONFIRMED PERMITTED at provider level | PENDING VERIFICATION upstream/processing scope; not a calibration licence |
| External AI processing | PENDING VERIFICATION of exact upstream scope; broadly consistent with provider's unrestricted-use grant | No raw data sent; only a proposed minimized-summary boundary |
| Attribution | NOT APPLICABLE as mandatory provider condition; credit may be voluntary | Third-party requirements PENDING VERIFICATION |
| Crests/player images/trademarks | PENDING VERIFICATION; not cleared by generic data permission | Not fetched or approved |
| Competing raw API/proxy | RESTRICTED by get-key page fair-use wording; shorter Terms wording differs | Reconcile before proposing raw public downloads; not our intended API product |

[Get-key page](https://pitchapi.dev/get-api-key) and [pricing](https://pitchapi.dev/pricing) conflict in places over Free access back to 2021 vs current/previous seasons; conservative access rule is current/previous. Current season 2026 sample worked. No older archive/paywall request made. Source catalogue/service existence is verified; advertised entitlement across every endpoint/season is not.

A small derived summary could meet AI grounding needs without sending raw events or player tables, but summarization does not manufacture upstream permission. User-authored tactical interpretation remains independent of source data. Keep provider-cache fetched_at separate from independently known source-updated time. See [recovery report](phase0b1-provider-recovery.md) for actual observations, limits, hashes and pending public gate. No provider messages sent; no waiver or legal exception assumed.

Secondary contingency rights notes: [SportAPI terms](https://sportapi.ai/terms), sections 4/6, allow own applications/analysis but restrict competing raw feeds and describe public-source acquisition. Provider named Semalt LLC; upstream authority still pending. Advertised post-match lineup timing is insufficient for our live player editor. [football-data.org pricing](https://www.football-data.org/pricing) has delayed Free scores and paid lineups; no legal or API clearance inferred from the free price. Neither secondary was called or integrated.


## Phase 2 local integration and packaging status — 5 December 2026

PitchAPI remains approved primary. Provider-level broad use/derivative permission and independent upstream uncertainty remain separate. No upstream verification, paid subscription, copyrighted asset download, external AI transmission, public deployment or raw redistribution occurred in Phase 2. The public provider-data deployment gate remains intact.

Selected local historical checkpoint: Universitario–Sport Huancayo, PitchAPI m_1zqjaw, end_of_FirstHalf. A minimized replay-bundle-v1 includes identities, prefix-derived score/player/statistical evidence, starting formations, neutral model policy, provenance, assumptions and integrity hash. No source images, ratings, unnecessary raw responses or actual future continuation are included. The bundle and actual provider-derived API examples are retained only under ignored data/unapproved paths, labelled local-only; no real replay dataset was added to tracked/staged source. Public redistribution/hosting of that bundle still requires gate review. Clean checkout reports replay unavailable until an appropriately permitted bundle is installed; synthetic demos are visibly separate.

Local preparation reuses previously retained Phase 0B.1 evidence and makes no provider call. Future-data mutation tests operate on fictional schema-compatible fixtures; the retained real-source validator and production local preparation were also executed separately. Phase 2 authenticated requests are separately bounded and accounted in the [implementation report](../backend/phase2-report.md). Source-level permission does not establish upstream provenance or empirical forecast validity.


## Phase 4 implemented external-AI boundary - 5 December 2026

Only exact independently authored server-demo checkpoints and validated simulations from those checkpoints are eligible for Gemini. Arbitrary client-authored synthetic labels do not establish eligibility. All PitchAPI live/historical evidence and derived results use local deterministic summaries; there is no runtime permission-override flag. No source raw records, player tables, source names, provenance strings or actual future continuation are sent. Local responses preserve provenance. The provider-level grant remains distinct from unresolved upstream/external-processing permissions. No public provider-data deployment or paid access was authorized. See [AI API reference](../backend/ai-api-reference.md) and [Phase 4 report](../backend/phase4-report.md). Gemini free-service data handling includes possible improvement/human review, so only independently authored nonsensitive synthetic evidence qualifies. No authenticated LLM requests were made when credentials were absent.


## Groq migration - 6 December 2026

Groq replaces Gemini under the latest owner instruction; prior Gemini-specific policy notes are historical. Exact independently authored demo evidence remains the only externally eligible class. Groq default inference non-retention has reliability/abuse exceptions and optional zero-data-retention settings; it does not establish upstream football-data permission. All provider-backed and arbitrary client-authored evidence still uses deterministic local summaries. See the current [AI provider verification](../backend/ai-api-reference.md). No new paid expenditure or data-publication authority follows.


## Final live activation - owner confirmation, 6 December 2026

The project owner explicitly confirms that PitchAPI permits public display and use of its football data for XICraft's non-commercial Dream11 assignment demonstration. This owner confirmation satisfies the project public-live activation gate for this stated use; it is not independent legal verification or a claim that upstream rights were independently audited. Enable PITCHAPI_ENABLED=true and PITCHAPI_PUBLIC_USE_CONFIRMED=true with the key supplied only through backend environment. Historical replay/data redistribution, original hero assets and external AI processing permissions are not expanded. Existing live evidence continues to use deterministic advisory fallback; Groq remains restricted to authorized synthetic evidence.
