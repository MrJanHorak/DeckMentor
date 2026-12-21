# Preparing a DeckMentor release

Build the Windows and Apple silicon packages from the same reviewed source commit. Use the successful GitHub Actions artifacts for that commit and retain the corresponding source archive. Development artifacts expire, so save the intended files before staging. Keep the original Mixxx and DeckMentor license notices with the distributions.

Choose a version and replace the example paths and commit below with the actual files and full source commit used for the builds.

```sh
python tools/pack.py
python tests/package.py
python tests/release.py
python tools/release_stage.py --version 0.1.0-rc.1 --revision FULL_40_CHARACTER_COMMIT --out release/0.1.0-rc.1 dist/DeckMentor-source.zip dist/DeckMentor-Windows-x64-Setup.exe dist/DeckMentor-macOS-arm64.dmg
```

The command copies the files to a new directory and writes `SHA256SUMS` and `manifest.json`. It refuses an existing destination, missing inputs and ambiguous filenames. Check the manifest against the Actions runs before publishing. The supplied commit is recorded as given, so it must be the commit that actually produced the binaries.

Write release notes describing changes, supported platforms, known limitations and installation steps. Check the source archive contains the corresponding sources and license notices. The current installers are development builds. Windows signing, Apple Developer ID signing and notarization need their respective credentials and remain separate from staging. The staging tool does not publish or sign a release.
