---
name: marketing-video
description: "Build a marketing, promo, launch or explainer video as code — product demos, feature reveals, campaign films, localised variants and A/B tone cuts. Use whenever the deliverable is a short video that has to sell, explain or launch something, for any product, in any language, for social / messaging / site embed. Starts by agreeing voice-vs-music-vs-silent and OSS-vs-paid with the user, defaults to open-source audio, and covers the script, claims discipline, audio-owned timing, the live-DOM product surface, multi-cut architecture, verification and delivery encoding. Built against HyperFrames; the architecture transfers to any code-video framework."
---

# Marketing video

A marketing film is not a demo. A demo answers *how does it work*; a film answers
*why should I care, in the four seconds before I scroll*. Everything below serves
that difference.

This skill is framework-agnostic in principle and written against **HyperFrames**
in practice (HTML compositions, headless-Chrome render, seek-safe timelines). The
architecture transfers to Remotion or any code-video framework; the rules about
scripts, claims, timing ownership and verification transfer everywhere.

Before writing composition HTML, load the HyperFrames skills for the contract you
are building against: **`hyperframes-core`** (composition structure, `data-*`
timing attributes, tracks, deterministic-render rules), **`hyperframes-animation`**
(motion patterns, scene blueprints, the GSAP/Lottie/Three runtimes) and
**`hyperframes-cli`** (build, check, render, publish). For anything that resolves
into a *file* — voice, music, SFX, imagery, LUTs — use **`media-use`**; it owns
the actual generation and licensing ledger. This skill owns the decisions those
skills execute.

---

## 0. Agree the shape before you build

Ask first. These answers change the architecture, not the polish — discovering
them late means rebuilding, because audio ownership of timing (§5) and the
multi-cut layout (§4) are both decided here.

### Does this film need a voice?

Three valid answers, and the obvious one is usually wrong.

| Choice | When it wins | What it costs |
|---|---|---|
| **Music only** | Feed/social autoplay, muted-first viewing, cuts under ~20s | Nothing. Headlines already carry the message |
| **Voice + music** | Explainers, launches, anything where a claim lands better spoken | Timing becomes audio-owned (§5) — a whole extra pipeline and review loop |
| **Silent** | Looping site embeds, in-app hero, screens with copy beside them | Nothing, but you lose the rhythm music gives |

**Do not default to voiceover because it feels more finished.** §3 already
requires that someone with sound off gets the entire pitch from display type
alone. The film must work silent regardless — so voice is an amplifier, never the
carrier. A music-only cut that respects §3 beats a narrated one that hides the
message in audio nobody hears.

If the answer is music-only or silent, **skip §5's audio-owned timing entirely**
and author beat durations directly. That is the one place this skill's "never
hand-write durations" rule is suspended, because with no narration there is
nothing for the picture to obey.

### Free/OSS or paid?

**Default to OSS and ship something real.** Offer paid tiers as a named upgrade
with a concrete reason ("the OSS voice mispronounces your product name"), never
as a prerequisite. A user who has not supplied credentials still gets a finished
film.

Ask for credentials only at the moment they become necessary, name exactly which
service and why, and take them as an environment variable or keyring entry —
**never inline in a file, never committed, never echoed back in logs**. If a key
is absent or rejected, say so plainly and fall back to the OSS path rather than
failing the build.

### The other two questions

- **Aspect and length.** 9:16 for feed/stories, 16:9 for site embed, 1:1 where
  both must work. Length follows the channel, not the script — decide it before
  the script so the script is written to fit.
- **Language(s) and tone.** More than one locale means the multi-cut architecture
  in §4 from the start; retrofitting it is expensive. Tone variants (calm vs
  urgent) are cuts too.

Ask these four as one short round of questions, not an interrogation spread
across the build. Then state the plan back in two lines and start.

---

## 1. The load-bearing rule: recreate, never screen-record

The single biggest quality lever is refusing to build the film out of screenshots
or screen recordings of the product.

**A bitmap has no state.** A screenshot of a cart and a screenshot of a
cart-with-one-more-item are two unrelated images; the only transition physics
allows between them is a cross-fade or a pan. That is why screenshot-built promos
all look the same — their entire motion vocabulary collapses to three moves: a
slow zoom, a text rise, and a pop-in.

**Rebuild the product surface as live markup.** Then every state change in the
film is a real state change: a list scrolls, a required field gates a button, an
item flies into a cart, a total rolls digit by digit, a balance flips to zero.
None of those exist in a screenshot cut, and each of them is the kind of moment a
viewer actually remembers.

Secondary wins, all real: text renders at native resolution instead of being
resampled from a crop; layout is `flex`, not hand-computed pan offsets over a
bitmap; a copy change is a re-render instead of a re-capture; and the asset
budget drops by an order of magnitude.

### The honesty rule that makes this safe

> The recreation may simplify, restyle and enlarge. It may never show something
> the product cannot do.

Three corollaries worth stating explicitly:

- **Enlarging is mandatory, not optional.** Real app UI at 1080×1920 has ~14px
  body text, which is illegible in a phone-held WhatsApp thread. You *must*
  re-scale type. So the recreation is not a compromise you tolerate — it is the
  only legible option.
- **Simplifying by omission is fine; inventing is not.** Leaving a row out of a
  sheet is honest. Adding a tax line the product does not produce is not.
- **Keep genuine photographic content as image assets.** Recreate layout and
  interaction; crop the real dish photos, the real QR, the real room out of your
  captures and drop them in. Hybrid is correct, not lazy.

### Where a real recording still earns its place

One shot, late, near the CTA, as a proof-of-truth stamp. That answers "is this
the actual product?" completely, and costs one shot instead of nine.

---

## 2. Claims discipline — do this before writing a word

Marketing copy about a real product is a legal and reputational surface. Build a
**claims ledger** before the script, and never write outside it.

| Column | Contents |
|---|---|
| Claim ID | `C-01`, `C-02`, … so beats can cite them |
| Approved wording | the exact sentence the film may assert |
| Evidence | the shipped behaviour or public page that backs it |
| Guardrail | the specific overreach this claim invites |

Plus an explicit **prohibited list**: quantified savings, ROI, guaranteed
outcomes, "free forever", named competitors, invented testimonials, automatic
reconciliation of anything financial. Whatever your domain's version of these is.

Then the discipline that makes an urgent film possible inside a strict ledger:

> **Urgency comes from the problem, not from the claim.** The problem is
> narrative and needs no evidence. Spend real screen time on the pain the viewer
> already recognises, and let the single strongest permitted fact do the
> commercial work.

If the ledger allows exactly one hard commercial fact, that fact is your hook —
move it as early as the story allows and repeat it at the close.

Every beat in the beat sheet carries its claim IDs and a **failure test**: one
sentence describing what would make the beat wrong. Write the failure test before
the beat, not after.

---

## 3. Structure: what a promo owes a scrolling viewer

Muted autoplay is the default condition. Design for it:

1. **Headlines carry the message; voice-over is support.** Someone with sound off
   must get the whole pitch from display type alone.
2. **The first 1.5 seconds decide everything.** Open on recognition or on a
   number — never on a logo, never on a slow establishing shot.
3. **Recognition → diagnosis → reveal → proof → close** is the reliable spine.
   Recognition earns the right to the diagnosis; the diagnosis earns the reveal.
4. **The commercial fact lands early.** In a 45s film, past ~11s is too late.
5. **Give the product surface ~40% of screen time, not 70%.** Kinetic type makes
   the argument; UI is the evidence, not the narrator.
6. **Every beat moves.** No locked-off shots. Run a slow camera for the full beat
   so no sampled frame is ever static.
7. **One focal element per beat.**
8. **Show the length up front.** A progress hairline is worth its 6px on WhatsApp.

### Devices that only live DOM makes available

Reach for these before reaching for another cross-fade:

- **Match cut** — the same number or element persists across a cut, FLIPping from
  one surface to another (guest total → owner check). The highest-value move
  available; it requires the number to be a DOM node.
- **Odometer** — a value rolling digit by digit rather than swapping.
- **Gated control** — a disabled button becoming enabled *because* the user did
  something. Demonstrates a rule, not just a screen.
- **Object flight** — an item arcing from where it was to where it went.
- **Continuous camera over one large surface** instead of cut-to-cut, so places
  feel spatially connected.

---

## 4. Architecture: one animation pass, many films

The moment anyone says "and a Hindi version" or "let's A/B two tones", a
one-film-one-project layout collapses. Separate the three things that vary from
the one thing that doesn't.

```
beats/            choreography + product surfaces   ← shared, never forked
cuts/<id>.json    script + on-screen copy + locale + beat order
voice/<id>/       narration, TTS output, timing.json, program.wav
compositions/     GENERATED for the current cut
index.html        GENERATED for the current cut
```

A **cut** = what is said + what is written on screen + which beats + in what
order. A **beat** = motion and product surface, language-neutral.

Six films then cost one animation pass. That is the whole point.

### Substituting copy safely

Address copy targets **by element id** and replace inner content. Two rules keep
the substitution from breaking:

- A copy target must not contain a nested element of the same tag — the lazy
  regex terminates on the first closing tag. Use `<em>` (not
  `<span class="accent">`) as the in-copy highlight carrier, and style `em` in
  the stylesheet.
- Give every swappable string an id, including eyebrows, chips, button labels,
  URLs and plan names. Anything you forget will silently ship in the wrong
  language.

### Rescale the choreography to the cut

**This is the non-obvious one.** The same line is 2.7s in one language and 3.4s
in another, and a different tone reorders beats entirely. A timeline authored for
one duration will either freeze on its last frame or — far worse — get cut off
mid-payoff.

After patching the beat's duration, rescale its timeline to match:

```js
tl.totalDuration(<actual beat duration>);
```

That scales every tween and every gap proportionally, so relative timing — the
entire point of the choreography — survives. Without it, a cut whose confirm beat
runs 1.4s shorter simply loses the moment the film was built around.

### One cut in the working tree at a time

Build → render → build the next over the top. Multiple root compositions in one
project is a lint error, and per-cut subdirectories break every relative asset
path. Serial is correct here; the expensive step (TTS) is cached per cut anyway.

---

## 5. Timing flows one way: audio → timing → picture

*Applies only to voiced cuts. If §0 settled on music-only or silent, author beat
durations directly and skip to §6.*

### Sourcing voice and music: OSS first

Resolve every actual file through **`media-use`** — it owns generation, caching
and the licensing ledger. This section decides *what to ask it for*.

**Voice.** Start local and free. Modern OSS TTS is good enough for most promo
work, costs nothing per iteration, and — because it runs locally — lets you
regenerate a line forty times while tuning pacing without watching a bill.

| Tier | Typical use |
|---|---|
| **OSS, local** (Piper, Coqui XTTS, and similar) | Default. Fast, free, offline, unlimited retakes. XTTS-class models also clone a supplied reference voice |
| **Hosted premium** (ElevenLabs, OpenAI, Azure/Google/Polly) | Only when OSS demonstrably falls short — usually prosody on long sentences, or a brand/product name the local model mangles |

Escalate for a stated reason, not on principle. Say which line failed and how,
then ask for the credential. Cost is per-character on every tier, so lock the
script before you spend — never iterate pacing against a paid endpoint.

**Music.** The licence matters more than the track. Anything shipped publicly
needs a licence that survives commercial use.

| Tier | Typical use |
|---|---|
| **Free / open-licence libraries** (CC0 and CC-BY pools, platform audio libraries) | Default. Check attribution terms and record them |
| **Generative, local** (MusicGen-class models) | When you need a specific length or mood and cannot find it. Free, unlimited, no attribution |
| **Subscription libraries** (Epidemic, Artlist, and similar) | When the brand needs a distinctive, unmistakably-not-stock bed |

Whatever the source, **record the track, its licence and any attribution
requirement in the project's media ledger.** A film whose licence you cannot
name is a film you cannot ship.

**Never commit credentials.** Environment variable or keyring, referenced by
name. If a key is missing, fall back to OSS and say so — never stall the build
waiting for one.

### The pipeline

Never hand-write beat durations. The pipeline is:

```
narration.json → TTS per line → trim to real speech → normalise per line
              → lay out with deliberate gaps → timing.json → compositions
```

Details that matter:

- **Trim before placing.** TTS pads every line with leading and trailing silence.
  Placing untrimmed clips wastes seconds across a film and reads as a slow,
  unconfident edit.
- **Normalise per line, not just on the master.** A master-only pass targets
  integrated loudness, which on a VO piece with deliberate gaps is dragged down
  by the gaps — chasing it only crushes speech that already sits right.

### Voice consistency — the failure everyone ships once

The complaint arrives as *"the voice goes lighter partway through."* It has two
causes and you almost certainly have both.

**Cause 1 — your own direction asked for it.** When each line carries its own
delivery note to the TTS model, notes like "Soft.", "Quiet", "then silence",
"soften into it" get obeyed. The model reads that line at lower projection, and
**no downstream processing puts vocal energy back** — you can match LUFS exactly
and the line still sounds like someone stepped away from the microphone.

The fix is a standing rule in the top-level direction, applied to every cut:

> **CONSTANT PROJECTION** — every line is spoken at the same distance from the
> mic with the same vocal energy. Vary pace, emphasis, warmth and where the
> pauses fall; never volume or breathiness. A line that should feel quieter gets
> there by slowing down, not by backing off.

Per-line notes then shape *intent*, never *level*. "Settled, not hushed — hold
the level and let the pause do the closing" gets you the feeling without the
energy drop.

**Cause 2 — one loudnorm pass only approximates.** A single `loudnorm` runs in
dynamic mode and lands near, not on, the target. Measure it: across one cut it
left individual lines ~4 dB apart. Do this instead:

1. a gentle compressor first (`acompressor` around 2.5:1) to even projection
   *within* each line, so a soft take and a firm take arrive with comparable
   energy rather than comparable peaks;
2. **two-pass loudnorm** — measure with `print_format=json`, then apply with the
   `measured_*` values and `linear=true` for an exact gain.

**Always verify numerically, not by ear alone.** Print mean level per line before
shipping; outliers are obvious in a table and easy to miss in a mix:

```bash
for f in work/b*-trim.wav; do
  ffmpeg -i "$f" -af volumedetect -f null - 2>&1 |
    awk -v N="$f" '/mean_volume/{printf "%-28s %s dB\n", N, $(NF-1)}'
done
```
- **Gaps are pacing, and they are per-beat.** Tight through the hook, a breath
  before the reveal and before the CTA.
- **Picture leads narration** by ~0.25s. The image arrives, then the line.
- **Duck music under voice** with a sidechain compressor, not a fixed level.
  Moderate ratio — heavy ducking reads as dropouts between lines.
- **SFX mark only state changes.** A sound for every animation is noise.
- Regenerating the audio must re-time the picture automatically. If a copy edit
  requires you to hand-adjust a beat length, the pipeline is wrong.

---

## 6. Localisation: write it, don't translate it

A translated script sounds translated. Commission the film again in the target
language, from the same brief.

- **Register beats vocabulary.** Use the words practitioners actually use, not
  the dictionary's. *Illustrative case — a restaurant-trade product in Hindi:*
  owners speak Hinglish about
  their own trade — `ऑर्डर`, `टेबल`, `कमीशन`, `बिल`, `ऐप`, `UPI` arrive in
  English because that is what those things are called on a real floor.
  Sanskritising them produces something that reads like a government notice.
- **Use what the language does better.** Some ideas land harder in the target
  language than the source — deference, shared-trade feeling, absolution
  ("nobody is at fault"). Build the beat around those instead of around a literal
  rendering of the English line.
- **Sentence rhythm differs, so beat lengths differ.** This is fine and expected —
  it is exactly what §4's `totalDuration()` rescale exists to absorb.
- **Type needs its own scale.** Devanagari carries matras above and below the
  baseline: drop display sizes a step, open line-height, and drop uppercase
  transforms entirely (many scripts have no case). Do the same audit for any
  non-Latin script.
- **Localise your own narrative props; leave the product UI alone.** Tickets,
  diagram nodes and annotations are yours — translate them. The product's own
  interface stays in whatever language the captured build actually ships, unless
  you have verified the localised UI exists.
- **Keep numerals, prices, table codes and the brand in Latin** inside a
  non-Latin cut. Nobody transliterates a price.
- **Captions need their own splitter.** Sentence punctuation differs — Devanagari
  uses the danda (`।`). A splitter that only knows `.` `?` `!` emits one
  unreadable slab.

### Audit your own output for translationese

Writing "natively" is an intention; verify it as an outcome. Read every line back
and ask *would a person in this trade say this, or is it an English sentence
wearing another script?* The tell is a phrase that is grammatical but that nobody
reaches for. Real examples caught on the second pass:

| Shipped first | Problem | Rewritten |
|---|---|---|
| `बीच की कड़ी` for *handoff* | dictionary-correct, nobody says it | `तालमेल` (coordination) |
| `बस एक आवाज़ है` for *is a shout* | literal image, not an idiom | `शोर में कहीं दब जाता है` (buried in the noise) |
| `भीड़ भरा फ्लोर बात भूल जाता है` | floors do not forget — English personification | `भीड़ में बात कहीं रह जाती है` |
| `उसी चलते बिल में` for *running check* | calque of the English adjective | `उसी बिल में जुड़ता जाता है` |

If you do not speak the target language well enough to make this call, say so and
get a native reader — it is cheaper than shipping a film that sounds foreign to
the people it is for.

---

## 7. Layout rules that survive contact with a real frame

Learned by failing checks and by staring at rendered frames:

- **Reserve bands, and keep content out of them.** A scrim behind display type
  and a caption band at the bottom each own a stripe of the frame. Anything
  informational placed inside a scrim comes back at ~1:1 contrast; anything
  *interactive* placed under the caption band means the one interaction in that
  beat plays out behind a caption card.
- **Full-screen fills go on a full-bleed child, never the composition root.**
  Frame compositing can drop the root's own background and render black.
- **Colour inheritance crosses your mental model.** A modal that is a *sibling*
  of the product surface inherits the film's palette, not the product's. Any
  string without an explicit colour renders near-white on a white card. Set
  colour explicitly on every product-surface container.
- **Size the root and every ancestor.** A `height:100%` child of an unsized
  parent collapses to zero and piles content into the top-left.
- **Measure a sheet against its content.** Guessing produces a CTA that falls
  past the frame edge — and the CTA is the point of the sheet.

---

## 8. Determinism and seek-safety

Rendering seeks to arbitrary times. Anything time-of-evaluation dependent
produces frames that differ from what preview showed.

- **`fromTo` defaults to `immediateRender: true`.** Any tween whose *from* state
  is visible paints that state at build time — i.e. from frame zero. Every tap
  ring, flying object and press animation needs `immediateRender: false`. This is
  the single most common bug in this whole domain.
- **State flips are stacked layers cross-faded**, never tweened
  `background-color`. Exact at every sample.
- **Odometers translate the strip, never the digits.** Animating the first digit
  moves one glyph out of the window and leaves the column blank. And if a value
  must roll *forward* through a wrap (577 → 726), the strip needs two full
  0-9 runs — an 11-cell strip has to run backwards to land.
- **Reserve height; don't tween it.** Animating height from 0 clips glyphs
  mid-animation. Reserve the space and fade/slide the content in.
- **No render-time clocks, no unseeded randomness, no infinite repeats, no
  runtime geometry reads** (`getTotalLength()` during a seek is a render-time
  read — write the number down instead).
- **Ids must be unique across the assembled page.** Prefix per composition.
  Duplicate media ids render blank.
- **Track indices must ascend strictly over time**, or the outgoing beat draws on
  top of the incoming one through every transition.

---

## 9. Verification

Automated checks and your eyes catch different things. You need both.

**Run the checker** — lint, runtime, layout, motion, contrast — and drive it to
zero errors. When it reports an overlap that is genuinely intentional (content
under a scrim, a modal over a board, two cross-fading states), *declare* it with
the framework's allow-occlusion / allow-overlap attributes rather than leaving it
implicit. Declaring is documentation; suppressing is not.

**Then look at rendered frames.** Extract a frame from every beat, tile them into
contact sheets, and actually read them. In this domain the following classes of
defect passed a green check and were caught only by looking:

- ghosted text from an inherited colour
- an element mid-fade sitting on top of the thing it was annotating
- a state label contradicting the button beside it ("Pending … Confirmed")
- a dialog cutting a stats row in half
- a sheet clipping its own most valuable line
- a tap ring landing behind a caption

**Check continuity across beats.** Fix one set of facts — names, prices, order
numbers, totals — and verify every beat agrees. Screenshot-stitched films are
especially prone to this: two captures taken minutes apart can disagree about
what the user selected, and the cross-fade between them silently changes the
story mid-beat.

---

## 10. Delivery

- **Master at full resolution**, deliver a separate encode per channel. Never
  hand someone the master for WhatsApp.
- **Vertical 1080×1920** for messaging and stories; 720×1280 for the delivery
  file.
- **WhatsApp**: H.264 high profile, CRF ~23 for quality work, `+faststart`,
  AAC 160k, `yuv420p`. Expect a few MB for under a minute — well inside limits,
  and quality matters more than shaving megabytes.
- **Burn in captions.** Autoplay is muted and platform captions are unreliable.
- **Name files so a human can pick one**: product, cut, tone, dimensions.

### Frame 0 is the poster — design it

Messaging apps and most feeds show **the first frame** as the thumbnail. Films
conventionally fade in from black, so the default thumbnail is a black rectangle.
Every unopened send looks broken, and nobody can tell what they are about to
watch.

Do not solve this with a separate poster image — there is usually nowhere to
attach one, and a WhatsApp send carries the video alone. Solve it *inside* the
video:

- **Prepend a short designed card**, ~0.6s, that dissolves into the opening beat.
  Long enough to be the thumbnail, short enough that nobody feels they sat
  through a title card.
- **Nothing on that card animates in.** Every element is at its final state at
  t=0, because t=0 *is* the deliverable. A card that fades up has a black frame 0
  and you are back where you started.
- **Put the pitch on it**: brand lockup, the film's hook line, the one commercial
  fact, and a play affordance so it reads as a video rather than an image.
- **Shift everything else** by the poster hold — clips, captions and the audio
  start — and extend the root duration to match. This is a build-step concern,
  not something to hand-edit per cut.
- An `attached_pic` cover stream is optional belt-and-braces; most players ignore
  it, and it complicates the encode (a single `-vf` will try to scale the cover
  too). Frame 0 is what actually gets read.

---

## 11. Working order

1. Agree voice/music/silent, OSS-or-paid, aspect, length and locales (§0).
2. Claims ledger and prohibited list.
3. Beat sheet: job, focal element, on-screen copy, VO, claim IDs, failure test.
4. Script per cut — written, not translated, for each locale.
5. TTS → trimmed, normalised audio → `timing.json`.
6. Beats: choreography and live-DOM product surfaces, once.
7. Cut configs: copy, locale, beat order.
8. Build → check → **look at frames** → fix → re-render.
9. Encode per channel, name clearly.
10. Write down what the frames taught you. That is what makes the next film
   faster, and it belongs in this skill.
