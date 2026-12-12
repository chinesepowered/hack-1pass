---
name: Secret Santa
description: Share access, not passwords. The North Pole Post Office, where every request is a letter to Santa and every result comes back postmarked.
colors:
  red: "#c8102e"
  red-hover: "#a90d26"
  red-shell: "#b30f29"
  red-shell-2: "#8c0b20"
  red-tint: "#fdecef"
  red-rule: "#f0b7c1"
  on-red-2: "#ffe3e7"
  navy: "#14213d"
  ink-2: "#4a5878"
  ink-3: "#5f6b88"
  paper: "#ffffff"
  paper-2: "#f5f6fa"
  rule: "#e3e7f0"
  rule-2: "#c9d0e2"
  gold: "#f2b233"
  gold-edge: "#d99a1e"
  gold-tint: "#fff6de"
  gold-ink: "#7a5200"
  pine: "#1e6b4a"
  pine-tint: "#e7f3ec"
  pine-rule: "#b7dcc8"
  blue: "#2457c5"
  blue-ink: "#1d4596"
  blue-tint: "#eaf0fc"
  blue-rule: "#c3d3f3"
typography:
  scene-display:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "98px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0.02em"
  headline:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.02em"
  wordmark:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "27px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0.045em"
  letter-title:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.04em"
  section-title:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.07em"
  salutation:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1
  tally-figure:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 0.9
  ink-stamp:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.07em"
  title:
    fontFamily: "Barlow, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16.5px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Barlow, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Barlow, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.2
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, Liberation Mono, monospace"
    fontSize: "11.5px"
    fontWeight: 400
rounded:
  stamp: "4px"
  tag: "5px"
  sm-control: "6px"
  sm: "7px"
  envelope: "8px"
  md: "10px"
  count: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "38px"
  button-primary-hover:
    backgroundColor: "{colors.red-hover}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "38px"
  button-go:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
  button-gold:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
  button-danger:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.red}"
    rounded: "{rounded.sm}"
  button-danger-hover:
    backgroundColor: "{colors.red-tint}"
  button-sm:
    rounded: "{rounded.sm-control}"
    padding: "0 11px"
    height: "31px"
  topbar:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
    padding: "10px 22px 18px"
    height: "70px"
  pill-sponsor:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "32px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.md}"
    padding: "16px 16px 14px"
  envelope:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.envelope}"
    padding: "14px 16px"
  envelope-awaiting:
    backgroundColor: "#fffdf5"
    rounded: "{rounded.envelope}"
    padding: "13px 15px"
  ink-stamp:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    typography: "{typography.ink-stamp}"
    rounded: "{rounded.stamp}"
    padding: "4px 7px 3px"
  ink-stamp-good:
    backgroundColor: "{colors.pine-tint}"
    textColor: "{colors.pine}"
  ink-stamp-warn:
    backgroundColor: "{colors.gold-tint}"
    textColor: "{colors.gold-ink}"
  ink-stamp-bad:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red}"
  ink-stamp-bot:
    backgroundColor: "{colors.blue-tint}"
    textColor: "{colors.blue-ink}"
  tag:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sm}"
    padding: "8px 11px"
    height: "40px"
  toast:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    rounded: "{rounded.envelope}"
    padding: "12px 15px"
  toast-bad:
    backgroundColor: "{colors.red}"
---

# Design System: Secret Santa

## Overview

**Creative North Star: "The North Pole Post Office"**

Access travels by post and the password never does. Every surface is a sorting office counter: a postal red shell, an airmail stripe running under the counter's edge, and snow-white paper laid on top in navy ink. A request is a letter from an elf, a shared account is a perforated postage stamp, and the moment Santa delivers, a red rubber postmark strikes the envelope. The world borrows the working materials of a post office (stamps, cancellation waves, double-ruled ledgers, ink stamps, "Return to sender") rather than the decorations of a holiday, so the charm always carries information.

The world was chosen to replace an earlier red-and-white candy-cane theme, which is its anti-reference, and it equally refuses the gray security dashboard of metric cards. Status is not a colored dot on a tile; it is a stamp inked onto a letter, and the only big number on the dashboard is the receipt's "Passwords sent by post: 0".

Motion is the post office at work: letters slip into the mailbag, ink stamps strike with an overshoot, a fresh feed line dries from gold to white, and Capy Claus's sleigh crosses the top bar once, only when something is delivered. Falling snow drifts behind the paper on a fixed canvas. All of it switches off under reduced motion.

**Key Characteristics:**
- Postal red shell, airmail stripe band, white paper cards in navy ink.
- Barlow for every UI word; Barlow Condensed caps for the wordmark, section titles, letter titles and ink stamps.
- Status as ink: bordered, uppercase, condensed stamps, never filled pills or dots.
- One authored SVG vocabulary: a 24px line icon set, the perforated stamp, the red postmark, the receipt seal.
- Gold means "waiting on you", pine means delivered, blue means in Santa's hands and 1Password, red means refused or the primary action.

## Colors

A post office palette: one saturated postal red, one airmail navy ink, and three status inks (stamp gold, pine, airmail blue), each with a tint for paper backgrounds and a rule for borders.

### Primary
- **Postal Red** (#c8102e): the counter (top bar), the primary button, the postmark, "Return to sender", refusals, wordmarks on paper, section title icons, the text caret and checkbox accent. Hover deepens to **Red Hover** (#a90d26).
- **Red Shell** (#b30f29 to #8c0b20): the page body, a fixed vertical gradient the paper cards sit on. Secondary text on red uses **On-Red Rose** (#ffe3e7, 4.8:1).

### Secondary
- **Airmail Navy** (#14213d): all ink on paper (text, section titles, the focus ring, toasts, the active stepper stop) and the navy band of the airmail stripe. The `--ink` variable aliases it.

### Tertiary (status inks)
- **Stamp Gold** (#f2b233, edge #d99a1e, tint #fff6de, ink #7a5200): waiting on the owner. The awaiting envelope's 2px border, the ask divider, rotate notes, the gold button, warnings, and `::selection`. Gold text always uses the dark Gold Ink, never the stamp gold itself.
- **Pine** (#1e6b4a, tint #e7f3ec, rule #b7dcc8): delivered and safe. The receipt's zero and its seal, the "go" button, good ink stamps, the "no password" note, the live dot.
- **Airmail Blue** (#2457c5, ink #1d4596, tint #eaf0fc, rule #c3d3f3): in Santa's hands, Grok Bot, 1Password, links, the spare key panel and keylines.
- **Red Tint / Red Rule** (#fdecef / #f0b7c1): refused envelopes and danger buttons.

### Neutral
- **Paper** (#ffffff): cards, envelopes, inputs, stamps.
- **Paper 2** (#f5f6fa): quotes, tags, empty states, count chips.
- **Rule** (#e3e7f0) and **Rule 2** (#c9d0e2): hairlines between rows, and control and envelope borders respectively.
- **Ink 2** (#4a5878) secondary text; **Ink 3** (#5f6b88) timestamps, handles, placeholders.

### Named Rules
**The Stamp Gold Rule.** Gold appears only where the owner has something to do (awaiting letters, rotate notes, the waiting tally). If gold is on screen, there is an action waiting.

**The Airmail Stripe Rule.** The red, white, navy, white diagonal stripe (`--airmail`, 11/5/11/5px at -45 degrees) marks the edge of the counter and anything in transit: the top bar's bottom edge, sign-in and spare-key cards, modals, the elf's letter form, and envelopes in Santa's hands. It is a border, never a fill behind text.

## Typography

**Body Font:** Barlow (self-hosted, 400 to 700), with system-ui fallbacks. A grotesque with a slight engineered warmth; it carries every sentence, button and form label.
**Display Font:** Barlow Condensed (self-hosted, 600 to 800, italic 600), always in caps except headlines on paper and the "Dear Santa," salutation. It is the voice of signage, ledgers and rubber stamps.
**Mono:** the platform monospace stack, for audit hashes, codes and invite links only.

### Hierarchy
- **Scene Display** (Barlow Condensed 800, 98px, 0.95, 0.02em, caps): video scene card headlines only; the card wordmark runs 150px.
- **Headline** (Barlow Condensed 800, 27 to 30px, 1 to 1.05): modal titles, the elf greeting, "gone" and spare-key headings.
- **Wordmark** (Barlow Condensed 800, 27px, 0.95, 0.045em, caps): SECRET SANTA in the top bar (23px under 560px, 34px in red on sign-in cards).
- **Letter Title** (Barlow Condensed 800, 21px, 0.04em, caps): the action names on the elf's airmail letters.
- **Section Title** (Barlow Condensed 800, 19px, 1, 0.07em, caps): panel names (Sleighs, Elves, Mailbag, Postmarks, The List), over a 3px double rule.
- **Salutation** (Barlow Condensed italic 600, 22px, red): "Dear Santa," above the letter textarea, and the "starring Capy Claus" credit on scene cards.
- **Tally Figure** (Barlow Condensed 800, 34px, 0.9): the receipt's password count; 24px for the elf's running total.
- **Ink Stamp** (Barlow Condensed 700, 13px, 0.07em, caps): status stamps and ledger column heads (12.5px, 0.08em).
- **Title** (Barlow 700, 16.5px, 1.3): envelope subjects; sleigh and elf names run 15.5 to 17px at 700.
- **Body** (Barlow 400, 14.5px, 1.45): base text and quotes (1.5 in quotes, max 70ch in the receipt proof).
- **Label** (Barlow 600, 13px): form labels, tags (12.5px, 500), feed authors, hints.

### Named Rules
**The Condensed Caps Rule.** Barlow Condensed speaks only as signage or stamp: wordmark, section titles, letter titles, ink stamps, tallies and headlines. Sentences, buttons and inputs are always Barlow.

## Layout

The owner dashboard is a max 1680px sorting office with 18px gutters (24px side padding): a full-width perforated receipt line, then three columns (340px left for Sleighs and Elves, a fluid Mailbag, 372px right for Postmarks and The List) with 18px gaps. At 1360px the right column drops below and splits into two; at 900px everything stacks and the Mailbag moves first so the Approve button leads on a phone; at 560px gaps tighten to 14px and padding to 12px.

The elf portal is a single 560px column (16px gaps, 14px side padding) built for a 400px phone: greeting card with Capy Claus, the airmail letter, then the elf's own letters under a white-on-red section title.

Spacing runs on a loose 4px rhythm (4, 6, 8, 10, 12, 14, 16, 18, 24); rows inside panels are separated by 1px Rule hairlines with 13 to 14px vertical padding rather than boxed sub-cards. The top bar is sticky, 70px tall (62px on phones) including its 8px airmail edge.

## Elevation & Depth

Paper sits on the red counter with a warm, red-tinted ambient shadow; nothing on the paper itself floats. Elevation comes from three levels: the counter (red shell), paper (cards, receipt, letters), and lifted paper (toasts, modals, spare-key card).

**Shadow Vocabulary:**
- **Paper** (`0 1px 1px rgba(20,33,61,0.08), 0 14px 30px -12px rgba(48,0,12,0.6)`): every card on red.
- **Lift** (`0 2px 4px rgba(20,33,61,0.12), 0 22px 44px -14px rgba(48,0,12,0.65)`): toasts, modals, spare-key card.
- **Counter Edge** (`0 10px 22px -10px rgba(40,0,8,0.7)`): the sticky top bar.
- **Receipt** (`drop-shadow(0 12px 18px rgba(48,0,12,0.45))`): a filter, so the perforated mask casts its own shadow.
- **Button Glow** (`0 8px 16px -8px` in the button's own color at 0.75 to 0.8): filled primary, go and gold buttons only.
- **Stamp** (`drop-shadow(0 1px 1.5px rgba(20,33,61,0.22))`): postage stamps.

### Named Rules
**The Paper On The Counter Rule.** Shadows are soft, tinted toward the red shell and fall downward; envelopes inside a card stay flat with a Rule 2 border. No hard offset shadows.

## Shapes

Gently rounded paper (10px cards and modals, 8px envelopes and toasts, 7px controls, 6px small buttons and quotes, 5px tags, 4px ink stamps and the receipt) with circles reserved for avatars, stepper stops and postmarks. Borders do the structural work: 1px hairlines, a 1.5px currentColor ring on ink stamps, a 1.5px dashed border on empty states and the Demo pill, a 3px double rule under section titles and ledger heads, a 3px double ring on feed icons, and 5 to 7px airmail border-boxes on things in transit.

Postal forms recur as shapes: scalloped perforation (the SVG stamp edge and the receipt's radial-gradient mask), the double-ring postmark with cancellation waves, and the slightly rotated rubber stamp (postmark -9 degrees, Return to Sender -7 degrees, receipt seal -8 degrees, the by-sleigh label +2 degrees).

## Components

### Buttons
Solid, compact, unmistakable. 38px tall, 0 15px, 7px radius, Barlow 600 14px, 1px border, 0.15s transitions on the house ease-out, a 1px press on active, 0.55 opacity when disabled.
- **Primary** (Postal Red, white text, red glow): the one main action, such as Approve. Hover to Red Hover.
- **Secondary** (white, navy text, Rule 2 border): hover darkens the border to navy.
- **Go** (Pine, white) and **Gold** (Stamp Gold, navy text, gold edge): confirming and owner-attention actions.
- **Danger** (white, red text, Red Rule border): Remove and Decline; hover fills Red Tint.
- **Small** (31px, 0 11px, 6px radius, 13px). On the red top bar buttons turn transparent with a 50% white border.

### Ink Stamps (status)
Condensed caps in a 1.5px ring of their own color, 4px radius, on the tone's tint: good (pine), warn (gold ink, gold edge), bad (red), bot (blue ink), neutral (ink 2 on white). Plain facts use **Tags** instead (Paper 2, Rule border, 12.5px Barlow 500), so a stamp always means status.

### Cards and Envelopes
**Card**: white paper, 10px radius, Paper shadow, 16px padding. **Envelope** (a request in the Mailbag, an elf's letter): white, 8px radius, 1px Rule 2 border, a 148 by 70px top-right corner holding the postage stamp, then the postmark or Return to Sender when one lands. States: awaiting (2px gold-edge border on #fffdf5, gold dashed divider above the ask and its Approve), in Santa's hands (airmail border-box), refused (Red Rule border), cancelled (0.75 opacity).

### Inputs
40px, 8px 11px, 7px radius, Barlow 500 15px, Rule 2 border, red caret. Focus: navy border plus a 3px navy ring at 0.14. Invalid: red border and red ring. The elf's letter textarea is ruled writing paper (26px line height over a #dce4f3 rule every 26px).

### Navigation (the red counter)
Sticky red bar with an 8px airmail stripe along its bottom: Capy Claus mark (40px, 11px radius, white ring), the condensed wordmark, then status pills. **Sponsor pills** (1Password, Grok Bot) are the loudest things on the bar: white, navy 700 text, red icon. The **Demo pill** is a dashed white outline in condensed caps. Other pills are 8% white with a 42% white border.

### Signature Components
- **Postage Stamp**: an SVG perforated stamp (44 by 52 viewBox) with a tinted panel, the account's icon, its name and NORTH POLE; paused accounts go grayscale at 0.55.
- **Postmark**: a red double-ring cancellation with NORTH POLE on an arc, the label, date and time, and three wave lines, roughened by a shared turbulence ink filter. It strikes in 0.46s with a scale overshoot.
- **Receipt**: a full-width perforated strip (4.5px bites every 14px) with the pine seal, the zero-passwords claim, its proof line and the tallies split by hairlines.
- **Route Stepper**: five stops in 24px circles joined by dashed rules that turn solid navy as the letter travels; stop states done (pine), now (blue), wait (gold), stop (red).
- **Return to Sender**: a double-ruled red condensed stamp, rotated -7 degrees, for refused or revoked access.
- **Postmarks Feed**: 30px icons in a 3px double ring of the tone color; new lines dry from gold tint to white over 1.8s.

## Do's and Don'ts

### Do:
- **Do** put paper on the red counter: content lives on white cards with the Paper shadow over the #b30f29 to #8c0b20 shell.
- **Do** show status as an ink stamp (Barlow Condensed 700 13px caps in a 1.5px currentColor ring), and keep plain facts in tags.
- **Do** reserve Stamp Gold for "waiting on you" and set gold text in Gold Ink (#7a5200).
- **Do** mark anything in transit with the airmail border-box, and postmark what Santa delivered.
- **Do** draw icons from the authored 24px set (1.75 stroke, round caps and joins, currentColor).
- **Do** keep 1Password and Grok Bot as the white sponsor pills on the red bar.
- **Do** honor reduced motion: no animations, no transitions, no sleigh, no snow.

### Don't:
- **Don't** bring back the candy-cane theme: no knit sweater band, no string lights, no ornaments, no Mountains of Christmas display face.
- **Don't** use emoji or text glyphs as icons.
- **Don't** build the gray security dashboard: no rows of metric cards with big numbers; the receipt's zero is the only hero figure.
- **Don't** set sentences, buttons or inputs in Barlow Condensed, or add a third typeface.
- **Don't** fill a text background with the airmail stripe; it is an edge.
- **Don't** use hard offset shadows or float envelopes inside a card.
- **Don't** fly the sleigh on a timer on the dashboard or elf portal; there it crosses once per delivery (only the presenter stage outside video mode repeats it, every 30s).
