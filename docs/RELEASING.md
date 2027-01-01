# Releasing

Chrome updates installed extensions by itself when a higher `version` is published in the Chrome Web Store. A release is
therefore: bump the version, merge it, and run the Release workflow, which also sends the build to the store. The first release was `1.0.0` on 2026-11-11.

1. `pnpm release:version 1.1.0` sets the version in `manifest.json` and every `package.json` at once.
2. Move the `## Unreleased` entries in `CHANGELOG.md` under `## 1.1.0 - <date>`. `pnpm release:notes 1.1.0` shows the
   notes the release will get, and fails if that section is missing. The site and the extension each list their versions too:
   `apps/site/scripts/releases.mjs` and `apps/extension/src/features/news/releases.ts`. The build or a test fails without them.
3. Merge the release pull request, then run the **Release** workflow by hand on `main`, or push a tag such as `v1.1.0`. It runs
   the checks, builds `apps/extension/pr-sift-<version>.zip` and `pr-sift-mcp.tgz`, tags the version in `manifest.json` (a
   pushed tag must match it), and publishes a GitHub release with the changelog section as its notes and both files attached.
4. The workflow then uploads the zip to the Chrome Web Store and submits it for review. The store takes one submission at a
   time, so wait until an earlier one is live. Review can take from hours to days.

The step by step for an agent is in `.claude/skills/release/SKILL.md`. The site's changelog page and its Atom feed are
built from `CHANGELOG.md` on every deploy.

## The store upload

`scripts/publish-store.mjs` uses the Chrome Web Store API. It needs four repository secrets: `CWS_CLIENT_ID`,
`CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN` and `CWS_PUBLISHER_ID`. Without them it skips the upload, and the zip from the release
can be uploaded by hand in the [developer dashboard](https://chrome.google.com/webstore/devconsole). The API can't change the
listing's text or pictures: those are always changed there.

## Store listing

The text, images and privacy answers for the dashboard are in [STORE_LISTING.md](STORE_LISTING.md).
