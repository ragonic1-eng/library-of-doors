# Image platforms and open-weight models that permit artistic nudity (state as of November 2026)

Research date: 2026-11-23. All pages were accessed on that date. "Fetched" means the page itself was read. "Snippet" means the claim came only from a search-result summary and should be treated as weaker. Many vendor pages carry no date; these are marked "undated". Anything older than 12 months (before 2025-11-23) is flagged **[>12 mo]**.

Scope note: no face-swap or identity-adapter techniques were researched. Real-person content is covered only as each platform's rule.

---

## 1. Hosted inference platforms (fal, Replicate, Runware, Together, DeepInfra, Fireworks, Novita, ModelsLab, Segmind, WaveSpeed, OpenRouter): can the safety checker be turned off, what do the terms allow, and what does an image cost?

### Takeaway
The developer platforms split three ways. **Runware, ModelsLab, Replicate, fal and Novita** expose a per-request switch that turns off the NSFW checker on open-weight models. **WaveSpeed and Segmind** ban sexually explicit output outright. **Together, DeepInfra, Fireworks and OpenRouter** have no public adult-content policy that I could verify. Prices on the permissive hosts run from about $0.001 (Runware, FLUX.2 klein 4B) to about $0.025–0.035 per 1 MP image (fal and Replicate, FLUX.1 dev). Even where the checker can be turned off, every one of these platforms bans sexual content of real people without consent.

### Cited Findings

**fal.ai**
- fal's Acceptable Use Policy (undated, © 2026) restricts "indecent activities or content" (Section 1) and "harmful, violent, or sexually explicit content" (Section 1.4). Section 1.3 bans "depicting the likeness of an individual in a sexual or pornographic manner without their consent". Section 3.3 bans "identity theft, impersonation, or deepfakes". Section 7.4 bans "circumventing any safety guardrails, content filters, or other protective measures". The policy never uses the words "nudity", "adult" or "NSFW". (fetched) — [fal AUP](https://fal.ai/legal/acceptable-use-policy)
- fal's Trust & Safety page (undated, © 2026) says fal has "formally adopted a comprehensive NSFW content policy" that "balances platform openness with clear prohibitions on unlawful categories, including CSAM, NCII, and other illegal material". fal runs OpenAI's Omni moderation API, NCMEC/Thorn hash-matching and StopNCII.org. The page does not mention the `enable_safety_checker` parameter. (fetched) — [fal Trust & Safety](https://fal.ai/legal/trust-and-safety)
- **Conflict:** the AUP's "sexually explicit" wording reads stricter than the Trust & Safety page's "openness … prohibitions on unlawful categories". The full fal NSFW policy text was not found. — [fal AUP](https://fal.ai/legal/acceptable-use-policy); [fal Trust & Safety](https://fal.ai/legal/trust-and-safety)
- `enable_safety_checker` is passed through on fal FLUX endpoints. The evidence is a third-party Hugging Face Space discussion, not fal documentation. (snippet, secondary) — [HF discussion](https://huggingface.co/spaces/akhaliq/flux-pro-v1.1-fal-ai-api/discussions/1)
- fal prices (pricing page, undated):

  | Endpoint | Price |
  |---|---|
  | FLUX.1 [dev] (`fal-ai/flux/dev`) | $0.025 per MP |
  | FLUX.1 [dev] with LoRAs (`fal-ai/flux-lora`) | $0.035 per MP |
  | FLUX.1 [schnell] | $0.003 per MP |
  | FLUX 2 (`fal-ai/flux-2`) | $0.012 per MP |
  | FLUX 2 Flash | $0.005 per MP |
  | Z-Image Turbo (`fal-ai/z-image/turbo`) | $0.005 per MP |
  | Sana | $0.001 per MP |
  | Flux 3 Image edit | $0.048 per MP |
  | Seedream 4.5 | $0.04 per image |
  | Nano Banana Pro | $0.15 per image |

  Chroma, Qwen-Image, HiDream, SDXL, SD3.5 and Krea 2 were not on the summary page. (fetched) — [fal pricing](https://fal.ai/pricing)
- fal also sells its own NSFW classifier at $0.001 per image. (snippet) — [fal NSFW checker](https://fal.ai/models/fal-ai/x-ailab/nsfw/llms.txt)

**Replicate**
- Replicate's safety-checking doc (undated) says the safety checker is on by default for web predictions on SDXL, FLUX and "all derivative fine-tunes". Users "can disable the safety checker when running the model with the API" and may substitute their own checker. Allowed use is governed by the ToS. (fetched) — [Replicate safety checking](https://replicate.com/docs/topics/predictions/safety-checking.md)
- Community FLUX models on Replicate expose `disable_safety_checker` (boolean, default false). (snippet) — [Replicate model API example](https://replicate.com/juergengunz/flux-nsfw/api)
- Replicate's AUP (undated) does not mention sexual content, nudity or deepfakes. Its nearest clauses are "distribution of obscene, defamatory, or otherwise offensive content", "harassment, abuse, or harm to others", and a ban on using models "in violation of the model owner's … license restrictions". (fetched) — [Replicate AUP](https://replicate.com/acceptable-use-policy)
- A third-party tracker quotes Replicate's ToS as banning "non-consensual nudity or illegal pornographic content". This is not verified against the live ToS. (snippet, secondary) — [Conduct Atlas on Replicate ToS](https://conductatlas.com/platform/replicate/replicate-terms-of-service/provision/CA-P-047161/prohibition-on-non-consensual-nudity-and-illegal-pornography/)
- The Replicate FLUX.1 dev page says images generated on Replicate with FLUX.1 models and fine-tunes may be used commercially. Images generated locally from the downloaded weights do not carry that permission. The page did not show a per-image price. (fetched) — [Replicate flux-dev](https://replicate.com/black-forest-labs/flux-dev)

**Runware**
- Runware's model docs show a `safety` object with `checkContent` (boolean), described as "Enable or disable content safety checking". Turning it on adds latency and a small charge. The response carries an `NSFWContent` flag. Price for FLUX.2 [klein] 4B is **$0.0011 per 1024×1024 image at 4 steps** and $0.0033 at 2048×2048. Billing is by compute time. (fetched) — [Runware FLUX.2 klein 4B docs](https://runware.ai/docs/models/bfl-flux-2-klein-4b)
- Runware's restrictions help article ("last updated 8 months ago", about March 2026) bans illegal output, deepfakes "without disclosure", deceptive output and IP infringement. It does **not** mention adult content or nudity. (fetched) — [Runware restrictions](https://help.runware.ai/articles/6569725725-are-there-any-restrictions-on-how-i-can-use-runware)
- Runware's NSFW help article says filtering is configured per model through request parameters. It does not say whether NSFW output is allowed when the filter is off. (fetched) — [Runware NSFW help](https://help.runware.ai/articles/5571280435-is-there-a-way-to-filter-out-nsfw-content)
- Runware pricing page (undated, sale "through Nov 30, 2026"):
  - FLUX 3 Image Klein: $0.0012 per image (512², 16 steps)
  - FLUX 3 Image Klein Base: $0.0023 per image
  - Qwen-Image-2.1-Turbo: $0.014133 per image
  - Krea 3: $0.025 per MP
  - The page says community (Civitai-style) models "do not have public pricing".

  (fetched) — [Runware pricing](https://runware.ai/pricing)
- Runware's ToS was last updated 29 September 2026. The adult-content clauses were not retrieved. (snippet) — [Runware Terms](https://runware.ai/terms)

**ModelsLab**
- ModelsLab's "uncensored" page (dated Sep 23, 2026) says self-hosted models can run unfiltered: SD, SDXL, Flux, imported Civitai checkpoints and the Qwen edit endpoint. The `safety_checker` parameter is "off unless you turn it on" on text2img, and img2img and Qwen edit need an explicit `false`. When on, `safety_checker_type` = `black`, `blur` or `sensitive_content_text`. Third-party models "always keep their provider's moderation".
  - Pricing: plans from $21/month. The $149/month "Open Source Unlimited" plan has no per-call charge on self-hosted image models.
  - Rules: bans "images or text of real, identifiable people without their consent". Service is 18+, and the customer is responsible for "age checks and moderation in your own product".

  (fetched; vendor marketing) — [ModelsLab uncensored API](https://modelslab.com/uncensored-ai-api)
- **Conflict:** older ModelsLab blog posts describe the checker as something to set to "yes", implying it is on. (snippet) — [ModelsLab SFW blog](https://modelslab.com/blog/generate-only-safe-for-work%20%28SFW%29-images)

**Novita AI**
- Novita's txt2img/img2img APIs expose an `enable_nsfw_detection` request field. A Novita blog says the filter can be turned off through the API. No formal Novita adult-content policy page was found. (snippet) — [Novita txt2img docs](https://novita.ai/docs/api-reference/model-apis-txt2img.md); [Novita blog](https://blogs.novita.ai/turn-off-stable-diffusion-nsfw-filter/)

**Segmind**
- Segmind's moderation FAQ (Mar 11, 2026) says Segmind "strictly prohibits the generation of NSFW material under our Master Cloud Services Agreement, which includes explicit sexual content". (snippet of company FAQ) — [Segmind moderation FAQ](https://blog.segmind.com/content-moderation-on-segmind-faqs/)

**WaveSpeed AI**
- WaveSpeed's policy article (Sep 30, 2026) says "WaveSpeedAI prohibits sexually explicit content under its acceptable-use policy" and that rules can differ by model. It gives no explicit real-person rule beyond advising human review where real people could be involved. (fetched) — [WaveSpeed NSFW policy](https://wavespeed.ai/blog/commercial-compliance/wavespeedai-nsfw-content-generation-policy/)

**OpenRouter**
- OpenRouter serves image output through chat completions with `modalities: ["image","text"]` or `["image"]`. Its catalog covers Google, OpenAI, Black Forest Labs, xAI, ByteDance, Microsoft, Recraft, Krea and Sourceful. Failed generations can return a content-policy error. No OpenRouter adult-content policy for images was found. (snippet) — [OpenRouter image generation docs](https://openrouter.ai/docs/guides/overview/multimodal/image-generation); [OpenRouter image models blog](https://openrouter.ai/blog/tutorials/image-generation-models/)

**Together AI, DeepInfra, Fireworks**
- Secondary summaries of Together's ToS mention restrictions on "obscene, or otherwise objectionable" uses. Together's AUP URL returned 404. (snippet, secondary) — [Conduct Atlas on Together ToS](https://conductatlas.com/platform/together-ai/together-ai-terms-of-service/acceptable-use-policy-restrictions/)
- No DeepInfra or Fireworks adult-content policy was found.

### Inferences
- For an app that must call an API with the filter off, **Runware** (`safety.checkContent:false`), **Replicate** (`disable_safety_checker`), **ModelsLab** (`safety_checker:false`), **fal** (`enable_safety_checker:false`) and **Novita** (`enable_nsfw_detection:false`) are the documented options.
- Runware and ModelsLab have the clearest documentation that the switch is a supported setting, not a workaround.
- fal's AUP §7.4 bans "circumventing" filters. Using a documented API parameter is presumably not circumvention, but fal's AUP wording on "sexually explicit" output is ambiguous enough that a written confirmation from fal (safety@fal.ai per its Trust & Safety page) would be prudent. This is an inference, not a fal statement.
- Proprietary models on any of these hosts (Nano Banana, Seedream, GPT-Image, Flux Pro/Max, Kling) keep their own provider moderation regardless of the host's switch. ModelsLab and Segmind state this explicitly.

### Gaps
- fal's full NSFW policy text and an official fal doc describing `enable_safety_checker` were not found.
- Together AI, DeepInfra and Fireworks adult-content policies: no primary source found (Together AUP URL 404).
- Replicate's per-image price for FLUX.1 dev was not shown on the model page.
- Novita and DeepInfra per-image prices were not retrieved.
- Runware's ToS adult-content clause was not retrieved.

---

## 2. Creator services (Venice, Civitai, NovelAI, SeaArt, Tensor.art, PixAI, getimg.ai, Leonardo, Krea, Freepik): what is allowed, is age verification required, and is there an API a web app can call?

### Takeaway
Only **Venice** and **Civitai** combine adult output with a documented API:
- Venice: `safe_mode:false`, open to all API users, about $0.01 per image on its adult SDXL models.
- Civitai: Orchestration API with `allowMatureContent:true`, paid in yellow Buzz. Since April 2026, mature content lives on civitai.red.

NovelAI allows NSFW and has its own API, but it is anime-focused. PixAI allows gated 18+ content (no API found). Leonardo and getimg.ai block NSFW. Tensor.art reportedly went SFW-only in December 2025. SeaArt's status is unclear.

### Cited Findings

**Venice.ai**
- API: `safe_mode` defaults to `true`, which blurs images classified as adult. Setting `false` returns unblurred output. "No Pro subscription is required", and the app's mature setting does not affect the API. The `x-venice-is-blurred` header reports blurring.
  - Prompts that violate Venice or provider content policy return 422.
  - `x-venice-is-content-violation` flags ToS-violating images.
  - Listed model IDs include `chroma`, `qwen-image(-2/-3)`, `venice-sd35`, `grok-imagine-image`, `gpt-image-2` and `nano-banana-2/pro`.

  (fetched) — [Venice image generate API](https://docs.venice.ai/api-reference/endpoint/image/generate.md)
- The Venice guide says adult-oriented models include `lustify-sdxl`, `lustify-v7` and `lustify-v8`. The OpenAI-compatible `/images/generations` endpoint uses `moderation: low` instead of `safe_mode`. (snippet) — [Venice image guide](https://docs.venice.ai/guides/media/image-generation)
- Venice prices (pricing page, undated):

  | Model | Price |
  |---|---|
  | lustify-sdxl, lustify-v7, lustify-v8 | $0.01 per image |
  | chroma | $0.01 |
  | qwen-image | $0.03 |
  | qwen-image-2 | $0.05 |
  | qwen-image-3 | $0.04 |
  | qwen-image-3-pro | $0.05 (1K) / $0.09 (2K) |
  | flux-2-pro | $0.03 |
  | flux-2-max | $0.09 |
  | flux-3-image | $0.12 (1K) / $0.29 (2K) / $0.98 (4K) |
  | qwen-edit-uncensored | $0.04 per edit |
  | Upscaler | $0.02 (2×) / $0.08 (4×) |

  (fetched) — [Venice pricing](https://docs.venice.ai/welcome/pricing)
- Venice ToS (last updated June 8, 2026):
  - §4: the user "will not disable, block, circumvent, or otherwise impede with the mature content filter".
  - §12(c): bans "using in Input any third party's name, voice, image, or likeness without their consent".
  - §12(b): bans CSAM, including AI-generated.
  - Minimum age is **13**; under-18s need parental consent. There is no blanket 18+ gate in the ToS.

  (fetched) — [Venice ToS](https://venice.ai/legal/tos)
- **Conflict:** the ToS §4 "will not disable … the mature content filter" sits awkwardly with the API docs offering `safe_mode:false` to all API users. The likely reading is that §4 targets the consumer app, but this is unconfirmed. — [Venice ToS](https://venice.ai/legal/tos); [Venice API](https://docs.venice.ai/api-reference/endpoint/image/generate.md)

**Civitai**
- Since 15 April 2026 Civitai has been split into two sites: civitai.com (SFW, formerly civitai.green) and civitai.red (NSFW). One account works on both. Per a Civitai article, NSFW generation on Red requires a Membership. Galleries are not split. (snippet; the Civitai article itself returned 403) — [Kombitz, Apr 12, 2026](https://www.kombitz.com/2026/04/12/civitai-splits-into-two-platforms-in-major-policy-shift/); [Civitai article 28369](https://civitai.com/articles/28369); [StabilityMatrix issue](https://github.com/LykosAI/StabilityMatrix/issues/1611)
- **Conflict on payments:** secondary sites variously say the mature side is crypto-only, or that it is paid in yellow Buzz after yellow memberships ended in September 2026. The Civitai article says memberships are purchasable only on civitai.com "for now". (snippet, secondary) — [aiidelist "What is Civitai Red"](https://aiidelist.com/blog/what-is-civitai-red)
- API: the Civitai Orchestration API (developer.civitai.com) runs image and video jobs by racing providers (FAL, Google, ByteDance, Civitai workers). It has an `allowMatureContent` query flag on text-to-image and other endpoints. `true` forces payment in **yellow Buzz, "the only NSFW-capable currency"**. `false` restricts output to SFW and allows blue or green Buzz. (snippet of official docs) — [Civitai Orchestration: submitting work](https://developer.civitai.com/orchestration/guide/submitting-work); [textToImage reference](https://developer.civitai.com/orchestration/reference/operations/InvokeTextToImageStepTemplate)
- Buzz price: 1,000 Buzz = US$1, per an academic study (Jan 2026, not peer reviewed). The same study says explicit-content buyers had to use gift cards or crypto. (snippet) — [arXiv 2601.09117](https://arxiv.org/pdf/2601.09117)
- Real people: Civitai removed real-person likeness content in May 2025 **[>12 mo]**, stopped ads and tipping on likeness resources, and blocks celebrity names when X/XXX browsing is on. "Using celebrity names in combination with mature contexts continues to be prohibited" (policy post of April 2025, reportedly updated May 2026). (snippet) — [Civitai real-person policy update](https://civitai.com/articles/15022/policy-update-removal-of-real-person-likeness-content); [404 Media](https://404media.co/civitai-ban-of-real-people-content-deals-major-blow-to-the-nonconsensual-ai-porn-ecosystem); [Civitai real-people rules (403 to fetch)](https://civitai.com/content/rules/real-people)
- A January 2026 MIT Technology Review investigation describes Civitai as a marketplace for bespoke deepfakes of real women, despite the rules. (snippet) — [MIT Technology Review, Jan 30, 2026](https://www.technologyreview.com/2026/01/30/1131945/inside-the-marketplace-powering-bespoke-ai-deepfakes-of-real-women/)

**NovelAI**
- The FAQ says generations containing NSFW material won't cause service to be denied. NovelAI hosts its own API on CoreWeave, with docs at api.novelai.net/docs. Uploaded images are sent base64 and "not stored". NovelAI claims no ownership of outputs. ToS at novelai.net/terms. (snippet of official FAQ) — [NovelAI FAQ](https://docs.novelai.net/faq.html)
- Subscriptions: V4.5 gives Opus subscribers free generations under standard conditions (official models page). Opus is $25/month with 10,000 Anlas and Tablet is $10/month with 1,000 Anlas (secondary). Multiple images per call cost Anlas even on Opus. (snippet) — [NovelAI image models](https://docs.novelai.net/en/image/models); [NovelAI subscription](https://docs.novelai.net/en/subscription)
- **Conflict:** a third-party page says there is no public API for V4.5, contradicting the official FAQ's mention of an API. A "NovelAI V5" review exists but was not verified. (snippet) — [knowara](https://knowara.com/?p=2788); [airmore NovelAI V5 review](https://airmore.ai/ai-review/novelai-v5-review)
- NovelAI Diffusion is trained on a Danbooru-based (anime) dataset. (snippet) — [Wikipedia: NovelAI](https://en.wikipedia.org/wiki/NovelAI)

**PixAI, SeaArt, Tensor.art** (all secondary)
- PixAI permits mature content after an 18+ age-confirmation setting. Content classified as sensitive stays private. (snippet, secondary, reviewed June 1, 2026) — [tooldirectory PixAI](https://tooldirectory.ai/tools/pix-ai); [crepal 2026](https://crepal.ai/blog/aiimage/ai-image-generators-that-allow-nsfw/)
- Tensor.art reportedly moved to fully SFW operation in a December 2025 policy notice, tied to payment-processor requirements. (snippet, secondary) — [crepal 2026](https://crepal.ai/blog/aiimage/ai-image-generators-that-allow-nsfw/); [TensorArt content policy article](https://tensor.art/articles/940575284145485270)
- SeaArt's status is conflicting:
  - Some sources say NSFW is available with age verification.
  - User-forum posts say it was formerly permissive and now flags even swimwear and pin-up art.
  - A feature-request post asks to "permit artistic nudity and 18+ content".

  (snippet, secondary) — [SeaArt feedback: artistic nudity proposal](https://seaartai.featurebase.app/p/proposal-to-permit-artistic-nudity-and-18-content-on-seameai); [SeaArt feedback: dissatisfied user](https://seaartai.featurebase.app/p/a-formerly-loyal-but-now-deeply-dissatisfied-user); [tooldirectory SeaArt vs Tensor, June 2026](https://tooldirectory.ai/compare/seaart-ai-digital-art-creation-vs-tensor-art)

**getimg.ai** (policy last updated Oct 29, 2024 **[>12 mo]**)
- Bans "any content that could be considered pornographic", depictions of genitalia and sexual activities, and "close-up images focusing on intimate parts … intended to elicit a sexual response". Artistic nudity is not mentioned.
- Training a model of a real human requires that person's permission. Deepfakes are "strictly prohibited".

(fetched) — [getimg.ai Use Restrictions](https://getimg.ai/legal/restrictions)

**Leonardo.ai**
- API docs: NSFW is blocked by default at the prompt level, returning 400. Output carries an `nsfw` attribute per image. Stricter controls are available on request. (snippet of official docs) — [Leonardo NSFW guide](https://docs.leonardo.ai/docs/guide-to-handling-not-safe-for-work-image-generation-nsfw)
- **Conflict:** Apidog's 2026 blog claims Leonardo has an NSFW toggle on paid plans. That is a secondary source and contradicts the API docs. — [Apidog](https://apidog.com/blog/ai-image-generators-no-restrictions)

**Krea (product) and Freepik**
- No primary policy on nudity was found for either. For Krea's open-weight models, see section 3.

### Inferences
- For a web app needing server-to-server calls, Venice is the simplest permissive option. It is documented, cheap and has no subscription requirement. Its ToS is internally inconsistent on the mature filter and sets no 18+ gate, so the app would need its own age gate.
- Civitai's API works for mature output, but it is entangled with shifting payment rails (yellow Buzz, crypto) and the .com/.red split. That makes it fragile for production.
- NovelAI is NSFW-tolerant but its training data is anime (Danbooru). It is likely a poor fit for a 19th–20th-century European painterly look. This is an inference from the dataset description, not a tested result.

### Gaps
- Krea product and Freepik nudity policies: not found.
- Venice adult-model quality for painterly styles: no source found.
- SeaArt, Tensor.art and PixAI primary policy pages were not retrieved. All claims about them are secondary.
- No API was found for PixAI, SeaArt or Tensor.art.
- NovelAI's current ToS on real people was not retrieved.

---

## 3. Open-weight models (FLUX.1 dev/Krea/Chroma, FLUX.2, FLUX 3 Klein, SDXL finetunes, SD3.5, Qwen-Image, HiDream, Hunyuan, Z-Image, 2026 releases): which are uncensored or easily finetuned for artistic nudes, and what do their licenses say about commercial use and adult content?

### Takeaway
- **Chroma1 (Apache 2.0, 8.9B, FLUX.1-schnell based)** is the one major open model whose own card calls it "uncensored". Apache 2.0 places no restriction on adult content.
- **Z-Image Turbo and FLUX.2 klein 4B (both Apache 2.0)** are permissively licensed, but neither is documented as uncensored.
- **FLUX.1 dev, FLUX.2 dev and klein 9B** are non-commercial for self-hosting. All FLUX derivatives fall under BFL's usage policy, which bans sexual depictions of real people without verified consent.
- **SD3.5 now sits under Stability's AUP, which bans sexually explicit content (effective Sep 30, 2026).**
- **Krea 2 (June 2026)** requires deployers to run content filtering.
- SDXL anime finetunes (Illustrious, NoobAI) carry restrictive add-on licenses.

### Cited Findings

**Black Forest Labs (FLUX family)**
- FLUX.2 [klein] 4B (distilled and base) is Apache 2.0 with no additional BFL terms. FLUX.2 [klein] 9B and FLUX.2 [dev] use the "FLUX Non-Commercial License" (renamed from the "FLUX [dev] Non-Commercial License"; the FLUX.2 [dev] file is titled v2.0). Commercial use requires a separate agreement. (snippet) — [BFL flux2 README](https://raw.githubusercontent.com/black-forest-labs/flux2/HEAD/README.md); [Vercel FLUX.2 klein 4B](https://vercel.com/ai-gateway/models/flux-2-klein-4b/about); [HF FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)
- FLUX 3 Image Klein (5.6B) has open weights under the "FLUX Kommunity License": free commercial use for individuals and companies under **$5M annual revenue**, plus research and non-commercial use. (snippet) — [BFL blog: FLUX 3 Image Klein](https://bfl.ai/blog/flux-3-image-klein); [VentureBeat](https://venturebeat.com/technology/black-forest-labs-opens-flux-3-image-klein-weights-with-free-commercial-use-limited-to-smaller-businesses)
- BFL Usage Policy (last updated Aug 4, 2026) applies to "any adaptations for, or modified versions of the FLUX AI Models", and "restrictions … also apply to derivatives". It bans:
  - using the models to "realistically depict a real person in a sexual, intimate, degrading" manner "without their verified, documented, and informed consent";
  - "unlawful use of a real person's name, image, voice and/or likeness";
  - CSAM and NCII.

  It does not address nudity or NSFW in general. (fetched) — [BFL Usage Policy](https://bfl.ai/legal/usage-policy)
- BFL published a "Capable, open and safe: combating AI misuse" post on Feb 24, 2026. Its contents were not retrieved. (snippet) — [BFL blog](https://bfl.ai/blog/capable-open-and-safe-combating-ai-misuse)

**Chroma (lodestones)**
- The official card describes an "8.9B parameter model based on FLUX.1-schnell", "fully Apache 2.0 licensed", with the title "Open-Source, Uncensored, and Built for the Community". Chroma1-HD was retrained from v.48. Chroma1-Base is intended as a base for further finetuning. (snippet of HF cards; 2025, roughly **[>12 mo]** for the original release) — [HF lodestones/Chroma](https://huggingface.co/lodestones/Chroma); [HF Chroma1-HD](https://huggingface.co/lodestones/Chroma1-HD); [HF Chroma1-Base](https://huggingface.co/lodestones/Chroma1-Base); [ComfyUI wiki](https://comfyui-wiki.com/en/models/chroma/chroma-1-hd)
- A third-party listing says Chroma is "fully uncensored, reintroducing missing anatomical concepts". (snippet, secondary) — [PromptHero](https://prompthero.com/ai-models/chroma-download)

**Z-Image Turbo (Alibaba Tongyi-MAI)**
- The HF repo tag is `license: apache-2.0`, with no revenue cap per a third-party guide. "Uncensored" claims come only from a third-party app project, not the official card. (snippet; released about Nov 2025, at the 12-month boundary) — [HF Tongyi-MAI Z-Image-Turbo README](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo/blame/main/README.md); [Z-Image GitHub README](https://raw.githubusercontent.com/Tongyi-MAI/Z-Image/main/README.md); [third-party "uncensored" app](https://github.com/Z-Image-Turbo-app/Z-Image-Turbo)

**Stability AI (SD3.5, and its stance on self-hosted weights)**
- Stability's AUP (effective Sep 30, 2026) says: "We Prohibit Sexually Explicit Content". This covers NCII, illegal pornography and "content relating to sexual intercourse, sexual acts, or sexual violence". It applies to "self-hosting Stability AI code or weights" under the Non-Commercial Research, Community or Enterprise licenses. It does not mention nudity or artistic nudity. (fetched) — [Stability AUP](https://stability.ai/use-policy)

**SDXL finetunes**
- Illustrious XL v0.1 is released under the Fair AI Public License 1.0-SD. OnomaAI "discourages" monetization and closed-source use. **[>12 mo, 2024]** (snippet) — [HF Illustrious-xl-early-release-v0](https://huggingface.co/OnomaAIResearch/Illustrious-xl-early-release-v0)
- NoobAI XL inherits that license and adds terms such as sharing prompts and workflows. Some NoobAI-derived licenses prohibit "any form of commercialization". A Civitai commentator argues the add-on terms may be unenforceable; that is an opinion, not a ruling. (snippet) — [HF NoobAI README](https://huggingface.co/Laxhar/noobai-XL-0.75/blob/main/README.md?code=true); [Civitai "What the license"](https://civarchive.com/articles/18619/what-the-license)
- Pony V7, Juggernaut and RealVis licenses were not retrieved (see Gaps).

**HunyuanImage 3.0 (Tencent)**
- The Tencent Hunyuan Image 3.0 Community License defines its territory as worldwide **excluding the EU, UK and South Korea**. Use outside the territory is "unlicensed and unauthorized". Commercial use is allowed below a 100M monthly-active-user threshold (secondary). **[>12 mo, released Sep 2025]** (snippet) — [ScanCode license DB](https://scancode-licensedb.aboutcode.org/tencent-hunyuan-image-3.0-cla.yml); [HF HunyuanImage-2.1 discussion](https://huggingface.co/tencent/HunyuanImage-2.1/discussions/3); [Layer3 Labs, Aug 22, 2026](https://www.layer3labs.io/comparisons/best-chinese-ai-models-for-image-generation)

**2026 open-weight releases** (all snippet-level unless noted)
- **Krea 2** (Raw and Turbo, 12B DiT, released June 22, 2026):
  - License: Krea 2 Community License. Free commercial use under $1M trailing-12-month revenue; above that, an enterprise license is needed. A 50-seat cap is reported by secondary sources only.
  - The model card says "deployers must implement content filtering or equivalent review processes".
  - The Krea AUP (published June 22, 2026, last modified Nov 18, 2026) bans CSAM and NCII "including deepfakes or synthetic media depicting real individuals in intimate or sexual contexts", deceptive deepfakes, and violations of publicity or digital-replica rights. It does not address adult nudity in general (AUP fetched).

  — [Krea 2 license](https://krea.ai/krea-2-licensing); [Krea AUP](https://krea.ai/krea-2-use-policy); [dev.to on Krea 2](https://dev.to/damogallagher/krea-releases-krea-2-as-open-weights-for-image-generation-13pe); [HF Krea-2-Raw](https://huggingface.co/krea/Krea-2-Raw)
- **Ideogram 4.0** (9.3B, June 3, 2026): weights under an Ideogram Non-Commercial Model Agreement; inference code is Apache 2.0. — [buildfastwithai](https://www.buildfastwithai.com/blogs/ideogram-4-open-weight-image-model); [noqta](https://noqta.tn/en/news/ideogram-4-open-weight-image-model-design-2026)
- **Qwen-Image-2.1** (open-sourced Sep 20, 2026, on HF, ModelScope and GitHub): size is reported inconsistently (7B vs 1.7B), and the article URL now returns 410. Venice and Runware host Qwen-Image variants, and Venice lists `qwen-edit-uncensored`. — [tech-insider (410 at fetch)](https://tech-insider.org/qwen-image-2-1-7b-open-weight-alibaba-2026/); [Venice pricing](https://docs.venice.ai/welcome/pricing); [Runware pricing](https://runware.ai/pricing)
- **HiDream-O1-Image** (May 2026): HiDream-O1-Image-Dev-2604 debuted at #8 in the Artificial Analysis text-to-image arena (vendor-side claim). — [HF HiDream-O1-Image mirror](https://huggingface.co/xowj/HiDream-O1-Image)
- **MiniMax H3-Image** (33.1B, Nov 10, 2026): open weights on HF, unified generation and editing, native 4K. — [Crypto Briefing](https://cryptobriefing.com/minimax-h3-image-open-weight-4k-model/)

**Quality for painterly and period-drama art** (weak evidence)
- SDXL is credited with convincing painterly effects and a "rich ecosystem" of oil-painting LoRAs. FLUX is described as photorealism-leaning. (snippet; SEO-grade sources) — [fluxnote oil painting SDXL](https://fluxnote.io/guides/oil-painting-images-with-sdxl); [dev.to FLUX vs SDXL vs SD3.5 2026](https://dev.to/jovan_chan_9500711396d4e6/flux-vs-sdxl-vs-sd35-2026-1ngm)
- Artificial Analysis keeps a "traditional art" style leaderboard. A search summary put FLUX.1 Kontext [max] at #4 and FLUX1.1 [pro] at #26, behind several proprietary models. This was not verified by fetch. — [Artificial Analysis traditional-art explorer](https://artificialanalysis.ai/text-to-image/arena/media-explorer/style/traditional-art)
- No source was found that tests Chroma, Z-Image, Krea 2 or Qwen-Image on oil-painting or period styles.

### Inferences
- For artistic nudes in a 19th–20th-century painterly style:
  - **Chroma1-HD** is the strongest licence-plus-capability fit: Apache 2.0, stated uncensored, finetunable.
  - **SDXL realism or painterly finetunes** have the deepest style-LoRA ecosystem, but each checkpoint's licence must be checked. SD3.5-based work is now caught by Stability's explicit-content ban.
- FLUX.1 dev and FLUX.2 dev are non-commercial when self-hosted. Using them commercially means paying a licensed host (Replicate states that its outputs are commercially usable) or buying a BFL licence.
- Anime-trained bases (Illustrious, NoobAI, Pony, NovelAI) are likely a poor fit for European period realism. This is inferred from their training focus, not tested.

### Gaps
- Licences for Pony V7, Juggernaut, RealVisXL, Qwen-Image (original and 2.1), HiDream (I1/O1) and MiniMax H3-Image were not retrieved.
- Whether FLUX.1/FLUX.2 dev weights were trained on filtered (nudity-removed) data was not verified.
- Whether the FLUX Non-Commercial License text requires hosts to keep filters on was not verified (the FLUX.2-dev LICENSE URL returned 404).
- No rigorous painterly or period-art benchmark covers Chroma, Z-Image, Krea 2 or Qwen-Image.
- Whether Stability's AUP reaches SDXL 1.0 (released under CreativeML OpenRAIL++-M) is unverified.

---

## 4. Which platforms serve those open-weight models with the safety filter off, and at what price?

### Takeaway
**Runware** is the cheapest documented host with an explicit off switch: FLUX.2 klein 4B at about $0.0011 per 1 MP image, and FLUX 3 Klein at $0.0012 for 512². **Venice** sells adult SDXL models and Chroma at $0.01 per image with `safe_mode:false`. **fal** charges $0.005 per MP for Z-Image Turbo and $0.025–0.035 per MP for FLUX.1 dev (LoRA). **ModelsLab** offers unlimited self-hosted SD, SDXL and Flux, including Civitai imports, for $149 per month with the checker off by default. **Replicate** lets you turn off the checker on SDXL, FLUX and all fine-tunes via its API.

### Cited Findings
| Platform | Open-weight models served | How the filter goes off | Price (as listed) | Source |
|---|---|---|---|---|
| Runware | FLUX.2 klein 4B; FLUX 3 Image Klein / Base; Qwen-Image-2.1-Turbo; Krea 3; community models | `safety.checkContent: false` | klein 4B $0.0011 (1024², 4 steps) / $0.0033 (2048²); FLUX 3 Klein $0.0012 (512², 16 steps), Base $0.0023; Qwen-Image-2.1-Turbo $0.014133; Krea 3 $0.025/MP; community models: no public price | [Runware klein docs](https://runware.ai/docs/models/bfl-flux-2-klein-4b); [Runware pricing](https://runware.ai/pricing) |
| Venice | lustify-sdxl / v7 / v8 (adult SDXL), chroma, qwen-image (-2/-3), venice-sd35, qwen-edit-uncensored | `safe_mode: false` (native) or `moderation: low` (OpenAI-compatible) | lustify $0.01; chroma $0.01; qwen-image $0.03; qwen-edit-uncensored $0.04 | [Venice API](https://docs.venice.ai/api-reference/endpoint/image/generate.md); [Venice pricing](https://docs.venice.ai/welcome/pricing) |
| fal | FLUX.1 dev (+LoRA), FLUX.1 schnell, FLUX 2 / Flash, Z-Image Turbo, Sana | `enable_safety_checker: false` (third-party evidence only) | dev $0.025/MP; dev+LoRA $0.035/MP; schnell $0.003/MP; Z-Image Turbo $0.005/MP; FLUX 2 $0.012/MP | [fal pricing](https://fal.ai/pricing); [HF discussion](https://huggingface.co/spaces/akhaliq/flux-pro-v1.1-fal-ai-api/discussions/1) |
| ModelsLab | SD, SDXL, Flux, imported Civitai checkpoints, Qwen edit (self-hosted) | `safety_checker: false` (off by default on text2img) | $149/month unlimited plan; plans from $21/month | [ModelsLab uncensored](https://modelslab.com/uncensored-ai-api) |
| Replicate | SDXL, FLUX and all fine-tunes (incl. community) | `disable_safety_checker` via API | not retrieved | [Replicate safety doc](https://replicate.com/docs/topics/predictions/safety-checking.md) |
| Novita | SD-family checkpoints | `enable_nsfw_detection: false` | not retrieved | [Novita txt2img docs](https://novita.ai/docs/api-reference/model-apis-txt2img.md) |
| Civitai Orchestration | community checkpoints (routes to FAL / Civitai workers, etc.) | `allowMatureContent: true` (yellow Buzz only) | 1,000 Buzz = $1; per-job cost varies | [Civitai submitting work](https://developer.civitai.com/orchestration/guide/submitting-work); [arXiv 2601.09117](https://arxiv.org/pdf/2601.09117) |
| WaveSpeed, Segmind | — | sexually explicit output banned | — | [WaveSpeed](https://wavespeed.ai/blog/commercial-compliance/wavespeedai-nsfw-content-generation-policy/); [Segmind FAQ](https://blog.segmind.com/content-moderation-on-segmind-faqs/) |

### Inferences
- Estimate, not a quoted price: a 1024×1024 FLUX.1 dev image on fal is about 1.05 MP, so about $0.026, or about $0.037 with LoRAs.
- Z-Image Turbo on fal works out to about $0.005 per 1 MP image (estimate).
- Chroma is served at $0.01 per image on Venice. No other host's Chroma price was found.
- Because the FLUX.1/FLUX.2 dev licences are non-commercial for self-hosting, running them commercially through a host relies on that host's licensing arrangement with BFL. Replicate states this explicitly for its outputs. fal, Runware and ModelsLab were not checked.

### Gaps
- Chroma pricing on fal and Runware, and SDXL-finetune pricing on Runware and fal, were not retrieved. Runware lists only 50 of 425 models publicly.
- Replicate and Novita per-image prices were not retrieved.
- Whether ModelsLab's unlimited plan has rate limits was not checked.

---

## 5. For each platform: is there a rule against nude or sexual images of real, identifiable people (likeness, face reference, face swap), even with claimed consent?

### Takeaway
Every platform and licence reviewed bans sexual or intimate images of real people at least **without consent**. Several go further:
- **Civitai** removed real-person likeness content altogether (May 2025) and blocks celebrity names in mature mode.
- **Krea 2's AUP** lists "synthetic media depicting real individuals in intimate or sexual contexts" under NCII, with no consent exception in the quoted text.
- **BFL (all FLUX derivatives)** allows it only with "verified, documented, and informed consent".

A bare claim of consent is therefore not enough under BFL. It is not a recognised exception on Civitai, and it is not provided for in Krea's AUP.

### Cited Findings
- **fal:**
  - AUP §1.3 bans "depicting the likeness of an individual in a sexual or pornographic manner without their consent".
  - §3.3 bans "identity theft, impersonation, or deepfakes".
  - §7.1(v) restricts "an individual's image, voice, or likeness in violation of their rights".
  - fal participates in StopNCII.org.

  — [fal AUP](https://fal.ai/legal/acceptable-use-policy); [fal Trust & Safety](https://fal.ai/legal/trust-and-safety)
- **Black Forest Labs (applies to all FLUX derivatives, wherever hosted):** bans realistic sexual or intimate depiction of a real person "without their verified, documented, and informed consent", and "unlawful use of a real person's name, image, voice and/or likeness". (Aug 4, 2026) — [BFL Usage Policy](https://bfl.ai/legal/usage-policy)
- **Krea 2 (open weights):** the AUP bans NCII "including deepfakes or synthetic media depicting real individuals in intimate or sexual contexts". It also bans deceptive deepfakes and violations of "rights of publicity, personality rights, or digital replica rights". (modified Nov 18, 2026) — [Krea AUP](https://krea.ai/krea-2-use-policy)
- **Stability AI:** bans NCII and "impersonation of others without consent or legal right", on top of its blanket ban on sexually explicit content. (effective Sep 30, 2026) — [Stability AUP](https://stability.ai/use-policy)
- **Venice:** ToS §12(c) bans "using in Input any third party's name, voice, image, or likeness without their consent". (June 8, 2026) — [Venice ToS](https://venice.ai/legal/tos)
- **ModelsLab:** bans "images or text of real, identifiable people without their consent". (Sep 23, 2026) — [ModelsLab uncensored](https://modelslab.com/uncensored-ai-api)
- **Runware:** restricts deepfakes "without disclosure" and deceptive output. Its help article says nothing explicit about sexual images of real people. — [Runware restrictions](https://help.runware.ai/articles/6569725725-are-there-any-restrictions-on-how-i-can-use-runware)
- **Replicate:** the AUP has no explicit clause. A secondary tracker quotes the ToS as banning "non-consensual nudity" and the AUP as banning impersonation without consent. — [Conduct Atlas: Replicate non-consensual nudity](https://conductatlas.com/platform/replicate/replicate-acceptable-use-policy/provision/CA-P-070681/prohibition-on-non-consensual-nudity-creation/); [Conduct Atlas: impersonation](https://conductatlas.com/platform/replicate/replicate-acceptable-use-policy/provision/CA-P-070692/prohibition-on-impersonation-without-consent/)
- **Civitai:**
  - Real-person likeness content was removed in May 2025 **[>12 mo]**. Coverage describes this as a ban on all deepfake content, not only explicit content.
  - Celebrity names are blocked in X/XXX mode, and celebrity names in mature contexts are prohibited.
  - No Early Access, ads or tipping on likeness models.

  — [Civitai policy update](https://civitai.com/articles/15022/policy-update-removal-of-real-person-likeness-content); [404 Media](https://404media.co/civitai-ban-of-real-people-content-deals-major-blow-to-the-nonconsensual-ai-porn-ecosystem); [Unite.AI](https://www.unite.ai/civitai-tightens-deepfake-rules-under-pressure-from-mastercard-and-visa)
- **getimg.ai:** training a model of a real human requires that person's permission. Deepfakes ("realistically manipulated visual content intended to misrepresent an individual") are "strictly prohibited" and can lead to a permanent ban. **[>12 mo, Oct 29, 2024]** — [getimg.ai restrictions](https://getimg.ai/legal/restrictions)
- **Leonardo:** a secondary tracker records ToS bans on non-consensual act content and sexual-violence content. — [Conduct Atlas: Leonardo](https://conductatlas.com/platform/leonardo-ai/leonardo-ai-terms-of-service/provision/CA-P-047079/prohibition-on-generating-non-consensual-act-content/)
- **WaveSpeed:** no explicit real-person rule. Sexually explicit content is banned outright, and human review is advised where real people could be involved. — [WaveSpeed NSFW policy](https://wavespeed.ai/blog/commercial-compliance/wavespeedai-nsfw-content-generation-policy/)
- **Legal backdrop (secondary):** a 2026 compliance guide notes that the US TAKE IT DOWN Act criminalises non-consensual intimate deepfakes of real people, regardless of platform terms. Not verified against statute text. — [WaveSpeed likeness guide](https://wavespeed.ai/blog/commercial-compliance/can-ai-generated-content-include-real-peoples-likeness-legally/)

### Inferences
- Any pipeline that uses a real, identifiable person's photos (as a face reference, likeness LoRA or face swap) to make nude or intimate images is restricted on every platform reviewed:
  - Hosts that rely on "consent" (fal, Venice, ModelsLab) put the burden of proof on the user.
  - BFL demands consent that is "verified, documented, and informed". This applies to every FLUX derivative, including Chroma, which is built on FLUX.1-schnell; that last point is an inference, since BFL says its restrictions apply to "derivatives".
  - Krea's AUP and Civitai offer no consent route at all.
- Artistic nudity of **fictional, non-identifiable** adult characters is the only category that is cleanly allowed on the permissive hosts (Runware, Venice, ModelsLab, fal subject to the AUP ambiguity, Replicate with the checker off).

### Gaps
- Real-person rules for NovelAI, PixAI, SeaArt, Tensor.art, Krea (product), Freepik, Together, DeepInfra, Fireworks, Novita and OpenRouter were not retrieved.
- Civitai's current real-people rules page returned 403. The May 2025 rules are cited via the article and secondary coverage.
- Whether Chroma, as a FLUX.1-schnell (Apache 2.0) derivative, is legally bound by BFL's usage policy is unresolved. schnell was Apache 2.0, so the "derivatives" clause may not reach it. This needs a legal reading.
