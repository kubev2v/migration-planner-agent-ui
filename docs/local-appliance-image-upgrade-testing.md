# Local testing: disconnected appliance image upload (Software updates)

Use this flow to exercise **Software updates** in `agent-ui` against a local [assisted-migration-agent](https://github.com/kubev2v/assisted-migration-agent) backend. Production appliances run a host updater after upload; on a laptop that step does not exist—steps below account for that.

## Prerequisites

- Node.js 20+ and Yarn (monorepo root: `yarn install`)
- `assisted-migration-agent` cloned and built (`make build`, `make setup-opa-policies` if needed)
- vCenter collection **or** existing data under the agent `--data-folder` (required to reach `/report` after login)

## 1. Start the agent

Default builds report version **`DEV`**, which upload validation rejects. Pass a real version at run time:

```bash
cd assisted-migration-agent

export AGENT_ID=550e8400-e29b-41d4-a716-446655440000
export SOURCE_ID=6ba7b810-9dad-11d1-80b4-00c04fd430c8
export DATA_FOLDER=/tmp/agent-data
mkdir -p "$DATA_FOLDER"

bin/agent run \
  --version v0.36.0 \
  --agent-id "$AGENT_ID" \
  --source-id "$SOURCE_ID" \
  --opa-policies-folder ./policies \
  --data-folder "$DATA_FOLDER" \
  --authentication-enabled=false
```

Use a version that satisfies the image’s `io.kubev2v.oma.min-upgrade-version` label (often **`v0.36.0`** or newer for current appliance images). Branch-style versions such as `main-release-0.31-212e974` also work when they match the archive metadata.

API: `http://localhost:8000/api/v2/…`

## 2. Start the UI

```bash
cd migration-planner-agent-ui/apps/agent-ui
yarn start
```

Open **http://127.0.0.1:3001** → **Appliance → Software updates**.

Vite proxies `/agent/api/v2` → `http://localhost:8000`. Override with:

```bash
VITE_API_BASE_URL=http://localhost:8000 yarn start
```

## 3. What to upload

### Quick UI smoke test (~8 KiB)

In the agent repo:

`internal/services/testdata/image_upgrade/konflux-oci.tar`

Run the agent with `--version main-release-0.31-212e974` when using this fixture.

### Team test image (Google Drive)

Shared OCI appliance archive for manual upload tests:

**[migration-planner-agent.tar (Google Drive)](https://drive.google.com/file/d/13Z6FgE2AvRUuHIJvBCzbj4Ltu_-m9vEC/view?usp=sharing)**

1. Open the link and download the file (browser download is the most reliable for Drive).
2. Run the agent with `--version v0.36.0` or newer (see §1), unless upload returns a **400** that names a different minimum—then match that version.
3. Clear any prior staged upload: `rm -f "$DATA_FOLDER/updates/"*.tar`
4. Upload in **Software updates**, or post directly to the agent (better for large files):

```bash
curl -s -w "\nHTTP %{http_code}\n" \
  -X POST http://localhost:8000/api/v2/image-upgrades \
  -F file=@/path/to/migration-planner-agent.tar
```

If the UI shows **502** but the agent log shows **409** in a few milliseconds, remove `updates/*.tar` and try again; the Vite proxy can mis-report errors when the agent rejects the request before the full body is received.

### Real appliance image (build your own)

Export OCI (not `docker save`). See `assisted-migration-agent/docs/appliance-image-upgrade.md`:

```bash
skopeo copy --override-os linux --override-arch amd64 --format oci \
  docker://<appliance-image-reference> oci-archive:agent-image.tar
```

Large files are more reliable via `curl` directly to the agent (see §5).

## 4. Dev-only UI behavior

When `yarn start` is used (`import.meta.env.DEV`):

- A successful upload (**HTTP 202**) shows a green **Image accepted** alert and **does not** open the full-screen restart gate (no host updater locally).
- Production builds still persist the restart gate after upload.

If you are stuck on a blank page or “Updating appliance” from an older session:

```js
sessionStorage.removeItem("oma-image-upgrade-pending");
location.reload();
```

## 5. Verify with curl (optional)

```bash
curl -s -w "\nHTTP %{http_code}\n" \
  -X POST http://localhost:8000/api/v2/image-upgrades \
  -F file=@/path/to/image.tar
```

- **202** — accepted and staged under `<data-folder>/updates/`
- **400** — invalid image or version (check agent JSON `error` and running `--version`)
- **409** — a `*.tar` already exists in `updates/` (see troubleshooting)

## Troubleshooting

| Symptom | Likely cause | Fix |
|--------|----------------|-----|
| `invalid running appliance version, "DEV"` | Agent built/run as DEV | Restart with `--version v0.36.0` (or compatible) |
| UI **502** on upload, agent log **409** in ~5 ms | Previous upload left `updates/*.tar`; agent rejects before body is read; Vite proxy may show 502 on large uploads | `rm -f "$DATA_FOLDER/updates/"*.tar` and retry; use `konflux-oci.tar` through UI or `curl` for big files |
| **409** from curl | Same as above | Remove `updates/*.tar` |
| Stuck on restart gate | Local host never applies image | Clear `oma-image-upgrade-pending` (§4) or use current `main` UI dev behavior |

## References

- Agent upload/validation: `assisted-migration-agent/docs/appliance-image-upgrade.md`
- General UI setup: [DEVELOPMENT.md](./DEVELOPMENT.md)