# THE BLACK HAT — Shell deployment candidate

Domain: https://theblackhat.ir
Source snapshot: `4bc01735d62a6456bf520c0c8ba8916f19192f44`. No mother-repository history, private documents, credentials, fonts or image binaries are included. Copyright remains reserved. The author has approved publishing this reviewed snapshot to the independent deployment repository. Actual website deployment still requires separate approval.

## Runtime and layout

The website is static. Deployment uses `/bin/sh` and standard Linux/cPanel tools: sha256sum, cp, mkdir, chmod, stat, mv, mktemp, find, dirname, sort, cmp and rm (only for cleanup of newly-created temporary uploads). There is **no Python or Node dependency on the host**, including Build.

`public/` is the approved 195-file static snapshot. `release-files.json` and `release-files.sha256` describe the same byte-preserved allowlist. `host-required-assets.json` and its SHA-256 counterpart describe 110 required host-only images. None of their bytes is bundled or written by these tools. Existing fonts and unknown host files remain untouched.

## Build and dry-run

```sh
/bin/sh tools/build.sh
/bin/sh tools/deploy.sh --target /home/azizmohammadii/public_html/theblackhat.ir/
```

Dry-run is the default. The script performs a complete 110-image existence/readability/no-symlink/checksum preflight before any target writes; a missing, unreadable or different image blocks the transfer. Immediately before each target-file mutation and before each atomic replacement it rechecks the existence and readability of all 110 images. Build/source checksums, target location and destination directory prerequisites must also pass.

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
