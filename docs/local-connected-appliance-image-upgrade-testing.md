# Local testing: connected appliance update (Software updates + overview alert)

Use this guide to exercise the **connected** image-upgrade UI in `agent-ui` (overview alert, Software updates connected view, confirm modal, download-from-planner flow) against local **migration-planner** + **assisted-migration-agent**.

For **disconnected** manual upload only, see [local-appliance-image-upgrade-testing.md](./local-appliance-image-upgrade-testing.md).

Production appliances run a host updater after the image is staged; on a laptop that step does not exist—the steps below account for that.

## Architecture (local)

```text
Browser (agent-ui :3001)
    → /agent/api/v2 → agent (:8000)
Agent
    → planner **agent** API (:7443)   ← “console” in dev (--console-url)
Planner
    :3443  user API (create sources, UI console)
    :7443  agent API (status, image-upgrade-status, …)
```

## Prerequisites

- Three repos checked out as siblings (paths below are examples):
  - [migration-planner](https://github.com/kubev2v/migration-planner)
  - [assisted-migration-agent](https://github.com/kubev2v/assisted-migration-agent)
  - [migration-planner-agent-ui](https://github.com/kubev2v/migration-planner-agent-ui) (branch with connected Software updates / OMA-3066)
- Node.js 20+ and Yarn in the UI monorepo (`yarn install` at repo root)
- Agent built with OPA policies (`make build`, `make setup-opa-policies`)
- vCenter **or** existing collection data under the agent `--data-folder` (to reach `/report` after login)

### Agent change required for local planner (none auth)

With `MIGRATION_PLANNER_AGENT_AUTH_ENABLED=false`, planner identifies the source on  
`GET /api/v1/agents/{id}/image-upgrade-status` only via the **`sourceId` query parameter**.

The agent must send that query on image-upgrade checks (implemented in `pkg/console.NewConsoleClient` by passing `cfg.Agent.SourceID`). **Use an agent build that includes this fix** before testing; otherwise `imageUpgradeStatus.latest` stays `null` and the update alert never appears.

Upstream detail: [assisted-migration-agent/docs/appliance-image-upgrade.md](https://github.com/kubev2v/assisted-migration-agent/blob/main/docs/appliance-image-upgrade.md) (connected download section).

---

## 1. Start migration-planner

From [migration-planner/doc/run-locally.md](https://github.com/kubev2v/migration-planner/blob/main/doc/run-locally.md):

```bash
cd migration-planner
make build
make kill-db
make deploy-db
make setup-opa-policies

export MIGRATION_PLANNER_AGENT_AUTH_ENABLED=false
export MIGRATION_PLANNER_AUTH=none

make run
```

Planner listens on **https://localhost:3443** (user API) and **http://localhost:7443** (agent API). On startup you should see a log line that **agent authentication is disabled** (none authenticator).

Check served appliance version (used for “update available”):

```bash
curl -s http://localhost:3443/api/v1/info | jq '.agentVersionName, .minApplianceVersion'
```

Typical values come from `build/migration-planner-iso/config` (e.g. `main-release-0.36-…` with minimum `v0.36.0`).

### Stage an appliance image for planner (required for download / “Update now”)

Planner only returns a download URL if `migration-planner-agent.tar` sits **next to the configured ISO** (`MIGRATION_PLANNER_ISO_PATH`, often `rhcos-live-iso.x86_64.iso` in the planner working directory):

```bash
cd migration-planner

cp ../assisted-migration-agent/internal/services/testdata/image_upgrade/konflux-oci.tar \
  ./migration-planner-agent.tar
```

For a quick validation smoke test, run the agent with the version that fixture expects (see that directory’s README). For a path closer to your served release, export a real OCI archive with `skopeo copy --format oci …`.

---

## 2. Create a source and record IDs

The agent **`--source-id` must match a source that exists in planner**. Example UUIDs from docs are **not** auto-created.

```bash
SOURCE_RESPONSE=$(curl -s -X POST 'http://localhost:3443/api/v1/sources' \
  -H 'Content-type: application/json' \
  --data '{"name": "local-connected-test"}')

export SOURCE_ID=$(echo "$SOURCE_RESPONSE" | jq -r '.id')
export AGENT_ID=$(uuidgen)   # or any fixed UUID you prefer

echo "SOURCE_ID=$SOURCE_ID"
echo "AGENT_ID=$AGENT_ID"
```

Verify:

```bash
curl -s "http://localhost:3443/api/v1/sources/$SOURCE_ID" | jq '.id'
```

---

## 3. Version channel hack (`updateAvailable`)

Planner compares **served** vs **current** appliance version **only within the same channel**:

| Channel | Example |
|--------|---------|
| prod | `v0.36.0` |
| dev | `main-release-0.36-91b5ba5` |

If the agent reports `v0.36.0` but planner serves `main-release-0.36-…`, `updateAvailable` is **`false`** (cross-channel). The UI will not show an update.

**For local connected UI testing**, run the agent on **dev** format **older than** the served SHA, e.g.:

```bash
AGENT_VERSION=main-release-0.36-1111111   # 7-char hex ≠ served commit
```

Use any valid `main-release-<major>.<minor>-<7 hex>` other than the planner’s `agentVersionName`.

After planner reports `updateAvailable: true`, planner stores the agent version from status reports. If you change `--version`, **restart the agent** so status and image-upgrade cache refresh (successful planner checks are cached in memory for about **3 hours**).

---

## 4. Start assisted-migration-agent

```bash
cd assisted-migration-agent
make build

export DATA_FOLDER=/tmp/agent-data
mkdir -p "$DATA_FOLDER"

bin/agent run \
  --agent-id "$AGENT_ID" \
  --source-id "$SOURCE_ID" \
  --opa-policies-folder ./policies \
  --data-folder "$DATA_FOLDER" \
  --version "$AGENT_VERSION" \
  --console-url http://localhost:7443 \
  --authentication-enabled=false
```

| Flag | Why |
|------|-----|
| `--console-url http://localhost:7443` | Agent API on planner, **not** `:3443` |
| `--authentication-enabled=false` | Matches planner none auth (no JWT file) |
| `--version` | Must be valid (not `DEV`); see channel hack above |

Agent UI API: `http://localhost:8000/api/v2/…`

Optional: `--mode connected` or enable **data sharing** in the UI (see below).

---

## 5. Start agent-ui

On a branch that includes connected Software updates (OMA-3066):

```bash
cd migration-planner-agent-ui/apps/agent-ui
yarn start
```

Open **http://127.0.0.1:3001**. Vite proxies `/agent/api/v2` → `http://localhost:8000`.

---

## 6. Verification checklist (before using the UI)

### Planner image-upgrade (manual curl)

**Must include `sourceId`** when agent auth is disabled:

```bash
curl -s "http://localhost:7443/api/v1/agents/$AGENT_ID/image-upgrade-status?sourceId=$SOURCE_ID" | jq .
```

Expect `updateAvailable: true` when channels and versions are aligned.  
Calling the same URL **without** `?sourceId=` returns  
`{"message":"agent identity carries no valid source"}` — that is expected for manual curls, not what the patched agent sends.

### Agent status (what the UI reads)

```bash
curl -s http://localhost:8000/api/v2/agent | jq '{
  mode,
  console: .consoleConnection.status,
  current: .imageUpgradeStatus.currentVersion,
  latest: .imageUpgradeStatus.latest,
  upload: .imageUpgradeStatus.upload
}'
```

For the overview alert and connected Software updates:

- `mode`: `"connected"`
- `consoleConnection.status`: `"connected"`
- `imageUpgradeStatus.latest.updateAvailable`: `true`
- `latest.latestVersion` ≠ `current`

If `latest` is `null`: image-upgrade check never succeeded (old agent binary, wrong `source-id`, planner down, or planner 401/404). Check agent logs for `checking for image upgrade`.

### Enable connected mode

1. Log in / collect so you reach `/report`.
2. Turn on **data sharing** (credentials / discovery) so `mode` becomes `connected`.
3. Wait one console heartbeat (~5s default `--console-update-interval`), then re-run the agent `jq` command above.

---

## 7. UI test script

| Step | Where | What to verify |
|------|--------|----------------|
| 1 | Overview | Teal **Update available** alert; **Appliance version** line shows **Update available** link |
| 2 | Appliance → Software updates | Connected layout (not file upload), current version, alert |
| 3 | Software updates | **Update appliance** → confirm modal → **Update now** |
| 4 | Workload guard | With collection/inspection running, update action disabled |
| 5 | New OVA path | If planner returns `meetsMinimumVersion: false` / `new-ova-required`, warning and no in-place button |

Dismissed overview alerts: `sessionStorage` key `oma-overview-update-alert-dismissed-version`.

---

## 8. Connected download API (optional)

Same as the UI **Update now**:

```bash
curl -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8000/api/v2/image-upgrades
```

Poll:

```bash
curl -s http://localhost:8000/api/v2/agent | jq '.imageUpgradeStatus.upload'
```

Expect `downloading` → `validating` → `idle`.

---

## Troubleshooting (local hacks)

| Symptom | Cause | Fix |
|--------|--------|-----|
| `source … not found` on `:3443` | Source never created | `POST /api/v1/sources`, use returned `id` as `--source-id` |
| Planner image-upgrade 401, `agent identity carries no valid source` on **manual** curl | Missing `?sourceId=` | Add query param; patched agent adds it automatically |
| `latest: null`, no overview alert | Failed image-upgrade check | Rebuild/restart agent with `sourceId` fix; confirm planner 200 with query above |
| `updateAvailable: false` on planner | prod vs dev version mix | Use `main-release-0.36-<sha>` on agent vs served `main-release-0.36-…` |
| Alert still missing after planner fix | Stale in-memory cache | **Restart agent** after planner shows `updateAvailable: true` |
| **Update failed**: `image upgrade already in progress` | Prior `updates/*.tar` or stuck download | `rm -f "$DATA_FOLDER/updates/"*.tar` and `updates/.staging/*.part`; restart agent |
| Stuck **Updating appliance** full screen | Connected flow sets restart gate; no host reboot locally | `sessionStorage.removeItem("oma-image-upgrade-pending"); location.reload()` |
| Disconnected upload in dev skips gate; connected does not | By design in `imageUpgradeSession` | Use sessionStorage clear above for connected tests |

Between repeated **Update now** attempts on a laptop, clear staged archives:

```bash
rm -f "$DATA_FOLDER/updates/"*.tar
```

---

## References

- Planner local setup: [migration-planner/doc/run-locally.md](https://github.com/kubev2v/migration-planner/blob/main/doc/run-locally.md)
- Agent image upgrade API: [assisted-migration-agent/docs/appliance-image-upgrade.md](https://github.com/kubev2v/assisted-migration-agent/blob/main/docs/appliance-image-upgrade.md)
- Disconnected upload (same agent/UI stack): [local-appliance-image-upgrade-testing.md](./local-appliance-image-upgrade-testing.md)
- General UI dev: [DEVELOPMENT.md](./DEVELOPMENT.md)