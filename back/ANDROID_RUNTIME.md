# VocabMaster Android runtime (port 8082)

This is an opt-in runtime; Windows and the current production manifest are not changed by installing these files.

## Before switching production

- Install Termux and Termux:Boot from the same trusted distribution. Open both once.
- Transfer the backend source into Termux's private home. Do not put the real .env, SQLite database, uploads or credentials into a public Git repository or shared phone storage.
- Install Node.js, Git, util-linux and required native build tools in Termux. Reinstall npm dependencies for Android (do not copy Windows node_modules). The backend uses native better-sqlite3/bcrypt and optional voice dependencies; check installation and runtime compatibility on the phone.
- Create a consistent SQLite backup using the SQLite backup mechanism or while the existing writer is stopped; do not copy a live WAL database as a single file. Restore and verify the database, assets, JWT configuration and login locally before switching. Never operate two writable copies as if they were one database.
- Build the frontend with the existing GitHub Pages workflow so it understands the version 2 Android manifest before publishing that manifest. Until then, keep the old production route.
- Authenticate Git on the phone with a credential scoped to the existing repository's Contents write permission. Use a secure credential helper or private key; do not put tokens in source, command-line arguments, screenshots or backend.json. The existing publisher uses HTTPS Git.
- Run npm ci and npm run build from back/ on the phone, then test port 8082 and existing authentication in a safe test configuration. The Android profile binds the API to loopback. Verify the public API is appropriate to expose; HTTPS does not replace application authentication.

## Option A: keep the installed PortForwarder application

From the transferred back directory, after building and preparing production:

```sh
bash scripts/install-android-hooks.sh share
```

Start the installed boot hook once in Termux (after you have verified the migration and compatible frontend):

```sh
bash ~/.termux/boot/90-vocabmaster
```

In PortForwarder choose local port 8082, then Start. Use Share and select Termux if it is available for the shared text. Termux calls its URL opener and records just the explicitly shared HTTPS URL. If the share contains a format that Termux does not recognize as a URL, copy the URL and use the fallback in Termux:

```sh
npm run android:link -- https://example-only.trycloudflare.com
```

The example is not a live URL. Replace it with the current URL locally on the phone; do not paste secrets.

The publisher proves the tunnel reaches the exact local backend using a fresh ECDSA challenge and then publishes only the URL, public verification key, provider and version to the existing backend-runtime branch. The frontend refreshes from that branch at runtime. No frontend .env edits or rebuild are needed on later link changes.

Important: PortForwarder has no documented automatic URL export API. This option requires Share again after a new tunnel URL is generated. No access to notifications, accessibility, clipboard polling or app-private files is requested.

## Option B: automatic URL detection, without the PortForwarder UI

Install the supported cloudflared package in Termux and stop the other tunnel if no longer needed. Once the data and frontend are verified:

```sh
bash scripts/install-android-hooks.sh managed
bash ~/.termux/boot/90-vocabmaster
```

This mode supervises its own cloudflared process, parses only the generated public URL from its output, and publishes a verified replacement automatically. Termux:Boot can run the hook at boot. A lock prevents duplicate hook instances. Android may still kill background services; configure battery settings appropriately. A device without network, a stopped process or a Quick Tunnel outage cannot serve the website. Quick Tunnels have no production SLA; the URL may change.

## Privacy and limitations

- No hardware identifiers, device name, Android ID, IMEI, fingerprint, network IP or screen resolution are queried.
- Only application runtime output and an explicitly shared tunnel URL are used; the hooks do not access other applications' data.
- The public URL and public verification key are intentionally published to the existing routing branch. The URL is not a password. Keep all tokens and private keys out of public manifests and logs.
- GitHub Raw caching, tunnel recovery and Android scheduling can delay discovery; failed requests are not blindly replayed. A new origin is verified before normal API/WebSocket use, not a guarantee against all attacks.
- A current Android manifest prevents the Windows publisher from automatically overwriting it. A rollback to the Windows database requires an explicit operator migration and restoration of the prior version 1 manifest; do not switch automatically between different writable databases.
- No device installation or live cutover is performed by adding these scripts to the Windows project.
