# Precedentory Law Lab — standalone static version for AWS Amplify

A bubbly, baby-step law-learning app: a concept-bubble constellation, a
"how does your brain feel today?" mood picker plus skill-goal bubbles that
recommend your next lesson, six courses (Foundations, Procedural Fairness,
Civil Procedure including Rule 23 vs 24 with the D.E.L.A.Y. memonym and an
e-Laws primary-source link, Contracts, Torts, Logic & Reading) holding
15 lessons — story first, plain-words rule, letter-by-letter memonym,
connected-concept bubbles, a pop quiz with explained answers, an apply-it
reflection, and confidence + done tracking — plus a Connect map of
15 concepts, a Skills Gym (Logic, Reading Comp, Apply It), and a Textbook
Chapter Studio with seven guided draft sections, word counts, a proof
checklist, study notes, and Markdown download. The chapter studio is
labelled **draft** — publish only when 100% sure.

Prepared Dec 14, 2026 from the Muse Space prototype
(slug `precedentory-law-lab`). The lesson content is reused verbatim from
the Space; the interface was re-expressed as plain static files.

## What's in here

| File | What it is |
|---|---|
| `index.html` | Page shell. |
| `styles.css` | All styling (warm, bubbly, light + dark). No CDN, no fonts to fetch. |
| `data.js` | All content: courses, lessons, concepts, quizzes, chapter sections. |
| `app.js` | App logic and rendering. |
| `amplify.yml` | Amplify build settings (no build step — serves these files as-is). |
| `README.md` | This file. |

No framework, no bundler, no dependencies, **no build step**, and
**no backend**. Progress, confidence, reflections, notes, quiz attempts,
chapter drafts, and checklist ticks all persist in the visitor's browser
via `localStorage` (key `precedentory-law-lab-v1`). That means:

- It fits the Amplify **Basic $0/month** plan easily and uses **none** of
  the 2 backends Basic allows — both stay free for other apps.
- The Basic-plan catch — a backend idle 7 days pauses and does not
  auto-wake for a visitor — **does not apply here**, because there is no
  backend to pause. The page just loads.
- Nothing outside Amplify is used, so nothing bills separately.
- The trade-off: progress lives in one browser on one device. Clearing
  browser data clears it, and it does not sync between phone and laptop.
  The chapter draft can be downloaded as Markdown at any time as a backup.

## Preview it locally (optional)

Any static file server works, for example:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy to AWS Amplify (Basic $0)

Sign-up and account decisions stay with the account owner; these steps are
written for her to follow (or approve) herself.

1. **Create a GitHub repository** (owner's account) — for example
   `precedentory-law-lab` — and push these files to its `main` branch.
   Nothing in this folder is secret; the repo can be public or private.
   Amplify's Git deploys connect to GitHub.com / GitLab.com.
2. **Sign up for AWS Amplify** at <https://aws.amazon.com/amplify/> with
   GitHub or Google sign-in, and choose the **Basic plan ($0/month, no
   time limit)**. Do not add paid add-ons; this app needs none.
3. In the Amplify console, choose **Create new app → Host web app** (wording
   may vary), connect the GitHub account, and pick the repository and the
   `main` branch.
4. Amplify reads `amplify.yml` from the repo root. Confirm the build
   settings show **no build command** and the artifact/output directory as
   the repository root (`.`). If Amplify suggests a framework preset,
   choose the plain/static option — there is nothing to compile.
5. **Deploy to preview first.** If offered a preview/branch deployment,
   use it before production; otherwise deploy and treat the first URL as
   the preview until it is verified.
6. **Verify live, both sides:** open the Amplify URL and walk the app —
   home constellation, mood + goal recommendation, one full lesson
   (quiz, reflection, confidence, mark done), Connect map threads, one
   Skills Gym set to its result screen, Chapter Studio (open a section,
   save a line, tick the checklist, download the Markdown). Reload the
   page and confirm progress survived (that is the localStorage check).
   Compare against the Muse Space prototype feature by feature.
7. **Then production:** promote/keep the verified deployment as the
   production branch. Sharing the public link is a separate decision from
   deploying — deploy first, share only when ready.

### Basic-plan notes (checked Dec 14, 2026)

- Basic: $0/month, no time limit, up to 25 apps but only 2 backends.
  This app uses no backend, so it consumes none of that allowance.
- "No overages" on Basic means hard pause, never a surprise bill — and
  with no backend, there is nothing here to pause.
- A Basic **backend** idle 7 days pauses and won't auto-wake for a
  visitor. Not applicable to this static version; keep it in mind for
  future data-backed apps.
- Services outside Amplify (for example S3 uploads or Bedrock AI) bill
  separately at standard rates. This app uses none.
- Keep client or confidential data out of Amplify for now; this app is
  personal and educational, and its data never leaves the visitor's
  browser.

## Content notes

- Learning summaries in plain words — verify any rule at its primary
  source before relying on it. The Rule 23 vs 24 lesson links to the
  Rules of Civil Procedure on e-Laws
  (<https://www.ontario.ca/laws/regulation/900194>); check the current
  consolidation before acting on any deadline.
- Model/fictional material is labelled as such in the lessons.
- The Textbook Chapter Studio is a drafting space. Draft until 100% sure.
