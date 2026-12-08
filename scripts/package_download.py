"""Package the current production game with its corresponding editable source."""

from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parent.parent
source_files = [
    "DATA_WARNING.txt", "LICENSE", "index.html", "package.json", "package-lock.json",
    "tsconfig.json", "vite.config.ts", "tailwind.config.cjs", "postcss.config.cjs",
]
for directory in ("src", "public", "scripts", "tests"):
    source_files.extend(
        path.relative_to(root).as_posix()
        for path in sorted((root / directory).rglob("*"))
        if path.is_file() and "__pycache__" not in path.parts
    )

entries = {name: (root / name).read_bytes() for name in source_files}
entries["play.html"] = (root / "dist" / "hexagram.html").read_bytes()
destination = root / "iching-app-full-final.zip"
with NamedTemporaryFile(dir=root, suffix=".zip", delete=False) as temporary:
    archive = Path(temporary.name)
try:
    with ZipFile(archive, "w") as output:
        for name, data in entries.items():
            entry = ZipInfo(name)  # Fixed ZIP epoch for reproducible downloads.
            entry.external_attr = 0o100644 << 16
            output.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as check:
        if any(check.read(name) != data for name, data in entries.items()):
            raise ValueError("A release file differs from the current build.")
    archive.chmod(0o644)
    archive.replace(destination)
finally:
    archive.unlink(missing_ok=True)
