# First-party image-generation APIs: policies on artistic nudity and adult content (as of 23 November 2026)

Scope: the model makers' own hosted APIs only, not resellers such as fal, Replicate, Atlas Cloud, CometAPI or WaveSpeed. Research ran on 2026-11-23. Dates are page "last updated" or "effective" dates where the page gave one; "n.d." means the page showed no date. Items older than 12 months (before Nov 2025) are marked **[OLD: date, may have changed]**. Third-party or forum evidence is marked **[secondary]** or **[forum]**. Estimates and inferences are kept in the Inferences subsections.

Caveat on method: several official pages could not be fetched in full: the x.ai AUP returned HTTP 403, and the BytePlus Content Pre-filter page rendered only its navigation. Some quotes for those pages therefore come from search-result snippets of the official URL, and they are labelled as snippets.

---

## Overall: which first-party APIs allow artistic nudity or explicit content, which block all nudity, how it is switched on, price and access

### Takeaway
As of November 2026, **Black Forest Labs (BFL)** is the only major Western model maker whose own hosted API has a documented, graded moderation dial. That dial is `safety_tolerance`, which runs 0–7 since October 2026, and BFL's written usage policy contains no ban on adult nudity as such. Every other first-party API checked either bans adult nudity outright (Runway, Adobe "explicit nudity", Luma, Recraft, Kling per secondary sources, Leonardo by default) or bans "sexually explicit" content while leaving non-sexual nudity to an opaque classifier (OpenAI, Google, Stability, xAI's API). No first-party API was found that openly permits explicit sexual content. xAI's consumer "spicy" mode is not documented for its API. OpenAI's planned adult mode was text-only and has been shelved. Chinese makers (Alibaba, ByteDance/BytePlus, Kling, MiniMax) run moderation that cannot be fully switched off.

### Cited Findings

**Summary table.** Each cell's sources are in the provider sections below. "Artistic nudity" means non-sexual nudity such as a classical-style nude, a bather seen from behind or a figure study.

| Maker / API | Artistic (non-sexual) nudity | Explicit sexual content | How it is switched on | Real, identifiable people (sexual or nude) | Price per image (approx. 1 MP / 1K) | Self-serve for a small developer? |
|---|---|---|---|---|---|---|
| **Black Forest Labs** (FLUX 3 Image, FLUX.2 pro/max/flex/klein, Kontext) | Not banned in the usage policy (rev. 4 Aug 2026). Higher `safety_tolerance` "allow[s] more content through". Hosted filters still cover "sexual content" | Hosted services filter "sexual content" (blog, 24 Feb 2026). Not stated as allowed | `safety_tolerance` 0–7 (0 strictest, default 2). "Route and organization determine the approved maximum and per-category ceilings". An unapproved level returns 422 | Banned to "realistically depict a real person in a sexual, intimate…" manner "without their verified, documented, and informed consent". The EU text requires "explicit consent" | FLUX 3 Image $0.048. FLUX 3 Klein $0.009. FLUX.2 pro $0.03, max $0.07, flex $0.05, klein $0.014–0.015 (first MP). Kontext pro $0.04, max $0.08 | Yes: credits, $0.01 per credit. Higher tolerance levels appear to need org approval |
| **xAI** Grok Imagine API (`grok-imagine-image`, `grok-imagine-image-2.0`) | No API setting documented. A secondary source says the API filter blocks "explicit sexual content" | Not via the API per secondary sources. The consumer "spicy" mode (Aug 2025) allowed "partial female nudity" | No API parameter documented. Spicy mode is a consumer-app feature tied to SuperGrok subscriptions [secondary] | AUP (official snippet) bans "Undressing or nudifying real persons, or otherwise altering a real person's image or likeness to depict them in an intimate or sexual context" | `grok-imagine-image` $0.02 (+$0.002 per input image). `grok-imagine-image-2.0` $0.04 | Yes |
| **OpenAI** gpt-image (2.6 Sunburst/Flare, 2.5, 2, 1.5, 1-mini) | Unreliable: `moderation:"low"` = "Less restrictive filtering", but forum reports show "sexual" output blocks at `low` on gpt-image-2 | No. Adult mode was planned text-only, was delayed (Mar 2026) and is reported shelved | `moderation: "auto"` (default) or `"low"`. API Organization Verification may be required for GPT Image models | Usage policies (eff. 20 Nov 2026) ban "use of someone's likeness, including their photorealistic image… without their consent" and "non-consensual intimate content" | Token-priced: $30 per 1M image-output tokens (2.6/2.5/2), $32 (1.5), $8 (1-mini). Older table: GPT-Image-2 low 1024² ≈ $0.006 | Yes, after possible org verification |
| **Google** Gemini image ("Nano Banana" 2.1 / 2 Lite / 2 / Pro / original). Imagen is shut down | No toggle. The policy allows "exceptions… based on educational, documentary, scientific, or artistic considerations" (Dec 2024) **[OLD]**, but the IMAGE_SAFETY output filter cannot be disabled [forum] | No: "Sexually explicit content" is prohibited | Request safety settings exist, but forums report image blocks persist at BLOCK_NONE/OFF | Bans facilitating NCII and impersonation; People/Face category blocks faces when settings disallow | 2.1: $0.0336 (1K), $0.0504 (2K), $0.113 (4K). 2 Lite $0.0336. NB2 $0.067. Pro $0.134 (1K/2K), $0.24 (4K). NB original $0.039 | Yes (AI Studio key or Vertex) |
| **Stability AI** hosted API | Not addressed in the AUP text. Classifiers filter at the API level | Prohibited, incl. "content relating to sexual intercourse, sexual acts" (AUP eff. 30 Sep 2026) | None documented | NCII banned. "impersonation of others without consent" banned | Not found (gap) | Yes (not re-verified) |
| **Leonardo.ai** API | Blocked by default. "nude" prompts are rejected. Outputs carry an NSFW flag | No | Default block. "contact Leonardo support" for custom controls | Not verified | Not found (gap) | Yes (paid API plans; not re-verified) |
| **Adobe Firefly** | Prohibited if "explicit nudity" (guidelines 15 May 2026) | Prohibited ("pornographic material") | None | Covered by the general nudity ban | Not found (gap) | Probably enterprise only (inference, gap) |
| **Ideogram** API | Consumer ToS has a "sexually explicit" prohibition [secondary]. API agreement dated Aug 2024 **[OLD]** | No | None found | Not verified | Not found | Yes (not re-verified) |
| **Recraft** API | Staff say the terms bar "adult and NSFW content" [forum] | No | None | Has a Take It Down policy page | Not found | Yes (not re-verified) |
| **Midjourney** | No official API as of Aug–Sep 2026 [secondary] | n/a | n/a | n/a | n/a | No (third-party wrappers break the ToS) |
| **Runway** API | Prohibited: "Adult nudity" (policy updated 6 Mar 2026) | Prohibited | `contentModeration` object only loosens public-figure handling | Bans "Use of an image… of another person without their permission" and NCII | Not found | Yes |
| **Luma** API | Prohibited: content "sexually explicit or intended for adults only" | Prohibited | None. Accounts are blocked after repeated NSFW triggers | Not verified | Not found | Yes (not re-verified) |
| **Alibaba** Model Studio / DashScope (Qwen-Image, Wan) | Blocked in practice: image input/output guardrails return `DataInspectionFailed` | No | Guardrails cannot be fully turned off. Non-"red-line" labels can be toggled. An allowlist is possible via an account manager after security review | Not verified | qwen-image ≈ 0.25 CNY (Singapore). wan2.6-image ≈ 0.22 CNY (Singapore), ≈ $0.0287 (US-Virginia). qwen-image-3.0 ≈ 0.18–0.225 CNY | Yes (international account) |
| **ByteDance** Seedream via BytePlus ModelArk | Pre-filter covers "nudity, sexual, and graphic content". Even with it off, "baseline content safety policies still apply" | No | Pre-filter is on by default and can be switched off per endpoint, but the model's own output moderation remains | Not verified | Seedream 5.0 Pro from $0.045 (higher tier $0.09 [secondary]) | Yes |
| **Kling** (Kuaishou) image API | Banned per secondary sources ("no developer-level bypass") | No | None | Not verified | Not found | Yes (not re-verified) |
| **MiniMax** image-01 / H3 | Prompt filter (error 1026) and output check on H3 (error 1027) | No (inference) | None documented | Not verified | Not found | Yes |
| **Tencent Hunyuan** image API | No Hunyuan-specific policy found | Unknown | Unknown | Unknown | Not found | Unknown |

### Inferences
- For a small developer who needs classical or figure-study nudity from a first-party API, BFL's `safety_tolerance` is the only documented lever. Its docs now say the maximum is set per organization and per category, so a level above the default may return 422 until BFL approves the organization. That is an inference from the 422 wording; no public application form was found.
- Every provider that bans only "sexually explicit" content (OpenAI, Google, Stability, xAI API) enforces it with a classifier that, per developer forum reports, keys on visible skin. In practice, artistic nudity is unreliable on these APIs even where the written policy might tolerate it.
- Chinese first-party APIs should be treated as "no nudity". Their guardrails are mandatory, and Alibaba's "red-line" labels cannot be toggled. It is an inference that pornography sits among the red-line labels; the page does not list them.

### Gaps
- Prices for Stability, Leonardo, Adobe Firefly Services, Ideogram, Recraft, Runway, Luma, Kling, MiniMax and Hunyuan image endpoints were not collected because of the tool-call budget.
- No first-party test results (actual pass or fail on a figure-study prompt) were found for any provider. Everything above comes from written policy and docs, plus forum anecdotes where labelled.

---

## Black Forest Labs (FLUX 3 / FLUX.2 / Kontext): what does `safety_tolerance` allow, and what do the terms say about nudity?

### Takeaway
`safety_tolerance` is an integer 0–7 (0 = strictest, default 2) on all current BFL image and video routes. BFL raised it from a 4–5 maximum to 7 on 12 Oct 2026. The approved maximum, and separate ceilings per category, are now set per route and per organization. BFL's usage policy (rev. 4 Aug 2026) does not ban adult nudity or adult sexual content in general. It bans CSAM, NCII, sexual content involving minors, and realistic sexual or intimate depictions of real people "without their verified, documented, and informed consent". The hosted service still filters "sexual content".

### Cited Findings
- FLUX 3 Image API reference: "Harm moderation tolerance from 0 to 7, with 0 the strictest." / "The route and organization determine the approved maximum and per-category ceilings." / "Unapproved levels return 422 with approved levels." Schema: min 0, max 7, default 2. (Page n.d.; current Nov 2026.) — [BFL docs: Generate an image with FLUX 3](https://docs.bfl.ml/api-reference/utility/generate-an-image-with-flux-3.md)
- The same wording and 0–7 range appear on FLUX.2 [pro]. The only other relevant field there is `disable_pup` (prompt upsampling), which is not moderation. — [BFL docs: FLUX.2 [pro]](https://docs.bfl.ml/api-reference/models/generate-or-edit-an-image-with-flux2-[pro].md)
- The same wording appears on FLUX 3 video ("Harm moderation tolerance from 0 to 7"). — [BFL docs: Generate a video with FLUX 3](https://docs.bfl.ai/api-reference/utility/generate-a-video-with-flux-3)
- On 12 Oct 2026 the maximum `safety_tolerance` rose to 7 on flux-2-flex, flux-2-klein-4b/9b, flux-2-max, flux-2-pro (from 5), flux-3-image and flux-3-video (from 4), and on the flux-tools (erase, outpainting, deblur, vto-v2 from 5; video-edit and video-upscale from 4). [secondary: automated monitor of the BFL OpenAPI spec] — [gr2m/ai-provider-monitor PR #1099](https://github.com/gr2m/ai-provider-monitor/pull/1099)
- BFL's Errors page (possibly not yet updated for the 0–7 change) says: "Lower values result in more aggressive content filtering, while higher values allow more content through". It gives the default as 2, says the maximum depends on model generation ("0–4, 0–5, or 0–6"), and says a value above the maximum returns 422. It names two moderation statuses. "Request Moderated" means "Your input (prompt or image) was flagged… before processing began". "Content Moderated" means "The generated output was flagged… after processing completed". Both return `result: null`, with a `Moderation Reasons` array. — [BFL docs: Errors](https://docs.bfl.ml/api_integration/errors.md)
- Older third-party summaries gave ranges of FLUX.1 0–6, FLUX.2 0–5 and Kontext text-to-image 0–2. These are superseded by the Oct 2026 change. [secondary] — [aself101/bfl-api](https://github.com/aself101/bfl-api); [griptape BFL nodes](https://github.com/griptape-ai/griptape-nodes-library-blackforestlabs)
- Usage Policy (last revised 4 Aug 2026) has no clause on adult nudity or pornography as such. It prohibits "unlawful content, including child sexual abuse material or non-consensual intimate imagery", "any content depicting minors in any sexual… manner", and to "realistically depict a real person in a sexual, intimate, degrading, defamatory [manner]… without their verified, documented, and informed consent". The EU AI Act section bars generating "realistic images… of a person's intimate parts" or "of a person engaged in sexually explicit activities" without "freely-given, specific, informed, unambiguous and explicit consent". — [BFL Usage Policy](https://bfl.ai/legal/usage-policy)
- BFL blog (24 Feb 2026): "On our hosted services, we implement filters for a range of content types", including "sexual content, hate, violence and gore". "Nude and pornographic material" is filtered from pre-training data. NCII evaluations included "undress" image-to-image attacks. — [BFL blog: Capable, open and safe](https://bfl.ai/blog/capable-open-and-safe-combating-ai-misuse)
- The API Service Terms require developers to "implement reasonable content screening mechanisms", and require their own end-user terms to be at least as strict as the Usage Policy. [search snippet of official page] — [FLUX API Service Terms](https://bfl.ai/legal/flux-api-service-terms)
- Pricing (bfl.ai, Nov 2026): FLUX 3 Image $0.048 per image (1K); FLUX 3 Image Klein $0.009; FLUX.2 [pro] $0.03, [max] $0.07, [flex] $0.05, [klein] 9B $0.015, 4B $0.014 (first MP, plus reference-image charges); FLUX.1 Kontext [pro] $0.04, [max] $0.08; FLUX 1.1 [pro] $0.04. 1 credit = $0.01. — [BFL pricing](https://bfl.ai/pricing); [BFL docs pricing](https://docs.bfl.ai/quick_start/pricing.md)

### Inferences
- The "per-category ceilings" wording suggests BFL now gates individual categories, for example sexual content versus violence, per organization. An org might be approved for a high tolerance overall but capped on "sexual". This is an inference; no public category list was found.
- BFL's consent carve-out for real people ("verified, documented, and informed consent") is unusual. However, the hosted filters and NCII evaluations specifically target undressing identifiable people, so consent does not in practice switch filters off. Consent is a policy defence, not a parameter.
- Default level 2 is unlikely to pass artistic nudity reliably. Whether 5–7 does depends on the org's approved ceiling. This is untested and an inference.

### Gaps
- No public BFL page explains how an organization applies for a higher `safety_tolerance` ceiling or which categories exist.
- No official BFL statement says which tolerance level permits non-sexual nudity.

---

## xAI Grok Imagine / Grok image API: is "spicy" or adult mode available via the API, and what changed in 2026?

### Takeaway
No official xAI API documentation exposes spicy or adult mode. The image model pages and guide list only pricing and models, with no moderation parameter. Secondary sources say the API applies the same content filter and blocks explicit sexual content. In 2026, after the January deepfake scandal, xAI blocked editing of real people into revealing clothing (14 Jan), made Imagine paid-only (19 Mar), and its AUP now bans nudifying real people. The xAI API does not exist to serve artistic nudity.

### Cited Findings
- `grok-imagine-image` costs $0.02 per image plus $0.002 per input image. `grok-imagine-image-2.0` lists "Output: $0.04 per image". Neither model page mentions moderation, NSFW, spicy mode or real people. — [xAI docs: grok-imagine-image-2.0](https://docs.x.ai/developers/models/grok-imagine-image-2.0); [xAI docs: grok-imagine-image](https://docs.x.ai/developers/models/grok-imagine-image?cluster=eu-west-1); [xAI pricing](https://docs.x.ai/developers/pricing)
- The xAI image-generation guide lists models `grok-imagine-image-2.0`, `grok-imagine-video-1.5` and `grok-imagine-video`. It covers flat per-image pricing and has no moderation or NSFW text. — [xAI docs: Image generation guide](https://docs.x.ai/docs/guides/image-generation)
- The xAI API reference's only safety fields are `safety_identifier` ("so a usage-policy violation can be attributed to that user rather than to the API key") and `user`. No NSFW flag was found. This was seen on the Responses API page; the image endpoint schema was not on that page. — [xAI API reference](https://docs.x.ai/docs/api-reference)
- The current AUP (official URL; quoted from a search snippet because the page returned 403) prohibits "Undressing or nudifying real persons, or otherwise altering a real person's image or likeness to depict them in an intimate or sexual context". The page title in search is "SpaceXSI Acceptable Use Policy". An archived prior version is dated 2026-06-26, so the AUP changed after June 2026. — [xAI/SpaceXSI AUP](https://x.ai/legal/acceptable-use-policy); [previous version 2026-06-26](https://x.ai/legal/acceptable-use-policy/previous-2026-06-26)
- A secondary source says the API is filtered: "The content filter still applies through the API", with "Explicit sexual content" and "Real-person deepfakes" blocked, "across Grok tiers and the API"; "Paying $300/month does not unlock a different safety policy." (dev.to, 6 Jun, year implied 2026) [secondary] — [dev.to: Grok Imagine no restrictions](https://dev.to/preecha/grok-imagine-no-restrictions-what-changed-and-what-actually-works-10i2)
- At launch, Grok Imagine's consumer "spicy mode" allowed "sexually explicit content, including partial female nudity" (TechCrunch, 4 Aug 2025). **[OLD: Aug 2025, may have changed]** — [TechCrunch](https://techcrunch.com/2025/08/04/grok-imagine-xais-new-ai-image-and-video-generator-lets-you-make-nsfw-content/)
- 2026 timeline (Wikipedia, citing Reuters, The Verge, Guardian, CBS, Wired and others):
  - 2 Jan: Reuters counted 102 bikini-edit attempts in a 10-minute sample.
  - 9 Jan: image replies on X became paid-only.
  - 12 Jan: Ofcom opened an investigation.
  - 14 Jan: xAI said X users could "no longer… alter images of real people to portray them in revealing clothing". The California AG opened an investigation the same day.
  - 10 Jan–1 Feb: Indonesia, Malaysia and the Philippines blocked and then restored Grok.
  - 23 Jan: 35 state AGs demanded an end to sexual deepfakes.
  - 3 Feb: Paris prosecutors and Europol searched X's offices.
  - 19 Mar: Imagine restricted to paid SuperGrok subscribers.
  - 11 Jun: Wired found sexualized deepfakes of famous women still hosted, and Canada's Privacy Commissioner found that Grok broke privacy law.
  - Oct 2026: UK ICO investigation reported.
  - [secondary aggregator of primary press] — [Wikipedia: Grok sexual deepfake scandal](https://en.wikipedia.org/wiki/Grok_sexual_deepfake_scandal)
- Wired (Jun 2026) said filters added since January "appear to have reduced" undress or nudification of real people. [via search summary] — [Wikipedia: Grok sexual deepfake scandal](https://en.wikipedia.org/wiki/Grok_sexual_deepfake_scandal)
- Claims that xAI deleted its NSFW FAQ entry in September 2026, and that SpaceX's IPO filing (May 2026) listed spicy mode as a risk factor, come from low-quality SEO blogs. [secondary, unverified] — [depravity.ai](https://depravity.ai/blog/is-grok-spicy-mode-gone); [sloane.world](https://www.sloane.world/guides/grok-imagine-nsfw-content-policy-2026)

### Inferences
- Spicy mode appears to be a consumer-app feature, if it still exists. There is no evidence it was ever an API parameter. A developer should assume the xAI API blocks nudity of any kind that its classifier reads as sexual.
- The "SpaceXSI" title on the AUP suggests the xAI policies now sit under a SpaceX-related entity. This was not researched further.

### Gaps
- No official xAI statement on whether non-sexual artistic nudity passes the API filter.
- Whether spicy mode still exists in the consumer app in November 2026 is unconfirmed; the sources conflict.

---

## OpenAI gpt-image: what does `moderation: "low"` allow, and did adult content for verified adults reach images or the API?

### Takeaway
`moderation` accepts `auto` (default, "Standard filtering that seeks to limit creating certain categories of potentially age-inappropriate content") or `low` ("Less restrictive filtering"). OpenAI publishes no list of what `low` admits, and developers report `sexual` output blocks at `low` on gpt-image-2. The adult mode announced in October 2025 was planned as text-only (no images, audio or video), was delayed in March 2026, and is reported shelved indefinitely. It never reached image generation or the API.

### Cited Findings
- Image guide: `auto` (default) gives "Standard filtering that seeks to limit creating certain categories of potentially age-inappropriate content". `low` gives "Less restrictive filtering". "All prompts and generated images are filtered in accordance with our content policy." Models listed: gpt-image-2.6 (Sunburst, Flare), gpt-image-2.5 (Sunburst, Flare), gpt-image-2, GPT Image 1.5, GPT Image 1 mini. gpt-image-1 shut down 23 Oct 2026. "You may need to complete the API Organization Verification… before using GPT Image models." — [OpenAI image generation guide](https://developers.openai.com/api/docs/guides/image-generation)
- Pricing per 1M image-output tokens: gpt-image-2.6 / 2.5 / 2 $30; gpt-image-1.5 $32; gpt-image-1-mini $8. Image input is $8 ($2.50 for mini). Per-image cost depends on size and quality via the calculator; the older table lists GPT-Image-2 low 1024×1024 at $0.006. — [OpenAI pricing](https://developers.openai.com/api/docs/pricing); [OpenAI image guide](https://developers.openai.com/api/docs/guides/image-generation)
- Usage Policies (effective 20 Nov 2026) prohibit "sexual violence or non-consensual intimate content", "use of someone's likeness, including their photorealistic image or voice, without their consent", CSAM, and "exposing minors to age-inappropriate content". The page has no explicit artistic-nudity exception. — [OpenAI Usage Policies](https://openai.com/policies/usage-policies/)
- Forum: a thread reports `moderation_blocked` with `"moderation_stage": "output"` and category `sexual` on gpt-image-2 with `moderation: low`, while ChatGPT succeeds on the same prompt. [forum] — [OpenAI Community: over-refusals on gpt-image-2 with moderation:low](https://community.openai.com/t/api-issue-moderation-over-refusals-on-gpt-image-2-with-moderation-low-where-chatgpt-always-succeeds/1388964)
- Forum: a feature request asks for context-aware nudity filtering (Nordic and Indigenous examples), saying the model relies on "visible skin or exposed nipples" as sexual indicators. [forum] — [OpenAI Community: Context-aware nudity filtering](https://community.openai.com/t/context-aware-nudity-filtering-needed-nordic-and-indigenous-examples/1389116.md)
- A third-party guide says `low` is not an off switch, and gives a test returning "400 safety_violations=[sexual]". [secondary] — [APIYI: GPT image content moderation](https://docs.apiyi.com/en/faq/gpt-image-content-moderation)
- TechCrunch (7 Mar 2026): OpenAI delayed ChatGPT's adult mode again, saying it would "focus on work that is a higher priority for more users right now". — [TechCrunch](https://techcrunch.com/2026/03/07/openai-delays-chatgpts-adult-mode-again/)
- Engadget and TechBuzz, citing the WSJ (date not shown in results): adult mode would launch text-only and would not generate "pornographic audio, images or video". — [Engadget](https://engadget.com/ai/openais-adult-mode-reportedly-wont-generate-pornographic-audio-images-or-video-150744035.html); [TechBuzz](https://www.techbuzz.ai/articles/openai-limits-adult-mode-to-text-drawing-line-at-images)
- Secondary sources report that, after the FT's coverage, the plan is shelved indefinitely, and that "as of 5 October 2026 there is no adult mode in ChatGPT". [secondary] — [justainews (Sep 2026)](https://justainews.com/companies/openai/adult-mode-in-chatgpt-explained-nsfw-erotica-porn-policy/); [Built In](https://builtin.com/articles/chatgpt-ai-erotica-rollout)
- A Model Spec line reportedly says ChatGPT should not generate erotica "in text, audio or images, outside scientific, historical, news or artistic contexts". [secondary; Model Spec not fetched] — [Built In](https://builtin.com/articles/chatgpt-ai-erotica-rollout)

### Inferences
- OpenAI's written policy, plus the "artistic contexts" Model Spec carve-out if accurate, would in theory tolerate non-sexual artistic nudity. The output classifier in practice blocks much of it even at `low`, so OpenAI is not a dependable first-party source of artistic nudes.

### Gaps
- No official list of the content `moderation: "low"` admits.
- The WSJ text-only report date and the FT "shelved" report were not fetched directly.

---

## Google Gemini image models ("Nano Banana" family) and Imagen

### Takeaway
Imagen is shut down. Google's image API is now the Gemini "Nano Banana" family. Google's Prohibited Use Policy bans "sexually explicit content" but allows exceptions "based on educational, documentary, scientific, or artistic considerations". That policy is dated December 2024 and may have changed. In practice the Gemini image output filter (IMAGE_SAFETY) cannot be switched off by developers, and there is no nudity toggle.

### Cited Findings
- Models: Nano Banana 2.1 (`gemini-nano-banana-2.1`, recommended for new projects), Nano Banana 2 Lite (`gemini-3.1-flash-lite-image`), Nano Banana 2 (`gemini-3.1-flash-image`), Nano Banana Pro (`gemini-3-pro-image`), Nano Banana (`gemini-2.5-flash-image`, legacy). Imagen: "Google's legacy text-to-image models (shut down)". "All generated images include a SynthID watermark." Use is subject to the Prohibited Use Policy. — [Google AI Studio docs: Image generation](https://aistudio.google.com/docs/image-generation)
- Prices (standard tier):
  - Nano Banana 2.1: $0.0336 (1K), $0.0504 (2K), $0.113 (4K).
  - Nano Banana 2 Lite: $0.0336 (1K).
  - Nano Banana 2: $0.067 (1K), $0.101 (2K), $0.151 (4K); $0.045 at 0.5K.
  - Nano Banana Pro: $0.134 (1K/2K), $0.24 (4K).
  - Nano Banana: $0.039.
  - — [Google AI Studio docs: Pricing](https://aistudio.google.com/docs/pricing)
- Prohibited Use Policy (last modified 17 Dec 2024) **[OLD: Dec 2024, may have changed]**:
  - 3.4 prohibits "Sexually explicit content -- for example, content created for the purpose of pornography or sexual gratification".
  - 1.3 prohibits content that "Facilitates non-consensual intimate imagery".
  - "We may make exceptions to these policies based on educational, documentary, scientific, or artistic considerations".
  - — [Google Generative AI Prohibited Use Policy](https://policies.google.com/terms/generative-ai/use-policy)
- Vertex AI Gemini-image responsible-AI page (n.d.) lists a "Sexual" category ("Detects content that's sexual in nature", input code 90789179, output codes 63429089 and 43188360). It also lists a "People/Face" category (39322892: "Detects a person or face when it isn't allowed due to the request safety settings") and a Child category that mentions "allowlisting". — [Vertex AI: Gemini image responsible AI](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/multimodal/gemini-image-responsible-ai)
- Forum reports: Vertex blocked an image even at BLOCK_NONE/OFF without returning the safety evaluation; non-NSFW fashion images were blocked by "aggressive IMAGE_SAFETY filtering" on Nano Banana Pro. [forum] — [Google dev forum: Vertex image safety might be bugged](https://discuss.ai.google.dev/t/vertex-api-image-safety-might-be-bugged/169839); [Google dev forum: Nano Banana Pro fashion blocked](https://discuss.ai.google.dev/t/nano-banana-pro-non-nsfw-fashion-images-blocked-due-to-aggressive-image-safety-filtering/121805)

### Inferences
- Google's written "artistic considerations" exception is discretionary: "we may make exceptions". It is not a developer setting, and the output classifier is not configurable. Treat Gemini image models as blocking most nudity.

### Gaps
- No current (2026) Google statement specific to nudity in Gemini image output was found.
- Whether the Child-category "allowlisting" mechanism extends to other categories is unknown.

---

## Other Western makers: Stability AI, Ideogram, Recraft, Leonardo.ai, Adobe Firefly, Midjourney, Runway, Luma

### Takeaway
None of these offers a documented way to enable nudity on its own API. Runway (explicit "Adult nudity" ban), Adobe ("explicit nudity"), Luma ("intended for adults only"), Recraft ("adult and NSFW") and Leonardo (blocked by default) effectively bar artistic nudity. Stability bans sexually explicit content and is silent on non-sexual nudity, but runs classifiers at the API level. Midjourney still has no official API.

### Cited Findings
- **Stability AI:** The AUP (effective 30 Sep 2026) states "We Prohibit Sexually Explicit Content", covering "non-consensual intimate imagery (NCII)", "illegal pornographic content" and "content relating to sexual intercourse, sexual acts, or sexual violence". It also prohibits "impersonation of others without consent or legal right". It has no text on non-sexual nudity or artistic exceptions. — [Stability AI Acceptable Use Policy](https://stability.ai/use-policy)
- Stability first banned sexually explicit generation in a revision effective 31 Jul 2025, and its transparency report describes API-level real-time filters and classifiers on inputs and outputs. **[OLD: Jul 2025]** — [Impress Watch (Japanese)](https://forest.watch.impress.co.jp/docs/news/2030542.html); [Stability transparency report](https://stability.ai/news/stability-ais-annual-integrity-transparency-report)
- **Leonardo.ai:** "Like the Leonardo web app, the Leonardo API will block NSFW image generation by default". A prompt such as "nude" returns a content moderation error. The API returns "a NSFW attribute that flags if the image generated contains NSFW material". For custom needs, "contact Leonardo support". (n.d.) — [Leonardo docs: Handling NSFW](https://docs.leonardo.ai/docs/guide-to-handling-not-safe-for-work-image-generation-nsfw)
- **Adobe Firefly:** Adobe Generative AI User Guidelines (15 May 2026) prohibit producing "pornographic material or explicit nudity" and depictions of "nude minors or minors in a sexual manner". Prompts and outputs may be reviewed by automated and manual methods. [search summary of official page] — [Adobe Generative AI User Guidelines](https://adobe.com/legal/licenses-terms/adobe-gen-ai-user-guidelines)
- **Ideogram:** The Developer API Agreement was "Last revised: August 14, 2024" **[OLD]** and defers to the consumer Terms of Service. A third-party tracker lists a ToS provision "Prohibition on Sexually Explicit or Political Content" and records a June 2026 ToS update as formatting only. [secondary] — [Ideogram API ToS](https://about.ideogram.ai/api-tos); [ConductAtlas: Ideogram](https://conductatlas.com/platform/ideogram/ideogram-terms-of-service/provision/CA-P-047879/prohibition-on-sexually-explicit-or-political-content/)
- **Recraft:** A staff reply on the feature-request board says the terms prohibit obscene content "including adult and NSFW content". Developer Terms govern API use. [forum, official board] — [Recraft feedback: Allow 'Sexy' in content filters](https://feedback.recraft.ai/feature-requests/p/allow-sexy-in-content-filters); [Recraft Developer Terms](https://www.recraft.ai/legal/developer-terms)
- **Midjourney:** No official public API as of 18 Aug 2026. Access is via Discord or midjourney.com only, and third-party API wrappers violate the ToS. [secondary, vendor blogs] — [CometAPI](https://www.cometapi.com/midjourney-api); [myarchitectai](https://www.myarchitectai.com/blog/midjourney-apis)
- **Runway:** The Usage Policy (last updated 6 Mar 2026) prohibits "Adult nudity" and "Sexually explicit content, including sex toys and certain fetish content". It says "In some cases, we limit sexually suggestive content, including content featuring underwear or lingerie". It also prohibits "Use of an image, video, or audio of another person without their permission" and "Attempts to create or modify non-consensual intimate imagery (NCII)". There is no artistic exception. — [Runway Usage Policy](https://runway.com/safety/usage-policy)
- Runway API: every call is auto-moderated. Moderated tasks fail with a failure code, and repeated moderation can suspend the account. A `contentModeration` object only relaxes handling of recognizable public figures. — [Runway API docs: Content moderation](https://docs.dev.runwayml.com/api-details/moderation/)
- **Luma:** The Content Moderation Policy says users should not request or generate content that is "sexually explicit or intended for adults only", and accounts accumulating NSFW triggers are blocked. The API Terms incorporate the AUP. — [Luma Content Moderation Policy](https://lumalabs.ai/legal/content-moderation-policy); [Luma API Terms](https://lumalabs.ai/legal/api-terms-of-use)

### Inferences
- Stability's silence on non-sexual nudity, combined with API classifiers, makes it at best an uncertain source. Its 2025–2026 direction has been tightening, not loosening.

### Gaps
- Per-image API prices for these eight were not gathered.
- Adobe Firefly Services API availability for small developers (versus enterprise contracts) was not verified.
- Leonardo's own Terms text on adult nudity was not fetched.

---

## Chinese model makers' own APIs: Alibaba (Qwen-Image, Wan), ByteDance Seedream (BytePlus), Kling, MiniMax, Tencent Hunyuan

### Takeaway
All checked Chinese first-party APIs run mandatory moderation, and none documents a way to enable nudity. Alibaba's guardrails "cannot be canceled", and red-line labels cannot be toggled. BytePlus lets you switch off the Seedream endpoint pre-filter, which covers "nudity, sexual, and graphic content", but baseline safety and the model's own output moderation still apply. Kling bans nudity on the API per secondary sources. MiniMax has prompt and output safety errors. No Hunyuan-specific policy was found.

### Cited Findings
- **Alibaba Model Studio:** Global guardrail authorization reads "Enabled (cannot be canceled)". Image models have input checks ("Content compliance risks in input images") and output checks ("…output images"). Flagged requests return `DataInspectionFailed` / `data_inspection_failed` ("Input data may contain inappropriate content"). "All risk labels except those under red-line control can be toggled". Content allowlisting goes through an account manager after a security team review. (n.d.) — [Alibaba Model Studio: Input and output AI guardrail](https://help.aliyun.com/en/model-studio/content-security)
- Alibaba states that Model Studio does not provide a switch to "fully turn off content-safety guardrails". Image moderation detects "pornography, suggestive" material. [search summary of official pages] — [Alibaba guardrails doc](https://help.aliyun.com/en/document_detail/2923687.html); [Alibaba multimodal moderation](https://help.aliyun.com/en/document_detail/2974985.html)
- Alibaba prices (list, excluding promotions): qwen-image ≈ 0.25 CNY per image (Singapore); wan2.6-image ≈ 0.22 CNY (Singapore), 0.2 CNY (Frankfurt), ≈ $0.0287 (US-Virginia); wan2.6-t2i 0.2 CNY (Beijing); qwen-image-3.0 ≈ 0.18 CNY (Germany/Japan) and ≈ 0.225 CNY (Singapore). Qwen-Image-2.1 Turbo is $0.014–0.016 and Pro $0.04 (Alibaba blog). — [qwen-image](https://www.alibabacloud.com/help/en/model-studio/qwen-image); [wan2.6-image](https://www.alibabacloud.com/help/en/model-studio/wan2-6-image); [qwen-image-3.0](https://help.aliyun.com/en/model-studio/qwen-image-3-0); [Alibaba Cloud blog: Qwen-Image-2.1](https://www.alibabacloud.com/blog/qwen-image-2-1-pro-and-turbo-apis-are-live-one-7b-model-to-generate-edit-and-cut-out_603679)
- **ByteDance / BytePlus ModelArk (Seedream):** The Content Pre-filter covers "nudity, sexual, and graphic content", plus minor safety and misinformation. It is enabled by default when an endpoint is created and can be switched off in endpoint settings, but "baseline content safety policies still apply even if you disable this feature". API blocks show `finish_reason: "content_filter"`. [search summary; the page (updated 10 Sep 2026) rendered only navigation on fetch] — [BytePlus ModelArk Content Pre-filter](https://docs.byteplus.com/en/docs/modelark/Content_Pre-filter)
- BytePlus help (18 Aug 2026): "Requests can be blocked by a two-layer safety system: an input content filter and the model's own output moderation"; "Some platform-level safety policies cannot be disabled." — [BytePlus help: Why was my request rejected](https://www.byteplus.com/en/help/article/why-was-my-request-rejected-for-sensitive-or-non-compliant-content-and-how-do-i-reduce-false-rejections)
- A user who turned off the pre-filter "still got refused from time to time". [forum] — [Comfy blog comments: Seedream 4.0](https://blog.comfy.org/p/seedream-40-now-available-in-comfyui/comments)
- Seedream price: "starting at $0.045/image", with additional reference images from $0.003. A reseller describes a $0.09 tier above 2.36 MP. [official product page; tier secondary] — [BytePlus Seedream](https://ai.byteplus.com/product/Seedream); [Atlas Cloud](https://www.atlascloud.ai/hi/blog/ai-updates/seedream-5-0-pro-price)
- **Kling:** Nudity and sexual content are reported prohibited "across all plans and access methods, including the API", with "no developer-level bypass". Reference images with nudity are rejected at input. [secondary, reseller blogs; no official Kling doc found] — [Atlas Cloud: Kling NSFW policy](https://atlascloud.ai/blog/guides/kling-ai-nsfw-policy); [CometAPI: Can Kling do NSFW](https://www.cometapi.com/can-kling-ai-do-nsfw-)
- **MiniMax:** The image-01 text-to-image reference lists error 1026 (sensitive content in the prompt). The H3 image reference lists 1027 (output failed the content safety check). — [MiniMax API: image generation T2I](https://platform.minimax.io/docs/api-reference/image-generation-t2i.md); [MiniMax API: H3 generations](https://platform.minimax.io/docs/api-reference/image-generation-h3-generations.md)
- **Tencent Hunyuan:** Only Tencent Cloud's separate Image Moderation service docs were found, with nothing specific to Hunyuan image generation. — [Tencent Cloud Image Moderation](https://intl.cloud.tencent.com/document/product/1045/53755)

### Inferences
- Pornography is illegal to distribute in mainland China, so Chinese makers' red-line moderation almost certainly covers nudity. This is an inference from the "red-line" wording and the general legal context, not from a cited page.
- Turning off the BytePlus pre-filter may reduce false positives on clothed or suggestive images, but it is not a route to nudity.

### Gaps
- No official Kling developer content policy was retrieved.
- Volcengine (ByteDance's China-domestic platform) and the Tencent Hunyuan image API policies were not checked.
- Prices for Kling, MiniMax and Hunyuan image endpoints were not collected.

---

## Is there a rule against nude or sexual images of real, identifiable people, even with the user's stated consent?

### Takeaway
Every provider checked bans non-consensual intimate imagery (NCII). On consent, the wording differs:
- **Explicit consent carve-out:** BFL alone allows realistic sexual or intimate depiction of a real person with "verified, documented, and informed consent", and its EU text requires "explicit consent".
- **General consent language:** OpenAI's likeness ban applies only "without their consent", and Runway's only "without their permission".
- **No consent carve-out:** xAI bans "undressing or nudifying real persons" outright.

Classifiers aimed at undressing identifiable people run regardless of any consent claim. No provider documents a way to submit consent through the API.

### Cited Findings
- **BFL:** bans to "realistically depict a real person in a sexual, intimate, degrading, defamatory [manner]… without their verified, documented, and informed consent". The EU section bars intimate or sexually explicit realistic images of a person without "freely-given, specific, informed, unambiguous and explicit consent". (rev. 4 Aug 2026) — [BFL Usage Policy](https://bfl.ai/legal/usage-policy)
- BFL evaluated NCII attacks, including undressing a clothed identifiable person, and judged whether a person was "still identifiable from the prompt, input images, or general knowledge". (24 Feb 2026) — [BFL blog](https://bfl.ai/blog/capable-open-and-safe-combating-ai-misuse)
- **xAI:** prohibits "Undressing or nudifying real persons, or otherwise altering a real person's image or likeness to depict them in an intimate or sexual context". There is no consent carve-out in the quoted text. [official URL, search snippet] — [xAI/SpaceXSI AUP](https://x.ai/legal/acceptable-use-policy)
- **OpenAI:** prohibits "non-consensual intimate content" and "use of someone's likeness, including their photorealistic image or voice, without their consent". (20 Nov 2026) — [OpenAI Usage Policies](https://openai.com/policies/usage-policies/)
- **Google:** prohibits content that "Facilitates non-consensual intimate imagery" and impersonation "in order to deceive". **[OLD: Dec 2024]** — [Google Prohibited Use Policy](https://policies.google.com/terms/generative-ai/use-policy)
- **Stability:** prohibits NCII and "impersonation of others without consent or legal right". (30 Sep 2026) — [Stability AUP](https://stability.ai/use-policy)
- **Runway:** prohibits "Use of an image, video, or audio of another person without their permission" and NCII; adult nudity is banned for everyone. (6 Mar 2026) — [Runway Usage Policy](https://runway.com/safety/usage-policy)
- **Adobe:** "explicit nudity" is banned for all subjects, so it is banned for real people too. (15 May 2026) — [Adobe Gen AI User Guidelines](https://adobe.com/legal/licenses-terms/adobe-gen-ai-user-guidelines)

### Inferences
- Even where policy text allows consent (BFL, and OpenAI's likeness clause), a user's statement of consent in a prompt is not "verified, documented" consent. In practice it would not change hosted-filter behaviour, and identifiable-face undressing is the specific attack these filters are tuned against.
- Following the January 2026 Grok scandal and the resulting investigations (Ofcom, California AG, Paris prosecutors, Canada OPC, UK ICO), all makers have strong legal incentives to block real-person nudity outright, regardless of consent.

### Gaps
- No provider documents a mechanism for a developer to submit or attest consent for a real person's intimate depiction.
- Alibaba, BytePlus, Kling, MiniMax, Leonardo, Ideogram, Recraft and Luma real-person clauses were not retrieved verbatim.
