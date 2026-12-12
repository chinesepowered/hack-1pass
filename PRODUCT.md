# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary audience right now: hackathon judges evaluating projects built with 1Password and Grok Bot. They skim the README, watch a short demo video and may click through the demo, all within a few minutes. They judge use of 1Password and Grok Bot, technical execution, creativity and innovation, usefulness, and wow factor.

Product users, next:
- The owner of shared accounts (small shop, club, nonprofit or family; demo persona Mrs. Claus of North Pole Bakery), who manages access from a dashboard and approves requests.
- Team members ("elves": volunteers, seasonal staff, family), who ask for actions from a phone-friendly portal.

## Product Purpose

Secret Santa lets a team use shared website accounts without anyone holding the password. A team member asks for an action; Secret Santa checks permissions, screens the request, gets the owner's approval when the rules say so, and hands the task to the owner's Grok Bot, which signs in through its 1Password connection and does exactly that task. Success means zero passwords handed to people, instant removal with nothing to rotate, and a verifiable record of every action.

## Positioning

"Share access, not passwords." Team members get actions, not credentials: they ask, the owner's Grok Bot signs in through 1Password, and nobody, not even the AI, ever sees the password. Members never talk to the Bot directly; Secret Santa is the front door, rulebook and memory around Grok Bot's 1Password sign-in.

## Operating Context

- Owner dashboard (`/workshop`): approve or decline requests, remove members, pause shared accounts, hand out one-time spare keys, watch live activity and the hash-chained audit log ("The List").
- Elf portal (`/elf`): ask for allowed actions, follow status, see results.
- Grok Bot: custom MCP connector (`secretsanta_*` tools), a routine with a webhook trigger, approval cards through MCP elicitation, and an in-chat board (MCP App).
- 1Password: Grok Bot's 1Password connection fills logins; the 1Password SDK lists tagged logins (metadata only), creates spare keys (one-time, email-locked share links), generates tokens and resolves `op://` configuration.
- Demo mode (`pnpm demo`) stands in for 1Password and Grok Bot so the flow runs without accounts; `/stage` shows the elf's phone and the owner dashboard side by side for the demo video.

## Capabilities and Constraints

- Terminology: sleighs = shared accounts; elves = team members; runs or deliveries = requests; Santa = the owner's Grok Bot; spare key = one-time 1Password share link; The List = audit log.
- Policy engine (grants, expiry dates, pause, strict parameters, approval limits), request screening (rules plus Grok API), hash-chained audit log, 29 automated tests.
- Grok Bot only signs in with logins in the 1Password Personal/Private vault; the 1Password connection to Grok Bot works on Individual or Family accounts on 1Password.com.
- Existing stack: Node + TypeScript (Express), plain HTML/CSS/JS front end with no build step, pnpm.

## Brand Commitments

- Name: Secret Santa. Tagline: "Share access, not passwords."
- Mascot: Capy Claus, a capybara Santa (`public/img/capy-claus.svg`, `public/img/capy-face.svg`). Must stay.
- Sponsors 1Password and Grok Bot stay clearly visible in the product and the pitch.
- Christmas theme throughout; the exact holiday look is still being decided.
- The narration voice and music provider is never named in the README or the video.

## Evidence on Hand

- Live check: the user's own Grok Bot signed in to a practice login page through its 1Password connection, and the password never appeared in the chat.
- Demo video (`docs/demo.mp4`), screenshots (`docs/screenshots/`), architecture diagram (`public/img/architecture.svg`), 29 passing tests.
- No real customers, testimonials or usage numbers exist. Do not invent any.

## Product Principles

1. The password never moves: no design may suggest that people or the AI receive credentials; spare keys are the one explicit, counted exception.
2. Judges first: the core promise and the use of both sponsors must be clear within seconds.
3. A human approves anything that widens access.
4. Honest demos: anything standing in for 1Password or Grok Bot is labeled as a stand-in.
5. Playful but credible: the mascot and holiday charm never hide the security story.
