# Self-hosted CI runner (Apple container)

CI runs on the dev Mac (Apple silicon) instead of GitHub's `ubuntu-latest`, so it
costs no Actions minutes. The runner image is `linux/arm64` and runs natively.

Runners start **on demand**: `autoscale.sh`, a launchd service, asks GitHub every
15 s whether a job is waiting. If one is, it starts a single-use (JIT) runner
container that takes exactly one job, then exits and removes itself. With no
job, no container runs. At most 2 at once (4 CPU, 8 GB each), so the `web` and
`flutter` jobs of one CI run in parallel.

## Picking the runner

`.github/workflows/ci.yml` reads the repo variable `RUNNER`:

```bash
gh variable set RUNNER -R thichhoc-org/design --body '["self-hosted","linux","ARM64","apple-container"]'
gh variable delete RUNNER -R thichhoc-org/design   # back to ubuntu-latest
```

Flutter has no packaged SDK for Linux arm64, so `.github/actions/setup-flutter`
clones it from git (version tag) on arm64 and uses `subosito/flutter-action`
everywhere else.

## Image

The image `gh-runner:latest` is shared with thichhoc-class, built from
[thichhoc-class `infra/runner/Dockerfile`](https://github.com/thichhoc-org/thichhoc-class/tree/main/infra/runner):
Ubuntu 24.04, the Actions runner, Node on PATH, a `runner` user with sudo.
Rebuild it there:

```bash
cd ~/Projects/thichhoc-class/infra/runner
container build --dns 1.1.1.1 --arch arm64 -t gh-runner:latest -f Dockerfile .
```

## Install the service

```bash
infra/runner/install-autoscale.sh             # launchd service, starts at login
tail -f ~/Library/Logs/gh-runner-autoscale-design.log
```

Needs `gh` logged in with admin access to the repo (it mints JIT configs).
Tune with the env vars `MAX`, `CPUS`, `MEMORY`, `POLL`, `IDLE_LIMIT`.

**Side by side with thichhoc-class.** The class service
(`com.thichhoc.gh-runner-autoscale`) names its containers `gh-runner-N` and its
runners `apple-N-*`. This one uses `design-runner-N` and `apple-design-N-*` and
its own state dir. Keep the prefixes disjoint: each service counts every
running container whose name starts with its prefix as its own runner.

Tool caches (Node, pnpm store, Flutter from git, pub) live on the volumes
`design-runner-work-1..2`, so later runs do not download again.

**Uninstall:** `infra/runner/install-autoscale.sh --uninstall`, then
`container stop design-runner-1 design-runner-2` and delete the
`design-runner-work-*` volumes.

## Notes

- Mac asleep or off → jobs wait in the queue.
- Flutter goldens exist per platform (font rasterising differs): `goldens/`
  from macOS, `goldens/linux/` from this runner image, both compared
  near-exactly. After a visual change, regenerate both — on the Mac with
  `flutter test --update-goldens`, and the Linux set inside the image, reusing
  the Flutter the runner cached on its volume:

  ```bash
  cd ~/Projects/thichhoc-design
  container run --rm --cpus 4 --memory 8G --dns 1.1.1.1 \
    -v design-runner-work-1:/w -v "$PWD":/repo --entrypoint bash gh-runner:latest -c '
      export PATH=/w/_tool/flutter-git/3.50.1/bin:$PATH PUB_CACHE=/w/_tool/pub-cache
      git config --global --add safe.directory "*"
      cd /repo/flutter/thichhoc_ui && flutter pub get && flutter test --update-goldens --tags golden
      cd example && flutter pub get && flutter test --update-goldens'
  (cd flutter/thichhoc_ui && flutter pub get && cd example && flutter pub get)  # restore the Mac's package config
  ```
- The runner executes code from every branch with sudo inside the container.
  Use it only while the repo is private and every contributor is trusted.
