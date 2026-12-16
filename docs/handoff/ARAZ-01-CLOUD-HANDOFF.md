# ARAZ-01 cloud handoff (Git review baseline)

Status: **ARAZ-01 INCOMPLETE**

This branch is a review handoff of the exact local candidate that was tested in section O of the
Persian validation report (`E:\miranco.project\ARAZGOLDGALLERY\ARAZ-01-report.fa.md`).
The invitation-flow Chromium failure is intentionally left as-is so the reviewer can investigate
the tested candidate. No merge, deploy, production change or default-branch change was made.

## Source candidate

- Local candidate directory: `E:\workspace\araz-integrated-20261214`
- Approved ledger: `araz-revisions.codex-managed-panels.json`
- Ledger SHA-256: `313cac1f0690b81b58cac058824a9f6e68f2b1bc3ab887cf61a609baebd1008a`
- Candidate check: **Verified 9 modules and 644 files.**
- Ledger copy: `araz-revisions.codex-managed-panels.json` in this folder.

The candidate is an assembled directory of source files, not a Git checkout. Each repository
below was cloned fresh from GitHub at its recorded `baseCommit`, the ledger-selected candidate
files were applied, every diff was reviewed, and the result was committed to a new branch.
Tracked files outside the ledger file set were not deleted. The original working trees were not
modified.

## Pushed review branches

All nine branches use the same branch name: `review/araz-01-cloud-handoff`.
Each repository was at its recorded `baseCommit` and had a required delta.

| Repository | GitHub repository | Base commit | Pushed commit SHA | Changed files (M/A) | Ledger files |
| --- | --- | --- | --- | --- | --- |
| SmartCorePlatform | https://github.com/amirfassadi/SmartCorePlatform | `cdde0cbdbae95b3d9f4aceb5cd04ad9c39473762` | `36163b5134a63d3dc420b2e1e3eaecdc0f2dd439` (source content commit; branch head is the handoff commit that adds `docs/handoff/`) | 9 M / 69 A | 98 |
| SmartCoreIdentity | https://github.com/amirfassadi/SmartCoreIdentity | `3bf21db69b53d4a4b93e001276cb8c2274d899a9` | `aca513aa89506db63a00e9d1fc7e1cc92cda13f8` | 28 M / 5 A | 271 |
| SmartCoreBusiness | https://github.com/amirfassadi/SmartCoreBusiness | `4d4f044819320019550b10bf7da48336ba503092` | `e22d827a5141038558d85a4d296eb5837cff42f7` | 25 M / 28 A | 97 |
| SmartCoreBusinessCapability | https://github.com/amirfassadi/SmartCoreBusinessCapability | `2ca5c844d7df611133601c4f905776ddbcab42ba` | `4cf61f635ca1eb81a7a4b24172199e7a5d45fa4b` | 3 M / 48 A | 69 |
| SmartCoreInventory | https://github.com/amirfassadi/SmartCoreInventory | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | `d3c10ae41f03e051038977bd5f2a671ee38d060f` | 1 M / 21 A | 24 |
| SmartCoreGrowth | https://github.com/amirfassadi/SmartCoreGrowth | `ae519960406d4343693a112a3513feed1877e726` | `3b66ec326cd992e523192041c97737c99d4523df` | 6 M / 6 A | 30 |
| SmartCoreFinance | https://github.com/amirfassadi/SmartCoreFinance | `ac7186cf2f1233b8b5461931694c9e7494b32505` | `9f4981d63b1faa3b1327392bbca11369838f941e` | 0 M / 2 A | 7 |
| SmartCoreCommunication | https://github.com/amirfassadi/SmartCoreCommunication | `27bca416e4479469272fadaf12f6ce1bbe1456be` | `93ff9b287eea362446e78740459a2270a67d1a19` | 0 M / 2 A | 6 |
| arazgoldgalery | https://github.com/amirfassadi/arazgoldgalery | `05226b9bf080552411cb0f1ef2375f531282e0c0` | `32abc9b15ce6a92a26478178cba5298479ed47a3` | 9 M / 17 A | 42 |

Branch link format: `https://github.com/amirfassadi/<repo>/tree/review/araz-01-cloud-handoff`.

### Source candidate hashes versus Git commit SHAs

- The ledger records **SHA-256 hashes of the 644 candidate source files** (content hashes).
- The table records **Git commit SHAs** of the new commits that carry those files.
- Git stores line endings as LF in blobs. The Windows candidate working tree has 528 CRLF files,
  102 LF files, 10 mixed-line-ending files and 4 binary files. All 644 Git blobs equal the candidate
  file bytes after CRLF-to-LF normalization, and there are no other content differences.
- The new Git commit SHAs are therefore different from the content hashes by design.
  Use the reconstruction steps below to rebuild the exact tested bytes and verify all 644 hashes.

## Reconstruction steps for the candidate

Requirements: Git and Python 3.10+ (no third-party packages).

1. Create an empty directory, for example `<candidate>`.
2. Clone each of the nine repositories at the review branch:

   ```bash
   mkdir -p <candidate>/repos
   for repo in SmartCorePlatform SmartCoreIdentity SmartCoreBusiness \
       SmartCoreBusinessCapability SmartCoreInventory SmartCoreGrowth \
       SmartCoreFinance SmartCoreCommunication arazgoldgalery; do
     git clone --branch review/araz-01-cloud-handoff \
       "https://github.com/amirfassadi/$repo.git" "<candidate>/repos/$repo"
   done
   ```

   The reconstruction script accepts clones with LF or CRLF checkout line endings; it normalizes
   the text files first and then applies the tested endings.

   For SmartCorePlatform, the branch head is the handoff commit; its parent is source content
   commit `36163b5134a63d3dc420b2e1e3eaecdc0f2dd439`. The handoff commit only adds `docs/handoff/`.

3. Run the reconstruction script from the cloned SmartCorePlatform handoff folder. It restores
   the tested line endings with `araz-01-line-endings.json` and verifies every SHA-256 hash:

   ```bash
   python "<candidate>/repos/SmartCorePlatform/docs/handoff/reconstruct-candidate.py" "<candidate>"
   ```

   Expected output: `Reconstructed and verified 9 modules and 644 files.`

4. Optional independent check with the candidate tool:

   ```bash
   python -c "import sys; sys.path.insert(0, '<candidate>/repos/SmartCorePlatform/tools/araz-integration'); import candidate; candidate.RECORD='araz-revisions.codex-managed-panels.json'; candidate.verify(candidate.Path('<candidate>'))"
   ```

   Expected output: `Verified 9 modules and 644 files.`

A plain `git clone` without the manifest step does **not** reproduce the exact candidate hashes:
Git blobs are LF-normalized and Windows checkout converts every text file to CRLF, which breaks
the 102 LF and 10 mixed-ending files. The manifest script is the deterministic method.

## Section O validation evidence

Environment: isolated state directory
`C:\Users\Amir\AppData\Local\SmartCorePlatform\P01-ARAZ01-20261216-managed-panels`,
PostgreSQL 18.6 on port `55462`, locked NuGet restore, `NuGetAudit=true`,
`NuGetAuditMode=all`, Node 24.20.0, .NET 10.0.100, Chrome/Playwright browser gate.

Results recorded in section O of `ARAZ-01-report.fa.md`:

- Ledger verification: **PASS** (9 modules, 644 files; ledger SHA-256 `313cac1f...`).
- SWC preflight: **PASS** (`@swc/core` 1.16.18 native binding loaded).
- `db-init`: **PASS** (exit 0, 2026-12-16 `06:03:45Z` to `06:04:19Z`).
- Locked NuGet restore with audit enabled: **PASS**; `packages.lock.json` unchanged before and
  after both runs (`81cc27608dd0706944bbe18dc0514b24929971d2e2e66f2d2bc522f05bc0badf`).
- Builds, migrations, password reset, Growth, Business, BFF host configuration, health checks:
  **PASS**.
- `ARAZ CHROMIUM PASS`, `BROWSER_COMMERCE_INVENTORY_POSTGRES PASS`,
  `B04 CUSTOMER ADMIN PASS`: **PASS**.
- K03 purchase-document checks (create, replay, conflict, list, read, outage, restart): **PASS**.
- Managed-panels Chromium: **PASS**.
  `ARAZ MANAGED PANELS CHROMIUM PASS: owner customer and purchase details rendered; non-owner panels hidden.`
  Owner sees `#customer-admin-panel` and `#purchase-document-panel`; a non-owner selects the same
  business (`#detail-id` equals `businessId`, visible) and both management panels stay hidden.
  Test file: `repos/arazgoldgalery/e2e/managed-panels.mjs`,
  SHA-256 `5e39e0b7de3509c731b40ce3495e4d8002de38573248469ed465dddd223bc004`.
- BFF capability audit: **PASS**.
- Full `test-bff` workflow: **FAIL, exit 1 in both full runs**.
  - Run 1: 2026-12-16 `06:09:32Z` to `06:21:40Z`, exit 1.
  - Run 2: 2026-12-16 `06:22:12Z` to `06:31:11Z`, exit 1.
  - Both runs stopped at the invitation registration Chromium step, after managed-panels passed.

Sanitized error text (same in both full runs):

```text
AssertionError: Araz invitation Chromium acceptance failed (ARAZ INVITATION CHROMIUM FAIL at register new invitee through the Identity BFF: TimeoutError).
Identity/BFF/Business/Commerce/Inventory live B1 acceptance failed (exit 1).
```

Relevant source and test paths in this candidate:

- `repos/SmartCoreIdentity/scripts/bff-business-checks.py` line 1355
  (SHA-256 `cba9574b949607791c182211c1d22ff790b14b1e0cb6537dddeec1111ec86186`)
  raises the assertion.
- `repos/arazgoldgalery/e2e/invitation-flow.mjs` lines 280-285
  (SHA-256 `576ea2aedb9a2f0bf38d44b8d13a75e26f4efe5226b5468ec277b790fa66807e`):
  after clicking `#registration-submit`, `#registration-verification-form` never becomes visible
  and the wait times out.
- `repos/arazgoldgalery/public/app.js` and `repos/arazgoldgalery/public/index.html` contain the
  embedded registration form; the browser posts `/bff/register` and expects HTTP 202 with
  `status === "AwaitingVerification"`.

Local-only witness files (not committed; raw logs are excluded):

- State directory `C:\Users\Amir\AppData\Local\SmartCorePlatform\P01-ARAZ01-20261216-managed-panels\`:
  `test-bff.status.txt`, `test-bff.stdout.run2-invitation.log`, `test-bff.stderr.run2-invitation.log`,
  `test-bff.stdout.run1-managedpanels.log`, `test-bff.wrapper-exit.txt`, `swc-preflight.log`,
  `repo-state-before.txt`, `repo-state-after.txt`.
- Cleanup after the runs: `db-stop` exit 0, `pg_ctl status` exit 3, `pg_isready` exit 2, no
  `postmaster.pid`, ports `55462`, `28271`, `28272`, `28280`, `28281`, `28282` free.
- Candidate and original working-tree integrity: **PASS**; the nine original working trees kept
  their before state (HEADs and status counts).

## Workflow triggers checked before pushing

- `SmartCoreIdentity`: `backend.yml`, `browser-scaffold.yml`, `documentary-checks.yml`,
  `local-preflight.yml`, `private-vps-bundle.yml`, `private-workspace.yml` trigger on `push`
  (and `pull_request`) with `contents: read`. They run CI checks only; no deploy job. A push to
  `review/araz-01-cloud-handoff` starts these read-only checks.
- `SmartCorePlatform`: `console.yml` triggers on push to paths that include
  `tools/sync-design.mjs` (changed by this candidate), read-only check only.
  `domain-restoration.yml` triggers only on `workflow_dispatch` and pull-request paths; no push
  deploy. No production deployment workflow exists in this repository.
- `arazgoldgalery`: `preview.yml` triggers on push to `main`, on `pull_request`, and
  `workflow_dispatch`. The branch `main` does not exist on the remote; the default/production
  branch is `production` and was not touched. No pull request was opened.
- No repository has a deploy workflow triggered by pushing this review branch.

## Sanitization and exclusions

- Only ledger-selected source files are pushed, plus this `docs/handoff/` folder in
  SmartCorePlatform.
- Excluded: credentials, tokens, API keys, private keys, real customer data, local test databases,
  local PostgreSQL data, raw logs, generated output, `.next`, `bin`, `obj`, `node_modules`,
  `test-results`, `playwright-report`, `.env` files (only `.env.example` is present), archives.
- Password-like strings in the committed test files are synthetic test fixtures
  (for example `Test-password-identity-2026!` and `Araz isolated fixture password 42`), not real
  credentials. The local VPS address and site inventory in `deploy/sites.json` and deployment docs
  are part of the approved candidate ledger file set.
- Raw validation logs and local absolute paths outside the repository layout are not committed.
  This handoff document contains only the sanitized summary above.

## What the remote branches still cannot reproduce

- A fresh clone alone does not reproduce the exact Windows candidate SHA-256 hashes without the
  line-ending step: Git blobs are LF-normalized. Use `reconstruct-candidate.py` and
  `araz-01-line-endings.json` to get the exact 644 hashes.
- Raw evidence logs, the isolated PostgreSQL cluster/state directory, local NuGet caches, Chrome
  binary and Windows-specific environment variables are not in GitHub. A reviewer must recreate a
  local environment to rerun the full `test-bff` workflow.
- The full `test-bff` workflow is not a GitHub Actions workflow; the pushed branch checks cover
  only the repository CI jobs. The invitation Chromium timeout in `bff-business-checks.py` line
  1355 and `invitation-flow.mjs` lines 280-285 is still present and unfixed in this baseline.
- ARAZ-01 stays **INCOMPLETE** until that invitation registration failure is fixed and a full
  `test-bff` run passes.
