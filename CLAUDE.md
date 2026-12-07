# CLAUDE.md

## A&I logo button
The top bar holds only the app name (links home), content navigation, and ONE logo button "אד' ענת שטיבלמן A&I" (`<ai-menu>` from https://appofapp-gh.vercel.app/ai-menu.js). Every editing and development action (העתקת קישור, שיחת הפיתוח, פרויקט המחקר, התקנת האפליקציה, edit mode, add, delete) lives only inside it, never as loose buttons. Standard: https://github.com/Anat1969/AppOfApp-GH/blob/main/docs/ai-menu-standard.md

## AI generation runs on free Gemini, not Claude
Anat's decision (2026-10-29): text generation uses only the free Gemini key (GEMINI_API_KEY, shared in the Supabase project). No Anthropic SDK, no Claude key, no key field in the UI. The user is never asked to paste a key to get an article.

## Speed and images are part of "it works" (2026-10-29)
An article that takes over 20 seconds, or arrives with empty image frames, counts as broken for Anat. Text runs on gemini-2.5-flash with thinking off (4-5s). Images are made on the server by `generate-images` (Cloudflare flux-1-schnell, then Gemini image; keys for Cloudflare sit in the private faces_secrets table) and stored in article-media. Pollinations is not used: anonymously it serves a weaker model with a watermark, and over its limit it serves a "Free limit reached" card. `usableImage()` hides any engine link that is still in the data. Before reporting a fix, run a real end-to-end on the live site and time it.

## Atlas (2026-10-29)
`/atlas` compares cultures: overlaps by human need, uniqueness by culture, and discovery of new expressions per culture. Tables are derived from the library in `src/lib/atlas.ts` (one culture name per culture via CULTURE_ALIASES; Hebrew and Latin spellings of one concept count once). Distillations come from the `culture-atlas` Edge Function (Gemini 2.5 Flash, thinking off) and are kept with the pasted image and notes in `culture_atlas`. Article creation lives in one place, `src/lib/create.ts`.

## Model output about cultures is verified outside the model (2026-10-29)
The first library expansion, created without review, added invented words, a Finnish curse, a Welsh word for vomiting, a slur and an echo of a Nazi-era slogan. The model's own "confidence" rated them high. Rule: any list of cultural expressions the model proposes is checked against an outside source before it can be created (`culture-atlas` checks English Wikipedia: own page = verified, mention = shown with the source, nowhere = rejected). Never bulk-create model suggestions without that check, and never report generated content as good without reading it.

## Two homes: GitHub Pages and Vercel (2026-10-29)
The site deploys to both, from main: https://anat1969.github.io/cultura-GH/ and https://culturearch.vercel.app (Vercel project cultura-gh; cultura-gh.vercel.app belongs to another project). Vercel builds with the same `/cultura-GH/` base as Pages, and vercel.json maps that prefix onto the root, so absolute paths saved in articles (`/cultura-GH/content/images/...`) work on both.

## Anat's corrections, 2026-10-29 evening
- Permanent saving always happens on its own. No "connect GitHub to save" button, no token, no key: every change goes to the shared Supabase table and bucket automatically, with a visible "נשמר" state and a retry when offline.
- Never crop an image. Frames take the image's own proportions; where a fixed box is unavoidable (cover, card) the whole image is shown over a blurred copy of itself. Generated images are square (1:1), like Anat's own prompts.
- Every concept has at least one image, free and at full quality: the same engines as faces-art (Cloudflare Workers AI flux, Gemini image when it has quota, Pollinations last), rendered server-side and stored in article-media.
- Every culture shows a small flag; every word shows its short meaning right under it.
- Each word carries its origin: time, place, figure, story, with the source (Wikipedia) or marked as a model estimate.
- Cultures are explored on a globe and on a time axis, grouped by region, continent, tradition and period.
- Search always matches keywords (every word of the query, in any field, ignoring niqqud and case).

## Learned building the world page (2026-10-29)
- Cloudflare's free allowance is 10,000 neurons a day, shared with faces-art: about 75-80 images at 6 steps. It resets at midnight UTC. When it is spent the frame waits (original script shown) and is filled on a later visit; never store a weaker image instead, because a stored image is never replaced.
- Gemini 2.5 Flash with thinking off sometimes slips a Cyrillic or Arabic letter into a Hebrew word ("בליסбоа"). generate-dimensions and concept-origin check for mixed scripts and ask again. To audit the library: the SQL regex `[א-ת][а-яА-Яء-ي]|[а-яА-Яء-ي][א-ת]`.
- A Wikipedia title is not proof of meaning: "Ubuntu" is a Linux system. concept-origin shows the model several candidate pages and it names the one about the cultural word, or none.
- The shared table is the library. Local copies of articles it no longer holds are dropped on sync (unless still waiting to be sent), so rejected articles cannot come back from one browser.
- SVG text anchors flip inside an RTL page; drawings use `direction="ltr"` and Hebrew still reads right to left.
- Never `pkill -f` with a pattern that also matches the shell's own command line: it kills the chain.

## From macro to micro: the five scales (2026-10-30)
Anat: culture is read through language and ideas, at every scale, in both directions. The app is organised as one ladder, shown at the top of every article (`ZoomLadder`):
1. **World** - where and when: globe and time axis (`/world`).
2. **Ancient civilization** - the deep root, from ARCHITAIP ("DNA תרבותי", https://architaip.vercel.app, repo ARCHITAIP-GH). `src/data/civilizations.ts` copies its eleven civilizations (archetype, chaos/order, five spatial vectors, colour) and maps countries to them; only direct lines, no forced ancestor. Each civilization links to `architaip.vercel.app/c/<id>`.
3. **Group** - region, continent, tradition, period, civilization or sentence order. Every group gets a reading from `culture-group`: the common denominator AND what each member keeps for itself, a tension axis, a language reading, an action and a haiku. Kept in `culture_atlas` (kind 'group', key `<by>|<group>`), read once.
4. **Language** - `src/data/languages.ts`: word order and gender (WALS Online, 2013), script and letter count (official alphabets), context (Hall, 1976, only where Hall placed the culture). Facts, hand-written, with the source on screen. What a structure means for a culture is shown as a reading, never as a fact.
5. **Word** - `concept-language` reads the English Wiktionary entry: parts, root, word family, what Hebrew lacks. Stored in `origin.lang`, marked wiktionary or model.
Text from the model follows Claude-GH docs/ai-text-standard.md and renders through `Rich` (`**bold**`, `==insight==`, numbers bold, a sentence per line).

## DNA certificate
- Metaphor: a lens that zooms from the globe to a single letter and back.
- Material: paper, ink and stone; a white ground, fifty shades of grey, black ink.
- Colour: the interface is monochrome (Anat, 2026-11-02). Colour belongs only to what it describes: images, flags, groups by evenly spaced hues, civilizations in ARCHITAIP's colours, and the yellow insight marker.
- Motion: the globe turns slowly, the ladder steps; nothing moves without meaning.
- Inspiration: the etymological dictionary and the museum wall text.

## Light, monochrome, image inside the text (Anat, 2026-11-02)
- Light is the default theme (key `culturearch_theme_v2`), tokens in `src/index.css` are pure greys (hue 0, saturation 0). Never add a hue to a UI token; `accent` is a dark grey.
- An image is never placed in a box of other proportions. It gets a column of its own, `FitImage mode="natural"`, full column width, no border, no veil, no gradient over it, and the text runs beside it (article: opening image beside the title, the Israel image beside "גשר לתרבות המקומית"; magazine: four spreads built the same way). On a phone it runs edge to edge.
- Text never sits on an image. Cards: the square image, then the title under it.
- Old interior frames still held Pollinations links (16:9, watermark). `usableImage()` hides them and `generate-images` treats them as empty, so they are redrawn square.

## The home page carries the idea (Anat, 2026-11-02)
"Some words have no translation, yet they have a place." `src/components/home/HomeIdea.tsx` walks it before asking anything: 1 a word in its own script, then its meaning, then its image (the lens turns every ~7s, pauses on hover, stands still with reduced motion); 2 a guess: the meaning shown, the culture chosen from three; 3 the five scales on one word as a narrowing lens; 4 the method (word, source, insight, space in Israel) with a city example; 5 the wall of every image, the numbers, a quote with its source and a haiku; 6 the create box. All drawn from the library. Hebrew and Jewish words stay out of 1 and 2: a Hebrew reader already has them.

## Ownership and logo
Anat's app: the logo "אד' ענת שטיבלמן A&I".

## Language of every reply (2026-11-02)
Every message to Anat is in Hebrew: replies, progress lines, reports from scheduled tasks and notification handling alike. English only inside code, commands and commit messages. Anat had to say "עברית תמיד!" after a run of English status messages.

## Atlas: icon, flag, image, A4 (Anat, 2026-12-06)
- Every English (or any) image prompt is preceded by its Hebrew essence in one sentence (`PromptWithEssence` in `src/components/PromptStudio.tsx`; article frames use `framePromptEssence`, atlas distillations `visual.distill`).
- Every concept carries a minimalist line icon of its human need in that need's own hue (`src/components/NeedIcon.tsx`, twelve evenly spaced hues; the icon is the legend), its image and its flag (`ConceptChip`). Every culture shows its flag (`CultureName`).
- Every concept has a printable article on one A4 sheet, the wide cultural view: word, origin, language, the same need in five other cultures, ARCHITAIP root, practice, bridge to Israel, levels of knowledge in the footer. `/print/:id`, `/print?need=`, `/print` for all; "שמירה כ-PDF" downloads it. The atlas opens on the "כל המושגים" tab.
- All A4 articles live in one place, `/articles` ("כתבות" in the top bar), because Anat could not find them inside the atlas: page-like cards (a miniature of the sheet), filtered by need and search, "קריאה", "הורדה כ-PDF" (`/print/:id?print=1` opens the print window once images load) and "המאמר המלא". The sheet has breadcrumbs, previous/next in one reading order (needs in fixed order, then name), and every article page links to its A4.

## Comparison articles and the cover (Anat, 2026-12-06)
- Articles also compare cultures: one A4 sheet per human need (`/compare/:need`, all twelve at `/compare`), in `src/pages/Compare.tsx`. The table of cultures, concepts and images comes from the library; the shared core, what each one stresses and brings, the axes where they part, insights and design come from the theme distillation in `culture_atlas`. A need never distilled is distilled on first open and saved; a reading whose core came back in English is read again. `/articles` opens on "השוואה בין תרבויות", with "מושג אחד, דף אחד" as the second kind.
- The site opens on a magazine cover (`/`, `src/pages/Cover.tsx`): the shared `<app-cover>` from AppOfApp-GH (`cover.js`, loaded in index.html) with this app's content and its own art. The art is built from the library: a masthead, one foreign word at a time (image beside its script, meaning and need, never text on the image), a drifting field of every word in its own script, and a contact sheet; it turns every 7s, pauses on hover, stands still for reduced motion, and reshuffles daily. "פתיחה" leads to the former home page, now `/open`; the app name leads to the cover.

## Culture portraits and the cover film (Anat, 2026-12-07)
- Articles also portray one culture against the rest: one A4 sheet per culture (`/portrait/:culture`, all at `/portrait`), in `src/pages/Portrait.tsx`: essence, five faces, three signatures, a need-by-need table of what it keeps and what the others do, insights and blind spots, its ARCHITAIP root and its language. The reading is the `culture:<culture>` distillation in `culture_atlas`, distilled on first open. `/articles` has three kinds: comparison, portrait, concept.
- The cover film sits in `<app-cover>` (`video` in Cover.tsx): made with anat-demo-video (`demo.cjs`, film style), narration by Gemini TTS voice Aoede at 1.2 burned into the file, music `drive` (the lively tunes were taken by other films). Narration comes from this project's own `narrate` Edge Function (free GEMINI_API_KEY, anon JWT, 400 characters a line), the same answer shape as musicprompt-tts, so `tts-gemini.py` works against it with an `Authorization: Bearer <anon>` header and no private token. Remake the film after a large change to the screens.
- The A4 articles are also kept as PDFs in Drive: מאמרים / מרחבי תרבות.
