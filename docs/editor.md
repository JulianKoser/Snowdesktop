# SnowDesktop editor

The public website remains at `/`; authorized collaborators use `/editor`.

The editor supports page ordering, duplication and visibility, structured content blocks,
optimized image uploads, global appearance, desktop and clock controls, translations,
private drafts, exact-revision previews, publication, version restoration, and JSON backups.
All content writes use server validation and optimistic revision checks.

## Team access

The owner manages up to three collaborators under **Team & Rechte**. An editor can save
and preview drafts; a publisher can also publish. Neither role can manage membership.
Membership is separate from content, so imports and version restoration cannot grant access.
Revoked memberships remain as inactive records and bootstrap configuration cannot revive them.
Verified Sites request identity is required. Each approved email binds to a stable Site user ID.
No invitation emails are sent by this application. Share `/editor` with approved collaborators.
These roles do not grant access to Sites hosting settings or the ChatGPT project source.

Runtime secrets: `OWNER_EMAIL` (or `OWNER_USER_ID`) and optional `INITIAL_EDITOR_EMAILS`
(JSON array of owner-approved collaborator emails). Never put these values in source.

## Limits and isolation

Up to 40 pages, 60 blocks per page, 8 optimized uploaded images, and 1.5 MB of content per
version. Public output excludes hidden pages, hidden blocks and their translations.
Custom HTML functions run in sandboxed frames without same-origin access.
Additional backend integrations require code changes. Editing does not call a language model.

## Validation

`node scripts/build.mjs`, `node scripts/test.mjs`, and `node scripts/validate-artifact.mjs`.
Tests cover anonymous and team access, CSRF, durable drafts, publication isolation,
conflicts, restoration, safe URLs, media and metadata validation, legacy feed removal,
team role limits, revocation, and owner access after a collaborator's first save.

Browser QA exercised page/block creation, internal navigation, desktop and smartphone
preview, settings persistence after reload, and image upload in a local fixture.
`editor-overview.jpg` shows the editor in that local QA environment.

## New development tools

**Projektdateien & Code** stores HTML/CSS/JavaScript/TypeScript files in versioned drafts.
Formatting, search/replace, compilation checks and isolated responsive previews work before
publication. Activate the code website only when ready; server infrastructure files are
available in the complete source export rather than editable in this browser sandbox.

**Wartung & Aufgaben** provides real manual checks, protection and verified content rollback.
An interval setting alone does not start a scheduler. An external runner must be connected.
**Backups & Umzug** exports source plus data, immutable history, or the public static website.
Diagnostics show measured results; the security overview is not a guarantee of no vulnerabilities.
See hosting-and-portability.md and maintenance-runbook.md for deployment requirements.
