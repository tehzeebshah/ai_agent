# Freelance Client Toolkit (Upwork / Fiverr / Contra)

Tools to help YOU win clients who are actively requesting websites. Nothing here sends messages for you — it drafts proposals and gig copy that you review, personalize, and submit yourself.

## What's included

| File | Purpose |
|---|---|
| `profile.md` | **Edit this.** Your skills, portfolio, rate, tone. The AI reads it for every proposal. |
| `proposals.js` | Generates a tailored Upwork/Contra proposal from any job posting, or a Fiverr gig from a service description. |
| `gigs.md` | Ready-made pricing tiers (Basic/Standard/Premium) for common web-dev services. |
| `out/` | Saved proposals/gigs (created automatically). |

## Quick start

Run from the project root (`C:\Users\Hp\Desktop\task_ai`):

```powershell
# 1) Edit your profile once
notepad freelance\profile.md

# 2) Generate a proposal from a job you found
npm run proposal
# paste the job posting, then Ctrl+Z + Enter

# or save the job to a file first
npm run proposal freelance\job.txt

# 3) Generate a Fiverr/Contra gig
npm run proposal -- gig "WordPress business website"
```

Output prints to screen and saves to `freelance\out\proposal-<timestamp>.md`.

## Step 1 — set up your profile (10 min, do this once)

Open `freelance\profile.md` and replace the placeholders with your real info. The two highest-value fields:
- **Portfolio links** — live websites you built. No portfolio = almost no jobs.
- **Differentiators** — what makes you faster/better than the average bidder.

## Step 2 — the winning loop on each platform

### Upwork
1. Search jobs: `"website"`, `"WordPress"`, `"Shopify"`, `"landing page"`. Filter by **Payment verified** and **Best matches**.
2. Apply ONLY to jobs posted in the last **2 hours**, with **< 10 proposals**. Speed beats perfection.
3. Run `npm run proposal`, paste the job, edit the output, submit.
4. First 2 lines of your proposal are all clients see in the preview — make them specific to the job.

### Fiverr
1. Create 3-4 gigs using `gigs.md` tiers (Business site, Landing page, Shopify, Redesign).
2. Use `npm run proposal -- gig "..."` to write the gig description.
3. Thumbnails matter more than text — make a clean before/after image.
4. First orders come from Fiverr's algorithm; price 20% below top sellers for your first 5 reviews, then raise.

### Contra
1. Set up your profile, add portfolio projects.
2. Browse the "Projects" board; clients post scoped web work.
3. Use the same proposal generator. Contra favors short, specific pitches.

## Proposal best practices (these beat any AI output)

- **Hook in line 1**: reference one detail only a reader of the job would catch.
- **One question**: end with a specific question — clients who reply usually hire.
- **No price in the first message** unless they ask; discuss scope first.
- **Proof > claims**: "I built [similar site], here's the link" beats "I have 5 years experience".
- **Personalize the AI output** — change one line to sound like you. Templates that feel templated get ignored.
- **Volume + speed**: aim for 5-10 high-quality proposals/day in your first month. The first 5-10 jobs are the hardest.

## Getting your first 3 reviews (the real bottleneck)

1. Price your first few jobs near break-even. Reviews compound — your rate can double after 5 reviews.
2. Over-deliver: free favicon, speed pass, or 1 extra revision.
3. Ask for a 5-star review + a one-line testimonial at delivery. Put testimonials in `profile.md`.

## Ethics / platform rules

- Submit proposals yourself, in your own account. Never automate applying — it breaks Upwork/Fiverr ToS and gets you banned.
- Don't paste identical proposals; the generator gives you a strong draft, always edit.
- Never claim work you didn't do in `profile.md`.
