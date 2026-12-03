"""Convert the catalog covers in a Pages build to smaller WebP files."""

import json
import sys
from pathlib import Path

from PIL import Image, ImageOps


def prepare_covers(build_dir: Path) -> None:
    catalog_path = Path(__file__).resolve().parents[1] / "src/components/SongData.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    cover_dir = (build_dir / "assets/covers").resolve()
    sources = sorted({(build_dir / song["coverPath"]).resolve() for song in catalog})
    targets = [source.with_suffix(".webp") for source in sources]
    if len(set(targets)) != len(sources):
        raise ValueError("Catalog covers would overwrite the same WebP file")

    total_before = 0
    total_after = 0
    for source, target in zip(sources, targets, strict=True):
        if not source.is_relative_to(cover_dir) or not source.is_file():
            raise ValueError(f"Missing or invalid build cover: {source}")
        total_before += source.stat().st_size
        with Image.open(source) as image:
            preview = ImageOps.exif_transpose(image)
        preview.thumbnail((1440, 1440), Image.Resampling.LANCZOS)
        preview.save(target, format="WEBP", quality=86, method=4, icc_profile=preview.info.get("icc_profile"))
        total_after += target.stat().st_size
        if source != target:
            source.unlink()

    print(f"Optimized {len(sources)} covers: {total_before:,} → {total_after:,} bytes")


if __name__ == "__main__":
    prepare_covers(Path(sys.argv[1]))
