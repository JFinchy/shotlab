# Contributing to ShotLab

Golfers, sim builders and developers are all welcome. You don't need to write code to help: telling us which launch
monitor and connector you use, and what did or didn't work, is just as useful.

## Where to talk

- **[Discussions](https://github.com/JFinchy/shotlab/discussions):** questions, ideas, show your sim setup, connector help.
- **[Issues](https://github.com/JFinchy/shotlab/issues):** bugs and concrete feature requests.

For a bug, include your operating system, how you installed ShotLab (release or from source), your launch monitor and
connector, and the steps that show it.

## Run it from source

You need Node.js 22.

```bash
git clone https://github.com/JFinchy/shotlab.git
cd shotlab
npm install
npm start      # or: npm run dev
npm test
```

No launch monitor needed: pick a shot archetype in the top bar and click **Test Shot**. To exercise the path a real
connector uses, post a shot as described in [docs/SHOT_INGEST.md](docs/SHOT_INGEST.md).

## Pull requests

- Open one branch per change, and add a test in `tests/` when behavior changes.
- `npm test` must pass. Each pull request also builds and launches the app on Windows, macOS and Linux.
- ShotLab works offline and its local server listens on `127.0.0.1` only. Please keep both true.
- Demo and test shots stay out of a player's stats.
- Don't commit anything from `data/`, or personal shot history, video or file paths.

## Adding a launch monitor

You usually don't need to change ShotLab: have your connector POST shots to the ingest endpoint
([docs/SHOT_INGEST.md](docs/SHOT_INGEST.md)). If you've made one work, share how in Discussions.

## Build installers locally

```bash
npm run dist   # builds for the operating system you are on, into dist/
```

A maintainer publishes a release by updating `version` in `package.json` and `docs/RELEASE_NOTES.md`, then pushing a
matching `v*` tag.

## License

Contributions are under the [MIT License](LICENSE).
