# Candidate Asset Storage

Candidate CVs and intro videos should be stored as private objects, not database blobs.

## Recommended MVP Approach

- Store binaries in the private Supabase Storage bucket `candidate-assets`.
- Store only metadata in `public.candidate_profile_assets`: candidate profile, asset type, bucket, object path, original filename, MIME type, size, active flag, and status.
- Generate short-lived signed upload URLs from the API using the Supabase service role key.
- Let the browser upload directly to Storage with the signed URL.
- Register the uploaded object metadata with the API after the Storage upload succeeds.
- Keep one active CV and one active intro video per candidate; replacement uploads deactivate the previous active row.

## Why This Shape

- Videos can be large, so direct-to-storage upload avoids pushing large request bodies through Express.
- The database remains queryable for recruiter-facing state without storing sensitive file contents.
- Private buckets keep candidates' files non-public by default.
- The app can later add signed download URLs, virus scanning, transcoding, retention policies, and reviewer audit events without changing the onboarding contract.

## Follow-Up Decisions

- Add signed download/read endpoints before recruiters can view assets.
- Decide whether intro videos need transcoding or thumbnail generation.
- Add malware scanning for CVs before recruiter access.
- Add retention/deletion behavior when candidates replace or remove assets.
