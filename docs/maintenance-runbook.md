# SnowDesktop maintenance procedure

Project: appgprj_6ae3661f3340819194c98abf976f58e5.
Active source: full Aqua backup from 29 October 2026; do not merge the former SnowDesktop implementation.
Preserve its current public audience, design, features, saved content, personalizations and team grants.

This is an implementation procedure, not proof that a scheduler is enabled. As of 26 October 2026, the formerly referenced ChatGPT task was not accessible and get_site returned no linked automation. Do not claim that it is running.

## Each authorized unattended audit

1. Read the current Site and source through the supported Sites tools and source helper. Read current versions, runtime errors and database metadata. Do not infer authorization from public service-access tokens.
2. If the owner-authenticated Site MCP tools are connected, read snow_maintenance_status and call snow_run_maintenance. The latter respects the owner's saved pause/delete flag and interval, persists its result and reads no secrets.
3. Inspect the most recent source and installed lockfile. Run pnpm audit:security, pnpm build, pnpm test and pnpm run validate. Review real browser flows for any changed UI. Review advisories at their primary source before choosing a patch.
4. Make only justified repairs or necessary security updates. Never redesign, replace saved content, enable experimental features, change team roles or upgrade major versions just because a new version exists.
5. Before a source change, retain the current immutable source commit and deployed version ID. Before a content publication, the application creates a backup automatically. Never delete old content versions as part of a routine audit.
6. For a verified critical issue, isolate the affected operation first. Use the owner-authorized maintenance operation if available; it returns HTTP 503 while keeping the protected editor available. If no authenticated operational writer is available, a narrowly scoped source patch may introduce protection through the normal Sites deployment workflow. Do not create public administrative endpoints or embed credentials.
7. Make a repair only when it can be verified. Build and test before publishing. Package exactly the tested source with the Sites helper and deploy to the existing audience. Read the deployment result and perform relevant post-deploy smoke tests.
8. If the new source deployment fails its smoke tests, redeploy the recorded previous known-good saved version using Sites. Never automatically revert a database schema incompatibly; new migrations must be additive. Do not unprotect a known vulnerable old release merely to make tests pass.
9. Run checks again after repair. Remove only the temporary protection created for the incident once both security and functional checks pass. A manual operator maintenance lock must not be auto-cleared.
10. Record concrete findings, changes, backup/rollback identifiers, tests and limits in a dated repository report and the authenticated operational log when available. Inform the operator of unrepaired problems and protection still active.

No necessary change means no redeployment. No safe repair means preserve protection and clearly report what requires operator action. A successful clean scan is not evidence that all unknown vulnerabilities are absent.

## Current boundaries

The runtime can roll back invalid versioned frontend content after a verified health check. It cannot rewrite its own Worker source, install npm packages, create hosting resources or send email without a connected build/notification service. The external Worker exports a real scheduled handler. Sites does not acquire a Cron trigger merely from this source export.

The previously requested report recipient is juliankoeser@web.de. Only claim email delivery after a connected sending service returns success. Otherwise deliver the report in the task and state that email was not sent.
