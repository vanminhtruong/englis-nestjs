# Android backend OTA (runtime contract v1)

The APK at E:/test/test android/PortForwarder-VocabMaster-ARM64-OTA.apk has a pinned RSA-3072 public key and checks the public backend-ota branch while its server is enabled. It updates compiled JavaScript only, with exactly the bundled dependency lock and database schema. Changes to entities, migrations, database configuration, the dependency lock, native libraries, Node, Java or non-JS assets require a separate APK/runtime release. The routing branch backend-runtime and existing frontend deployment are independent.

## Local release

1. Commit and push reviewed backend source changes to main first.
2. Run from back: npm run android:release.
3. The command compiles and runs the entire backend test suite in a disposable workspace, compares the schema and dependency contract, packages only compiled JavaScript, signs the manifest, and publishes an independent commit on backend-ota. It does not checkout the branch, rewrite main, or upload any database or .env.
4. For a local-only signed archive (no remote write): npm run android:release:check.

The signing key is retained in the private build folder on E:. Preserve it securely; do not upload it to a public branch or send it in chat. The APK signing key is separate.

## GitHub Actions automation

The workflow publish-android-backend.yml runs after relevant main pushes. It needs the repository Actions secret ANDROID_OTA_SIGNING_KEY containing the original OTA private PEM. If gh is authenticated to the correct account with repository administration permission, set the secret locally with:

    gh secret set ANDROID_OTA_SIGNING_KEY --repo vanminhtruong/englis-nestjs < "E:/test/test android/android-portforwarder-build/ota-private-signing.pem"

On PowerShell, use a trusted local file stream, or use the GitHub repository Settings / Secrets and variables / Actions UI. Never put the PEM in Git, output or screenshots. Missing credentials, tests that fail or incompatible dependencies/schema stop the release; the phone continues serving its last working version.

## Phone behavior

Enable Automatically update backend (signed OTA). Android checks roughly every 30 seconds, validates the signed version and archive SHA-256, rejects replayed or incompatible releases, and starts the candidate on a separate loopback port using a disposable database. The maintenance gateway temporarily blocks requests during the cutover, the old backend is stopped, SQLite is backed up, and the new backend is started. If startup fails, it restores the previous code and snapshot. The tunnel process is kept alive where possible. Active requests/WebSockets may disconnect briefly, and routing proof may need republication. Do not expect zero downtime.

Use the same signing certificate when installing the new APK; do not uninstall the old app. No real data, device identifiers, or routing credentials are included in OTA downloads. Production tunnel functionality still depends on the phone and existing routing configuration.
