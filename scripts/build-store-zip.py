"""Build the Chrome Web Store upload from the extension directory."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile


def main():
    root = Path(__file__).resolve().parents[1]
    extension = root / "extension"
    manifest = json.loads((extension / "manifest.json").read_text(encoding="utf-8"))
    dist = root / "dist"
    dist.mkdir(exist_ok=True)
    archive_path = dist / f"NoShorts-extension-v{manifest['version']}-store.zip"

    with TemporaryDirectory(dir=dist) as staging:
        staged_archive = Path(staging) / archive_path.name
        with ZipFile(staged_archive, "w", compression=ZIP_DEFLATED) as archive:
            for source in sorted(extension.rglob("*")):
                relative = source.relative_to(extension)
                if relative.parts[0] == "_metadata":
                    continue
                if source.is_file() and not any(
                    part.startswith(".") or part == "Thumbs.db" for part in relative.parts
                ):
                    archive.write(source, relative.as_posix())
        staged_archive.replace(archive_path)
    print(archive_path.relative_to(root).as_posix())


if __name__ == "__main__":
    main()
