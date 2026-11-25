# SnowDesktop Aqua maintenance

This restored site is owner-private. Never change its audience as part of maintenance.
OWNER_EMAIL binds its owner identity. Team permissions in the editor are separate from Sites project editor grants.

PRIVATE_SERVICE_ACCESS=1 is valid ONLY while Sites confirms owner-private access. Before adding viewers or making the site public, remove PRIVATE_SERVICE_ACCESS and replace unattended write authorization with a scoped server-side secret. The service token is fetched fresh using get_site and sent to this Site only as OAI-Sites-Authorization: Bearer <token>; never persist or print it.

For each maintenance run:
1. Get the linked Site. Confirm owner-private audience and obtain source credential via Sites. Follow Sites source workflow.
2. POST {} with application/json to /api/internal/maintenance using fresh service access. GET /api/internal/status to verify the persisted timestamp and report. Honor paused/deleted task state. If paused/deleted, stop the run without source changes.
3. Check recent worker errors, run npm test and npm run audit:security in an isolated checkout. Inspect actual page/API failures and measured bottlenecks. Patch demonstrated faults conservatively; preserve contents, Aqua appearance and user settings. Never automatically apply browser source drafts; these require a separate explicit request to deploy.
4. Build, verify and deploy only necessary tested fixes, keeping exact source provenance. Record actions in docs; report unresolved or critical issues honestly. No clean-run redeploys or speculative package upgrades.

The in-app maintenance scan checks content schema, compilation when enabled, authorization and security headers; it can restore invalid published content from verified history. It does not perform arbitrary code repair or replace the scheduled development task.

/api/internal/restore is disabled after initial import via RESTORE_ENABLED=0. Original 252 content versions are immutable. Version 253 restores the photo from version 188, the Newsroom adapter and banner. The old environment secrets and old Site identity are intentionally not reused.

All own source files are editable in the source editor as separate, conflict-protected drafts and downloadable as ZIP. Runtime deployment of backend, schema or build edits requires the Sites build workflow. Source drafts never become live through the content Publish button.
