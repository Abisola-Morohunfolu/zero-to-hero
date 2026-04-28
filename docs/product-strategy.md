# Zero to Hero Product Strategy

## Product Thesis

Zero to Hero should be positioned as a career-readiness and opportunity platform for international students and early-career migrants entering the UK. The product wins if it shortens the gap between "I just arrived" and "I am employable, visible, and trusted by recruiters."

Most competing job boards only solve discovery. Zero to Hero should solve three connected problems:

1. Settling in a new country
2. Becoming opportunity-ready
3. Proving readiness to employers

## Core Users

### Candidate

An international student, graduate, or recent arrival who needs practical relocation help, guidance on employability, and access to roles that fit their stage.

### Recruiter or Hiring Manager

A company user who wants a faster way to find early-career talent with better profile quality and clearer readiness signals.

### Admin or Operations Team

Not a marketed user, but necessary for content publishing, candidate verification, vacancy moderation, and platform support.

## Problems Worth Solving

### Candidate Problems

- Too much fragmented relocation information
- Low confidence about UK hiring expectations
- Difficulty translating experience into a strong CV and profile
- Little proof of readiness beyond a basic CV
- Hard to identify roles that are genuinely student-friendly or early-career suitable

### Recruiter Problems

- Large candidate volume but weak signal quality
- Time wasted on incomplete or low-context profiles
- Difficulty identifying candidates who are ready for interview
- No simple view of candidate progress, training, or verification status

## Recommended MVP Positioning

The MVP should focus on "verified readiness plus relevant access" rather than trying to become a full social network or complex learning marketplace on day one.

### Candidate promise

"Get settled, get ready, and get seen."

### Recruiter promise

"Find early-career candidates with stronger signals and less screening effort."

## MVP Goals

### Business goals

- Validate that candidates will complete onboarding and readiness tasks
- Validate that recruiters will pay for access to structured, pre-screened talent
- Prove that relocation support improves candidate activation and retention

### Product goals

- Reach high profile completion among active candidates
- Create a usable readiness score using simple rules
- Enable recruiters to post roles and shortlist relevant candidates
- Establish trust through verification and structured profiles

## What Should Be In The MVP

### Candidate-facing

- Role-based onboarding
- Candidate profile with education, skills, visa or work-status fields, and career goals
- Relocation support hub with checklist-based content
- Readiness dashboard with tasks and progress
- Opportunities hub with search and filters
- Job detail and application flow
- Basic profile verification status

### Recruiter-facing

- Recruiter sign-up and company profile
- Vacancy creation and management
- Candidate directory with filters
- Candidate profile review page
- Shortlist and simple hiring pipeline stages

### Shared platform services

- Authentication and role permissions
- Notifications
- Admin moderation
- Basic analytics

## What Should Not Be In The First MVP

- Fully automated AI matching as a core dependency
- Deep in-platform learning content with complex assessments
- Native video interviewing
- Full social community feed
- Sophisticated two-way messaging with attachments and threads
- Automated subscription billing if manual invoicing is acceptable for pilot customers

## Readiness Score Recommendation

Do not start with a black-box algorithm. Start with a transparent weighted score so the team can explain it and iterate quickly.

Example inputs:

- Profile completion
- CV uploaded
- Readiness tasks completed
- Verification submitted
- Training modules completed
- Recent activity

This keeps the score auditable and easy to tune during pilot.

## Best Delivery Approach

### Phase 1: Discovery and decision-making

- Confirm target audience segment
- Confirm whether visa sponsorship matters in the first release
- Confirm what "verified" means operationally
- Validate recruiter willingness to use a readiness signal

### Phase 2: UX and workflow design

- Finalize user journeys for candidate and recruiter
- Design onboarding, dashboard, opportunities, and recruiter review flows
- Test low-fidelity screens with 3 to 5 users per role

### Phase 3: MVP build

- Build authentication, onboarding, profile, jobs, and readiness modules first
- Add recruiter tools second
- Add admin tools required to operate the pilot

### Phase 4: Pilot and instrumentation

- Launch with a controlled candidate cohort
- Bring in a small number of recruiters
- Track profile completion, shortlist rate, interview requests, and drop-off points

## Suggested Build Order

1. Authentication and role separation
2. Candidate onboarding and profile
3. Relocation hub and readiness dashboard
4. Opportunities and job application tracking
5. Recruiter company setup and vacancy management
6. Candidate directory, shortlist, and pipeline
7. Verification workflows and analytics

## Suggested Technical Shape

If this is a greenfield web product, a practical stack is:

- Frontend: React with Next.js
- Backend: Postgres with a managed backend such as Supabase or a custom API
- Auth: email plus social sign-in
- Storage: object storage for CVs and verification files
- CMS or admin content layer for relocation guides and resources

This is enough to move quickly without over-architecting.

## Risks To Clarify Early

- Whether the platform is a jobs marketplace, a readiness platform, or both
- How candidate verification will be performed and by whom
- Whether recruiters need sponsorship-related filters
- Whether relocation content is editorial only or includes partner referrals
- What event counts as success for the client in the first 90 days

## Success Metrics For Pilot

- Candidate sign-up to completed profile conversion
- Readiness task completion rate
- Application submission rate
- Recruiter search to shortlist conversion
- Shortlist to interview request conversion
- Time-to-shortlist for recruiters
