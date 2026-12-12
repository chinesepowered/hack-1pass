---
version: 1
slug: "public-workshop-html"
primary_target: "public/workshop.html"
related_targets: ["public/elf.html","public/stage.html"]
---

## Scope

Owner dashboard (`public/workshop.html`), elf portal (`public/elf.html`), the video stage and its scene cards (`public/stage.html`, `tools/video/record.cjs`), sign-in and spare-key pages, and the in-chat MCP board. Mode: Operate (the stage cards are video title cards inside the same world).

## Audience and job

Hackathon judges first, then the owner (approves, removes, hands out spare keys) and elves (ask for actions from a phone). Judges must grasp "share access, not passwords" and see 1Password and Grok Bot at work within seconds.

## Proof on hand

Live demo data (North Pole Bakery, Snowpost, Elfmart, Dasher, Comet, Cupid) is synthetic and labeled by the Demo mode chip. Real proof: the user's Grok Bot signed in through 1Password on a practice page; 29 tests.

## Constraints

Keep Capy Claus, keep 1Password and Grok Bot visible, keep every element the recorder targets (`.run`, `.run.awaiting`, `[data-kpi]`, `#list-panel`, `.spare`, `.gone`, `.rotate-note`, `[data-remove]`, Approve button, "Ask Santa"/send button). Standard controls only.

## Direction contract

THESIS: Access travels by post and the password never does: every request is a letter to Santa and every result comes back postmarked. Refuses the gray security dashboard of metric cards, and its candy-cane kitsch opposite.

OWN-WORLD: Postal red shell with a red, white and airmail-navy stripe band; snow-white paper cards with navy ink and hairline navy borders; stamp gold for "waiting on you", pine green for delivered. Barlow for every UI word; Barlow Condensed caps for the wordmark, section titles and ink stamps. Shared accounts are perforated postage stamps; requests are envelopes addressed from an elf; the delivered state is a circular red postmark.

STORY: The judge sees a North Pole sorting office: letters from elves arrive, the one needing the owner's OK sits first with a gold "Waiting for your OK" label and a clear Approve, Santa takes each letter, and every delivery is postmarked with its proof link. The banner states "Passwords sent by post: 0" beside the proof that Santa signed in through 1Password. The elf writes "Dear Santa," on an airmail letter and watches it come back postmarked.

FIRST VIEWPORT: Desktop 1440: postal-red top bar (Capy Claus mark, SECRET SANTA wordmark, Demo/1Password/Grok Bot/Screening status, bells, owner), airmail stripe under it; a one-line postal receipt banner with the zero-passwords claim and its proof; three columns below: Sleighs (stamps) and Elves on the left, the Mailbag of envelopes in the middle with any waiting letter first and its Approve button as the primary action, Postmarks (live feed) and The List (audit ledger) on the right. Phone 400: red bar, greeting with Capy Claus, airmail letter form, then the elf's own letters. Signature move: the red postmark stamping onto an envelope the moment Santa delivers it, while the sleigh crosses the top bar once.

FORM: North Pole Post Office, Impeccable's pick, position 1 of the grounded list (chosen by the user over the assigned Nordic Jul direction); seed:ec17f1dfb9249ab2

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
