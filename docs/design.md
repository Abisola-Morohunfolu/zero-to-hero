# Zero to Hero Marketing Design

## Purpose

This document defines the public-facing MVP experience for three conversion surfaces:

1. Landing page
2. Login and sign-up
3. Resources page

The goal is simple: help anonymous visitors understand the product fast, choose whether they are a candidate or recruiter, and move into account creation with as little friction as possible.

## Product Framing

Zero to Hero should feel like a career-readiness platform first and a job marketplace second.

- Candidate promise: Get settled, get ready, and get seen.
- Recruiter promise: Find early-career candidates with stronger signals and less screening effort.
- Conversion principle: candidate-first acquisition with a clear recruiter path, not two separate websites fighting for attention.

## Creative Direction

### Visual thesis

Warm editorial career brand with a grounded, trustworthy feel. Use cream and off-white surfaces, deep ink typography, teal trust accents, and one gold action color. The product should look more like a modern career platform than a generic SaaS dashboard or job board.

### Content plan

Hero, audience split, proof, resources, final CTA.

Each section should do one job:

- Hero: explain what Zero to Hero is and give two clear entry points.
- Audience split: show candidates and recruiters exactly what they get.
- Proof: explain the readiness model and trust signals.
- Resources: show useful content that pulls visitors deeper into the funnel.
- Final CTA: convert the visitor before exit.

### Interaction thesis

- A calm hero reveal with headline, body copy, and CTA appearing in sequence.
- An audience toggle or split layout that updates supporting copy for candidates and recruiters.
- Subtle hover and scroll motion on resource previews and CTA sections to make the page feel alive without becoming noisy.

## Shared Design Rules

- Use one strong full-bleed hero image or visual plane in the first viewport.
- Keep the brand name visible above the headline.
- Do not lead with a grid of cards.
- Keep copy short and product-focused.
- Use real-looking photography of ambitious early-career professionals in transit, study, or work settings.
- Avoid handshake stock imagery, abstract gradients with no story, and fake dashboard mockups floating in the hero.

## Suggested Design System

### Palette

- `Ink`: `#142028`
- `Ink soft`: `#4b5c64`
- `Cream`: `#f6efe4`
- `Sand`: `#eadbc8`
- `Sea`: `#2d6f73`
- `Gold`: `#d59a36`
- `White`: `#fffdf8`

This aligns well with the existing prototype direction and keeps the brand warm, grounded, and trustworthy.

### Typography

- Marketing display: `Fraunces` or another editorial serif with strong contrast
- UI and body: `IBM Plex Sans`

If implementation simplicity matters more than font variety, use `IBM Plex Sans` throughout and rely on scale and spacing for character.

### Motion

- 180ms to 300ms transitions
- gentle fade and translate on section entry
- slight scale or underline motion on CTA hover
- sticky or pinned final CTA on mobile if testing shows drop-off before sign-up

## Information Architecture

### Public routes

- `/` or landing page
- `/auth` for login and sign-up
- `/resources`

### Route behavior

- Clicking a candidate CTA should open `/auth?role=candidate&mode=signup`
- Clicking a recruiter CTA should open `/auth?role=recruiter&mode=signup`
- Clicking `Log in` should open `/auth?mode=login`
- Resource-page signup banners should default to the candidate path unless the visitor explicitly chooses recruiter

## Landing Page

### Primary goal

Convert visitors into candidate or recruiter sign-ups.

### Secondary goal

Push warmer visitors into the resources page if they are not ready to create an account yet.

### Audience priority

Candidates should be the default emphasis because they are the broader top-of-funnel audience. Recruiters must still feel intentionally served, not buried in the footer.

### Recommended page structure

#### 1. Header

- Left: Zero to Hero wordmark
- Right: `Candidates`, `Recruiters`, `Resources`, `Log in`, primary `Join now`

The header should stay light and mostly transparent over the hero, then gain a solid background on scroll.

#### 2. Hero

Purpose: explain the promise in one glance.

Recommended content:

- Eyebrow: `Career readiness for international talent`
- Headline: `From new arrival to interview-ready.`
- Supporting copy: `Zero to Hero helps candidates build trust, complete practical next steps, and get discovered by employers hiring early-career talent.`
- Primary CTA: `Join as a candidate`
- Secondary CTA: `Hire talent`
- Tertiary text link: `Browse resources`

Hero image direction:

- one strong photographic scene
- young professional or student in a real urban or work environment
- enough calm space for text
- no busy signage or visual clutter behind copy

#### 3. Audience split

Purpose: make the two-sided product obvious without forcing visitors to decode the platform.

Use a two-column section with one side for each audience.

Candidate column:

- Headline: `Build confidence before you apply`
- Points: relocation guidance, readiness tasks, stronger profile, relevant roles
- CTA: `Start your candidate profile`

Recruiter column:

- Headline: `Hire candidates with clearer signals`
- Points: structured profiles, readiness indicators, work-status fields, shortlist workflow
- CTA: `Create recruiter account`

#### 4. Proof and process

Purpose: explain why this is not just another jobs page.

Recommended structure:

- Short section title: `Why Zero to Hero works`
- Three steps:
  1. `Get settled` with practical UK-focused guidance
  2. `Get ready` with profile, CV, and checklist progress
  3. `Get seen` by recruiters reviewing structured candidate signals

Add a trust row below the steps:

- transparent readiness score
- profile verification in progress or verified states
- moderated recruiter and vacancy flow

#### 5. Resources preview

Purpose: catch visitors who want value before sign-up.

Show three featured resource previews:

- `How to write a UK-style CV`
- `What recruiters look for in early-career candidates`
- `Your first-week relocation checklist`

Each preview should show:

- title
- one-line summary
- estimated read time
- CTA such as `Read guide`

Section CTA:

- `Explore free resources`

#### 6. Final CTA

Purpose: end the page with a decisive next step.

Recommended copy:

- Headline: `Start building your next move.`
- Body: `Create a candidate account to track readiness and apply faster, or create a recruiter account to discover early-career talent.`
- Buttons: `Join as a candidate` and `Hire talent`

### Content notes

- Do not use fake metrics until the team has real data.
- If proof points are needed before launch, use trust statements instead of vanity numbers.
- Keep recruiter copy concrete and operational.
- Keep candidate copy aspirational but specific.

## Login And Sign-Up

### Primary goal

Get users into the correct role-based flow with minimal friction.

### Page model

Use one shared auth route with mode and role preselected from prior intent.

- `Log in` and `Create account` should live in the same shell
- `Candidate` and `Recruiter` should be a segmented role switch in sign-up mode
- role choice should persist if the visitor switches between login and sign-up

### Recommended layout

- Left or top panel: short value proposition, supporting image or brand texture
- Right or primary panel: auth form

Desktop should feel balanced and premium. Mobile should collapse to a single clean column with the form first.

### Sign-up requirements

Candidate sign-up:

- first name
- last name
- email
- password or magic link
- optional Google or LinkedIn

Recruiter sign-up:

- full name
- work email
- password or magic link
- optional Google or LinkedIn

Do not ask for too much in the first step. Company profile setup belongs after account creation.

### Helpful microcopy

Candidate:

- `Free to join`
- `No CV required to create your account`

Recruiter:

- `Recruiter accounts are reviewed before full access`
- `Company setup takes a few minutes`

### CTA labels

- Candidate sign-up: `Create candidate account`
- Recruiter sign-up: `Create recruiter account`
- Login: `Continue`

### Error and trust states

- inline validation, not full-page error dumps
- clear password guidance
- terms and privacy acknowledgement
- success state should route directly into role-specific onboarding

## Resources Page

### Primary goal

Capture organic and warm traffic by offering useful guidance, then convert those visitors into sign-ups.

### MVP recommendation

Keep this page simple. Start with one index page and 6 to 10 evergreen resources. Individual article pages can be plain content pages driven by the CMS or markdown.

### Recommended page structure

#### 1. Resources hero

- Headline: `Practical career and relocation guides`
- Supporting copy: `Short, useful resources for getting ready to work and settle in the UK.`
- Search input or category chips
- Primary CTA: `Create free account`

#### 2. Featured resource

One editorial lead item with image, short description, and `Read guide`.

#### 3. Categories

- CV and applications
- Interview prep
- UK relocation basics
- Work rights and sponsorship basics
- Career confidence and first-job readiness

#### 4. Resource list

Each resource card or row should include:

- title
- summary
- time to read
- audience tag such as `Candidate` or `Recruiter`
- CTA such as `Read guide`

#### 5. Conversion band

After a few resources, insert a strong conversion banner:

- Headline: `Want a personalized next step list?`
- Body: `Create an account to track your readiness, save resources, and unlock tailored opportunities.`
- CTA: `Create free account`

#### 6. Recruiter resource block

Recruiters should not feel excluded from the content surface. Add a small block for them with items such as:

- `How to assess early-career readiness`
- `How to structure an entry-level role`
- `What international graduates need from employers`

### Resource conversion rules

- ungated reading is fine for discovery
- gated actions should include save, download, checklist tracking, and tailored recommendations
- every page should include a visible path back to sign-up

## MVP Content Inventory

### Landing page

- 1 hero image
- 1 core headline and subheadline
- 2 role-specific CTA labels
- 3 proof steps
- 3 trust statements
- 3 resource previews

### Auth page

- 2 role states
- 2 mode states
- concise benefit copy
- legal links

### Resources page

- 6 to 10 evergreen guides
- 1 featured guide
- 1 conversion banner
- 1 recruiter sub-section

## Measurement

Track these metrics from launch:

- landing page primary CTA click-through rate
- candidate vs recruiter path split
- sign-up start to completion rate
- login page abandonment rate
- resources page to sign-up conversion rate
- scroll depth to final CTA on landing page

## Implementation Notes

- Build the landing page as a marketing surface, not as a compressed dashboard.
- Default to candidate-led copy in the hero and resource funnel.
- Keep recruiter access one click away at all times.
- Reuse the existing warm palette from the prototype for continuity.
- If scope gets tight, prioritize landing page, shared auth shell, and a single resources index page before building article detail polish.
