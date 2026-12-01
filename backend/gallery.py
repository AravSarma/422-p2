"""
File: backend/gallery.py
Project: Emerald City Chess Hub (EC-ChessHub) — CS 422 Project 2
Created: 2026-12-01

Purpose:
    File storage for the homepage photo carousel. Image files are saved in a
    gallery directory on disk (data/gallery/ by default, which docker-compose
    bind-mounts so photos survive rebuilds); their captions and filenames are
    stored through `DatabaseManager` in the `gallery_photos` table.

    On first start, photos in the bundled `chessclub_gallery/` folder are
    imported once. After that, officers fully control the gallery from the
    dashboard, so deleted photos never come back.

Strict Boundary (NFR-03):
    Does not import `sqlite3`; all metadata goes through `DatabaseManager`.

Dependencies:
    - Python 3.11+ Standard Library only (`base64`, `binascii`, `pathlib`,
      `re`, `uuid`, `typing`).
"""

import base64
import binascii
from pathlib import Path
import re
from typing import Any, Dict, List, Optional
import uuid

from backend.validator import ValidationError
from database import DatabaseError, DatabaseManager


# Largest accepted decoded image (8 MB). The dashboard downsizes photos before
# upload, so real uploads are usually well under 1 MB.
# Scope: module-level constant; Lifetime: duration of the Python process.
MAX_IMAGE_BYTES: int = 8 * 1024 * 1024

# URL prefix the server serves gallery files from (e.g. /gallery/ab12.jpg).
GALLERY_URL_PREFIX: str = "/gallery/"

# Marker written after the one-time import of the bundled photos.
IMPORT_MARKER: str = ".imported"

# Only server-generated names are ever served (blocks path traversal).
_SAFE_NAME = re.compile(r"^[A-Za-z0-9_-]+\.(jpg|png|gif|webp)$")

_SEED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}


def _detect_extension(data: bytes) -> Optional[str]:
    """Identifies the image type from its leading bytes (never trusts the client)."""
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def _natural_key(path: Path) -> tuple:
    """Sorts gallery_1, gallery_2, gallery3 ... by their number, not alphabetically."""
    match = re.search(r"\d+", path.stem)
    return (int(match.group()) if match else float("inf"), path.name.lower())


class GalleryStore:
    """
    Saves, lists, re-captions, and deletes carousel photos.

    Instance Attributes:
        db (DatabaseManager): Persistence for photo metadata.
        gallery_dir (Path): Directory holding the image files.
    """

    def __init__(self, db: DatabaseManager, gallery_dir: str) -> None:
        self.db = db
        self.gallery_dir = Path(gallery_dir)
        self.gallery_dir.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def _to_public(row: Dict[str, Any]) -> Dict[str, Any]:
        """Converts a database row into the JSON shape returned by the API."""
        return {
            "id": row["id"],
            "caption": row["caption"],
            "url": f"{GALLERY_URL_PREFIX}{row['filename']}",
            "created_at": row["created_at"],
        }

    def _save_bytes(self, data: bytes, caption: str) -> Dict[str, Any]:
        """Writes image bytes under a fresh random name and records them in the database."""
        ext = _detect_extension(data)
        if ext is None:
            raise ValidationError("Unsupported image type. Upload a JPEG, PNG, GIF, or WebP photo.")

        filename = f"{uuid.uuid4().hex}{ext}"
        target = self.gallery_dir / filename
        try:
            target.write_bytes(data)
        except OSError as exc:
            raise DatabaseError(f"Failed to save photo: {exc}") from exc

        try:
            row = self.db.create_gallery_photo(filename, caption)
        except DatabaseError:
            # Don't leave an orphaned file behind if the database insert failed.
            target.unlink(missing_ok=True)
            raise
        return self._to_public(row)

    def list_photos(self) -> List[Dict[str, Any]]:
        """Returns all photos in display order."""
        return [self._to_public(row) for row in self.db.get_all_gallery_photos()]

    def add_photo(self, image: str, caption: str = "") -> Dict[str, Any]:
        """
        Decodes a base64 image (optionally a `data:` URL) and stores it.

        Raises:
            ValidationError: If the data is not valid base64, too large, or not an image.
        """
        if image.startswith("data:"):
            _, _, image = image.partition(",")
        try:
            data: bytes = base64.b64decode(image, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValidationError("Field 'image' must be valid base64 image data.") from exc

        if not data:
            raise ValidationError("The uploaded image is empty.")
        if len(data) > MAX_IMAGE_BYTES:
            raise ValidationError("Photo is too large (max 8 MB).")
        return self._save_bytes(data, caption)

    def update_caption(self, photo_id: int, caption: str) -> Dict[str, Any]:
        """Changes a photo's caption. Raises RecordNotFoundError if missing."""
        return self._to_public(self.db.update_gallery_caption(photo_id, caption))

    def delete_photo(self, photo_id: int) -> None:
        """Deletes a photo's record and its file. Raises RecordNotFoundError if missing."""
        row = self.db.delete_gallery_photo(photo_id)
        try:
            (self.gallery_dir / row["filename"]).unlink(missing_ok=True)
        except OSError:
            # The record is already gone; a leftover file is harmless.
            pass

    def resolve_file(self, name: str) -> Optional[Path]:
        """Returns the path of a stored photo, or None if the name is unsafe or missing."""
        if not _SAFE_NAME.match(name):
            return None
        path = self.gallery_dir / name
        return path if path.is_file() else None

    def import_initial_photos(self, source_dir: Optional[str]) -> int:
        """
        Imports the bundled club photos the first time the gallery is set up.

        Runs only once per gallery directory (tracked by a marker file), so
        photos officers delete later are not re-imported on restart.

        Returns:
            Number of photos imported.
        """
        marker = self.gallery_dir / IMPORT_MARKER
        if marker.exists() or not source_dir:
            return 0
        source = Path(source_dir)
        if not source.is_dir():
            return 0

        imported = 0
        files = sorted(
            (p for p in source.iterdir() if p.is_file() and p.suffix.lower() in _SEED_EXTENSIONS),
            key=_natural_key,
        )
        for path in files:
            try:
                self._save_bytes(path.read_bytes(), caption="")
                imported += 1
            except (OSError, ValidationError, DatabaseError) as exc:
                print(f"Gallery: skipped {path.name} ({exc})")

        marker.write_text("Bundled photos imported. Delete this file to import them again.\n", encoding="utf-8")
        return imported
