#!/usr/bin/env bash
# On-demand GitHub Actions runners in Apple container. Every POLL seconds, ask GitHub whether a job is waiting for an
# `apple-container` runner; if so, start a single-use (JIT, --rm) runner container. Each container takes exactly one
# job, then exits and removes itself, giving the CPU/RAM back. No queued job = no container running. At most MAX
# containers at once.
#
# Adapted from thichhoc-class infra/runner/autoscale.sh. Both services run side by side on the same Mac, so container
# names (PREFIX), runner names (NAME_PREFIX) and the state dir must not overlap with the class service's
# `gh-runner-*` / `apple-*`. Run in the background via launchd: infra/runner/install-autoscale.sh.
# Needs `gh` logged in with admin access to REPO (to mint JIT configs).
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

REPO="${REPO:-thichhoc-org/design}"
IMAGE="${IMAGE:-gh-runner:latest}"
MAX="${MAX:-2}"
CPUS="${CPUS:-4}"
MEMORY="${MEMORY:-8G}"
POLL="${POLL:-15}"
IDLE_LIMIT="${IDLE_LIMIT:-300}" # a runner that has not picked up a job after this many seconds is stopped
LABEL="apple-container"
LABELS=(self-hosted linux ARM64 "$LABEL")
PREFIX="${PREFIX:-design-runner-}"          # container + volume names; must NOT start with the class's `gh-runner-`
NAME_PREFIX="${NAME_PREFIX:-apple-design-}" # runner names registered on GitHub
STATE="${STATE:-$HOME/Library/Application Support/gh-runner-autoscale-design}"
mkdir -p "$STATE"

log() { printf '%s %s\n' "$(date '+%F %T')" "$*"; }

running_slots() { # names of running slot containers; fails when the list cannot be read
  local out
  out=$(container list --all --format json 2>/dev/null) || return 1
  jq -r --arg p "$PREFIX" '.[] | select((.status.state // .status) == "running") | .configuration.id
    | select(startswith($p))' <<<"$out"
}

queued_jobs() { # number of queued jobs asking for LABEL
  local ids n=0 id
  # Filter the status here rather than with `?status=`: GitHub's filter sometimes returns nothing for a queued run.
  ids=$(gh api "repos/$REPO/actions/runs?per_page=50" \
    --jq '.workflow_runs[] | select(.status != "completed") | .id' 2>/dev/null)
  for id in $ids; do
    # a queued job that carries LABEL and whose labels are all in LABELS (never start arm64 for a job that wants x64)
    n=$((n + $(gh api "repos/$REPO/actions/runs/$id/jobs?filter=latest&per_page=100" 2>/dev/null |
      jq --arg l "$LABEL" --arg ours "$(IFS=,; echo "${LABELS[*]}" | tr A-Z a-z)" \
        '($ours | split(",")) as $o | [.jobs[] | select(.status=="queued")
          | (.labels | map(ascii_downcase)) as $jl | select(($jl | index($l)) and all($jl[]; . as $x | $o | index($x)))]
        | length' 2>/dev/null || echo 0)))
  done
  echo "$n"
}

runners_json() { gh api "repos/$REPO/actions/runners?per_page=100" 2>/dev/null || echo '{"runners":[],"error":true}'; }

start_slot() {
  local slot="$1" name jit
  name="${NAME_PREFIX}${slot}-$(date +%s)"
  local args=(-X POST "repos/$REPO/actions/runners/generate-jitconfig"
    -f name="$name" -F runner_group_id=1 -f work_folder=/home/runner/work)
  for l in "${LABELS[@]}"; do args+=(-f "labels[]=$l"); done
  jit=$(gh api "${args[@]}" --jq .encoded_jit_config 2>&1) || { log "cannot create JIT config: $jit"; return 1; }
  container rm "$PREFIX$slot" >/dev/null 2>&1 # a stopped leftover (--rm did not get to it) with the same name
  container volume inspect "${PREFIX}work-$slot" >/dev/null 2>&1 || container volume create "${PREFIX}work-$slot" >/dev/null
  if container run -d --rm --name "$PREFIX$slot" --cpus "$CPUS" --memory "$MEMORY" \
      --dns 1.1.1.1 --dns 8.8.8.8 -v "${PREFIX}work-$slot:/home/runner/work" \
      -e RUNNER_JITCONFIG="$jit" "$IMAGE" >/dev/null 2>&1; then
    printf '%s %s\n' "$(date +%s)" "$name" >"$STATE/$slot"
    log "started $PREFIX$slot ($name)"
  else
    log "could not start $PREFIX$slot"
    gh api -X DELETE "repos/$REPO/actions/runners/$(runners_json | jq -r --arg n "$name" '.runners[] | select(.name==$n) | .id')" >/dev/null 2>&1
    return 1
  fi
}

reap_idle() { # a runner up for more than IDLE_LIMIT without a job → stop the container and remove its registration
  local runners="$1" slot started name busy
  for slot in $(running_slots | sed "s/^$PREFIX//"); do
    [[ -f "$STATE/$slot" ]] || continue
    read -r started name <"$STATE/$slot"
    (($(date +%s) - started > IDLE_LIMIT)) || continue
    busy=$(jq -r --arg n "$name" '.runners[] | select(.name==$n) | .busy' <<<"$runners")
    # Stop only when GitHub says busy=false explicitly. An API error (empty list) or a missing runner means we do not
    # know whether it is mid-job, so leave it alone.
    [[ "$busy" == "false" ]] || continue
    # Runner.Worker only exists while a job runs — a second guard in case GitHub's `busy` lags.
    container exec "$PREFIX$slot" pgrep -f Runner.Worker >/dev/null 2>&1 && continue
    log "stopping $PREFIX$slot ($name): no job for ${IDLE_LIMIT}s"
    container stop "$PREFIX$slot" >/dev/null 2>&1
    local id; id=$(jq -r --arg n "$name" '.runners[] | select(.name==$n) | .id' <<<"$runners")
    [[ -n "$id" ]] && gh api -X DELETE "repos/$REPO/actions/runners/$id" >/dev/null 2>&1
  done
}

cleanup_offline() { # leftover offline registrations of our runners (container gone) → remove
  local runners="$1" active
  active=$(for s in $(running_slots | sed "s/^$PREFIX//"); do cut -d' ' -f2 "$STATE/$s" 2>/dev/null; done)
  jq -r --arg p "$NAME_PREFIX" '.runners[] | select(.name | startswith($p)) | select(.status=="offline") | "\(.id) \(.name)"' <<<"$runners" |
    while read -r id name; do
      grep -qx "$name" <<<"$active" && continue
      gh api -X DELETE "repos/$REPO/actions/runners/$id" >/dev/null 2>&1 && log "removed leftover registration $name"
    done
}

container system status >/dev/null 2>&1 || container system start --enable-kernel-install >/dev/null 2>&1
log "autoscale: $REPO, up to $MAX × ($CPUS CPU, $MEMORY), polling every ${POLL}s"
tick=0
while true; do
  runners=$(runners_json)
  slots=$(running_slots) || { log "cannot read the container list"; sleep "$POLL"; continue; }
  # A running container whose runner is not busy yet is ready for a queued job — do not start another for it.
  idle=0
  for s in $(sed "s/^$PREFIX//" <<<"$slots"); do
    name=$(cut -d' ' -f2 "$STATE/$s" 2>/dev/null)
    [[ "$(jq -r --arg n "$name" '.runners[] | select(.name==$n) | .busy' <<<"$runners")" == "true" ]] || idle=$((idle + 1))
  done
  queued=$(queued_jobs)
  need=$((queued - idle))
  for slot in $(seq 1 "$MAX"); do
    ((need > 0)) || break
    grep -qx "$PREFIX$slot" <<<"$slots" && continue
    start_slot "$slot" && need=$((need - 1))
  done
  reap_idle "$runners"
  ((tick++ % 30 == 0)) && cleanup_offline "$runners"
  sleep "$POLL"
done
