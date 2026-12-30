# THE BLACK HAT — Shell deployment candidate

Domain: https://theblackhat.ir
Source snapshot: `4bc01735d62a6456bf520c0c8ba8916f19192f44`. No mother-repository history, private documents, credentials, fonts or image binaries are included. Copyright remains reserved. The author has approved publishing this reviewed snapshot to the independent deployment repository. Actual website deployment still requires separate approval.

## Runtime and layout

The website is static. Deployment uses `/bin/sh` and standard Linux/cPanel tools: sha256sum, cp, mkdir, chmod, stat, mv, mktemp, find, dirname, sort, cmp and rm (only for cleanup of newly-created temporary uploads). There is **no Python or Node dependency on the host**, including Build.

`public/` is the approved 195-file static snapshot. `release-files.json` and `release-files.sha256` describe the same byte-preserved allowlist. `host-required-assets.json` and its SHA-256 counterpart describe 111 required host-only images. None of their bytes is bundled or written by these tools. Existing fonts and unknown host files remain untouched.

## Build and dry-run

```sh
/bin/sh tools/build.sh
/bin/sh tools/deploy.sh --target /home/azizmohammadii/public_html/theblackhat.ir/
```

Dry-run is the default. The script performs a complete 111-image existence/readability/no-symlink/checksum preflight before any target writes; a missing, unreadable or different image blocks the transfer. Immediately before each target-file mutation and before each atomic replacement it rechecks the existence and readability of all 111 images. Build/source checksums, target location and destination directory prerequisites must also pass.

No image is fetched, reconstructed or automatically republished to resolve a missing prerequisite. This checkout is intentionally **not an empty-host installation**. Provision approved host-only dependencies privately, with the owner's explicit permission, before a real deployment.

## Future cPanel manual deployment

Keep the Git checkout outside document root. The author previously enabled `--apply` in `.cpanel.yml`; it runs Shell Build followed by an explicit transfer for `/home/azizmohammadii/public_html/theblackhat.ir/`. Do not invoke cPanel Deploy HEAD Commit without the author's approval; invoking this configuration can write site files. The proposed workflow is Update from Remote, review the approved commit, take a private backup, then explicitly Deploy HEAD Commit. No hosting connection or actual website deployment is activated by publishing this snapshot.

Only the 195 allowlisted Build files are copied. `.git`, controls, manifests, tools, images, fonts, `.htaccess`, `en/.htaccess`, `.htpasswd`, PHP settings and unknown files are never transferred or deleted. Existing document-root mode/ownership and host-only asset/config permissions are preserved. The root and existing delivery directories may already be 0750 or 0755; their modes are validated and never changed. Delivered files are 0644. Only missing directory components are created, explicitly with mkdir -m 0755; existing directories are never chmodded. Symlink targets are refused.

Writes are atomic per file, not a transaction across the entire release. A failed prerequisite stops further work; a verified private backup is still required for rollback after unexpected I/O/concurrent changes. Restore only affected allowlisted paths, preserving host configuration and unrelated files. Never extract this whole checkout into public_html.

Official cPanel workflow reference: https://docs.cpanel.net/knowledge-base/web-services/guide-to-git-set-up-deployment/

## Phase 09E — approved Git synchronization

The author approved committing and pushing the reviewed homepage refinement. Website deployment requires separate approval. The 104 existing image prerequisites remain unchanged; six author-approved deterministic transparent-PNG logo derivatives are additional private host-only dependencies (110 total). The Khanoumi lettering uses the original brand pink as explicitly requested. No image bytes are included in the repository. Provision any approved new dependencies through the private asset-transfer path before deployment. Do not invoke cPanel Deploy HEAD Commit until the author separately approves deployment and the private image prerequisites have been installed.

## Phase 09F — approved Git synchronization

The author approved committing and pushing the homepage hero and question carousel refinements, including removal of the hero focus frame, based on Phase 09E. No source artwork or host-only image dependency changed. All 110 image prerequisites and deployment guards remain intact. No image-transfer package is needed for 09F. The author will perform deployment separately; no deployment is performed by this Git synchronization.

## Phase 09G — author-approved final freeze

The author approved the homepage design, including the shared bilingual header, service titles/layout, independent SVG case dossiers, original character popovers, and full-height rear-view contact artwork. The 09F hero/carousel, spacing, cup colour and steam are preserved. No new design changes were made during final QA.

This approved code snapshot is frozen on `phase09g-final` in the private repository `azizmohammadiadv-stack/theblackhat`. The original private `main` history is retained; the public `theblackhat-deploy` remote and hosting are not updated by this operation. Publication synchronization and actual cPanel deployment require separate author approval.

Final local validation: 96 HTML routes at 1440/768/390/320 pixels (384 combinations), 74 interaction checks, 111 host-image hashes, 70 JavaScript syntax checks, 3 shell syntax checks, and 306 loopback HTTP file/hash checks. Static internal references, locale metadata, sitemap, mobile navigation, accessibility motion preferences, intro, carousel, portrait popovers, local confession game, evidence filters, story selection, cinema shelf and workshop disclosures passed. Four external URLs could not be live-verified from this environment and remain a manual release check. Physical devices, Safari/Firefox, screen readers and real host Apache are not claimed as tested.

Only `assets/media/phase09g/contact/back-view.png` is a new image dependency. Its original PNG bytes remain outside Git and are supplied in the private `BLACK_HAT_PHASE09G_HOST_ASSETS.zip`. All 110 previous image dependency rows are unchanged. The exact host-image guards now require 111 files; no security check was removed or weakened. The host configuration and `.cpanel.yml` are unchanged. Existing 0750/0755 directories must remain unchanged, new directories use 0755, and released files use 0644. The content deploy tool does not copy image bytes or overwrite host authentication files.

The public-content fingerprint and validation counts are recorded in `release-files.json` under `phase09g_freeze`. Detailed reports, screenshots, image bytes, private installation notes and the post-push commit receipt are retained outside this repository. No actual deployment is part of this freeze.

## Phase 09H — controlled automatic publication

This section supersedes the earlier manual-only deployment instructions. Approved production releases originate only from this public repository's `main`. GitHub Actions validates 195 public payload files, 111 host-only dependency declarations, 96 HTML pages and JavaScript syntax, then runs isolated Linux failure/rollback tests. A narrowly scoped job creates an immutable `blackhat-ci-<full-SHA>` tag only after a successful main validation. Experimental branches and pull requests cannot mark production releases.

A trusted, one-time-installed POSIX Shell agent lives outside the document root at `/home/azizmohammadii/blackhat-automation` (0700). cPanel Cron polls main, requires that exact CI marker, archives only the payload and checksum lists into a private release directory, and never executes candidate-provided scripts. No inbound webhook, SSH key, cPanel token, host password or stored GitHub secret is required. GitHub's built-in temporary job token has write permission only in the marker job; checkout credentials are not persisted.

Before target mutation the agent checks all 111 existing image hashes, symlink/path rules, 0750/0755 existing directories, source hashes, disk headroom, a verified private payload backup and existing live HTTP bytes. Files are replaced atomically one at a time (0644); new directories are 0755, existing directory modes stay unchanged. It never writes `.htaccess`, authentication/PHP settings, images or fonts, and never deletes unknown existing files. Protected settings are copied only into a private backup and checksum-checked; they are never restored or overwritten by deployment.

Success requires all 195 actual HTTPS file hashes on `https://theblackhat.ir` plus Persian/English 404 responses. Errors trigger restoration of touched payload bytes and modes, with a durable interruption journal for next-poll crash recovery. Automatic retry of the failed SHA is blocked. This is a per-file transaction with recovery, not an instantaneous whole-directory switch. A brief mixed-version interval is possible during replacement. Backups and logs remain private outside public_html and require owner retention management.

The agent starts disarmed. Complete its host preflight, then explicitly enable it and schedule `/bin/sh /home/azizmohammadii/blackhat-automation/agent.sh poll` in Cron. Manual cPanel Deploy uses the same installed agent and `--apply`, checks the approved main SHA, and cannot bypass CI. It safely fails if the trusted agent is absent or not enabled.

Emergency stop: remove the private `ENABLED` marker or disable only this Cron entry. Roll back a release using the trusted agent's `rollback <failed-or-current-full-SHA>` command; it refuses concurrent unknown edits. Do not copy host settings from Git or expose the private agent, backup or logs publicly. Host setup, observed preflight and first-live-release results are recorded in the separate private Phase 09H delivery report, not inferred from this README.

CI validation uses Python 3 and Node on GitHub Ubuntu runners only. The hosting runtime still needs only POSIX Shell, Git, curl with valid TLS, tar, GNU checksum/stat and standard Linux tools. Action dependencies are pinned to full commit IDs. No deployment occurs from `ci/**` test branches.

References: [cPanel Cron support](https://docs.cpanel.net/knowledge-base/web-services/guide-to-git-set-up-deployment-cron-jobs/), [GitHub least privilege and action pinning](https://docs.github.com/en/actions/reference/security/secure-use).

## Dana candidate — technical validation only
This non-production branch adds one central Persian stylesheet (196 payload files) and five exact host-only font prerequisite paths (111 existing images + 5 private fonts). Font bytes are never present in Git. Owner states prior purchase; domain licence coverage is owner-managed, unverified, and is not certified by CI. Main and the live site remain unchanged. Trusted host controls require an independently-installed compatibility update accepting only the old 195/111/0-font or new 196/116/5-font contract. No candidate code can update the installed host agent automatically.
