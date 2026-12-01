# sdd/ — spec-driven development

Everything Claude reads as context, kept as plain files in the repo.

| Folder | What lives here | Changes |
|---|---|---|
| [steering/](steering/) | Stable knowledge about the product and how we build it: product context, personas, design system, architecture, schema, conventions, testing | Rarely. Updated when a review finds a gap |
| [spec/](spec/) | One folder per feature: inputs (interviews) and the output of each phase (one-pager → mockups → tech design + tasks → test cases + report) | Every phase of every feature |

Steering is read every session. A spec is read only while its feature is in progress.
