> Current local layout (2026-11-06): open `../../SmartCorePlatform.code-workspace` from the repository root. All active repositories are sibling directories under the collection `repos/`. Earlier path examples below describe the pre-consolidation layout. See the collection README and maintenance report for current paths.

# Corrected SmartCore implementation manifest

## Canonical implementation

| Repository | Review branch | Implementation SHA | Role |
| --- | --- | --- | --- |
| https://github.com/amirfassadi/SmartCoreBusiness | `codex/business-domain-validation` | `193353848bcd427195bb71529f0cd8b0ce1a3493` | Canonical Business foundation, atomic repository/application flow and locale/profile projection |
| https://github.com/amirfassadi/SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | Canonical Service semantics, category adapter and sibling integration |
| https://github.com/amirfassadi/SmartCorePlatform | `codex/unified-console` | PR #12 final review head | Console, ownership, workspace, restoration and implementation handoff |
| https://github.com/amirfassadi/SmartCoreIdentity | development review branch/commit | `619c7583f94597a5f662704c981ec5d7ebf69816` | Development Identity UI and implementation review evidence |
| https://github.com/amirfassadi/SmartCoreServiceBusiness | optional legacy UI view/branch | `2d087c5c6f7936ec2662a93a25a458efde8c91d4` | Legacy visual/reference UI only |

The Platform SHA is updated after the delivery commit and recorded in the latest
handoff. No manifest entry means `main` is the implementation authority.

## Ownership map

- SmartCoreBusiness owns generic Business data, locale/profile, supported default
  locale and capability activation metadata.
- SmartCoreBusinessCapability owns Service semantics, category lookup boundaries,
  Service creation and Service translation reads.
- SmartCoreIdentity owns canonical Identity implementation and authentication
  boundaries.
- SmartCoreServiceBusiness is not canonical Business infrastructure and does not
  own schema/API decisions for the new model.
- KimiaBeauty is postponed and absent from canonical module implementation.

The current collection workspace includes the independent Araz frontend. Its repository list and local base commits are recorded in `../../maintenance/REPOSITORIES.json`; historical reconstructed views are archived, not active workspace roots.

## Local-only exclusions

The Git delivery does not claim a full machine backup. It excludes:

- root Platform unexplained deletions;
- unrelated local untracked files and credentials;
- private runtime environments, customer data, database dumps and secrets;
- private Identity stack execution output not committed by the source review;
- dependency/build folders and browser runtime artifacts.

The portable generator targets the consolidated collection. Run from this repository:

```powershell
node tools/generate-corrected-workspace.mjs --workspace-root ../..
```

The default output is `SmartCorePlatform.generated.code-workspace` in the collection.
Use `--output <workspace-file>` to select a different output. The template contains
relative paths for the canonical repositories, including `arazgoldgalery`; it does
not restore original/legacy duplicate roots. Every referenced folder must exist.

## GitHub restoration credential

GitHub Actions cross-repository checkout requires repository-secret
`SMARTCORE_REVIEW_TOKEN` with read-only Contents permission for the two pinned
Business repositories. The secret is an owner configuration, not a source code
deliverable. The workflow stops explicitly until this minimum read credential
is available. No credential is stored in this repository or archive.
