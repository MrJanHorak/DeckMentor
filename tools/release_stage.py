"""Stage versioned release files with a checksum list and a provenance manifest."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile


def stage(version, revision, files, destination):
    if not re.fullmatch(r"v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?", version):
        raise ValueError("Use a version such as 0.1.0 or v0.1.0-beta.1")
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("Use the full 40-character source commit")
    inputs = [Path(path) for path in files]
    names = [path.name for path in inputs]
    if not inputs or any(not path.is_file() for path in inputs):
        raise ValueError("Every release input must be an existing file")
    if (len({name.casefold() for name in names}) != len(names)
            or {name.casefold() for name in names} & {"sha256sums", "manifest.json"}
            or any(any(char in name for char in (chr(92), chr(13), chr(10))) for name in names)):
        raise ValueError("Release inputs must have unique names")
    destination = Path(destination)
    if destination.exists():
        raise ValueError("The destination already exists")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".deckmentor-stage-", dir=destination.parent) as tmp:
        staged = Path(tmp) / "release"
        staged.mkdir()
        entries = []
        for source in inputs:
            target = staged / source.name
            digest = hashlib.sha256()
            with source.open("rb") as reader, target.open("xb") as writer:
                while block := reader.read(1024 * 1024):
                    writer.write(block)
                    digest.update(block)
            entries.append({"name": source.name, "bytes": target.stat().st_size,
                            "sha256": digest.hexdigest()})
        entries.sort(key=lambda entry: entry["name"])
        (staged / "SHA256SUMS").write_text(
            "".join(entry["sha256"] + "  " + entry["name"] + "\n" for entry in entries),
            encoding="utf-8")
        (staged / "manifest.json").write_text(
            json.dumps({"version": version, "source_commit": revision, "files": entries},
                       indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        staged.rename(destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True)
    parser.add_argument("--revision", required=True, help="Full commit used to build the files")
    parser.add_argument("--out", required=True, help="New output directory")
    parser.add_argument("files", nargs="+")
    args = parser.parse_args()
    try:
        stage(args.version, args.revision, args.files, args.out)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print("Staged release in", args.out)


if __name__ == "__main__":
    main()
