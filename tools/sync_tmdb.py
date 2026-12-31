"""Refresh poster URLs for movies that have a TMDB id."""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MOVIES_FILE = ROOT / "data" / "movies.json"
# TMDB's documentation uses image.tmdb.org. Some networks reset that hostname;
# images.tmdb.org points at the same TMDB image CDN. Override this default with
# TMDB_IMAGE_BASE if needed.
IMAGE_BASE = os.environ.get(
    "TMDB_IMAGE_BASE", "https://images.tmdb.org/t/p/w780"
).rstrip("/")
PREFERRED_BASIS = 2 / 3


def load_credential(key_file: str | None) -> str:
    if key_file:
        raw = Path(key_file).read_text(encoding="utf-8-sig").strip()
    else:
        raw = (os.environ.get("TMDB_API_KEY") or os.environ.get("TMDB_READ_ACCESS_TOKEN") or "").strip()
    credential = raw.splitlines()[0].strip() if raw else ""
    if not credential:
        raise SystemExit("Set TMDB_API_KEY / TMDB_READ_ACCESS_TOKEN or pass --key-file.")
    return credential


def is_bearer(credential: str) -> bool:
    return credential.startswith("eyJ") and credential.count(".") == 2 and len(credential) > 80


def api_get(path: str, params: dict[str, str], credential: str) -> dict:
    bases = [
        os.environ.get("TMDB_API_BASE", "https://api.tmdb.org/3").rstrip("/"),
        "https://api.themoviedb.org/3",
    ]
    headers = {
        "Accept": "application/json",
        "User-Agent": "Doerrin.github.io-tmdb-sync",
    }
    query = dict(params)
    if is_bearer(credential):
        headers["Authorization"] = f"Bearer {credential}"
    else:
        query["api_key"] = credential

    last_error = "unknown error"
    for base in dict.fromkeys(bases):
        url = f"{base}{path}?{urllib.parse.urlencode(query)}"
        request = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                return json.load(response)
        except urllib.error.HTTPError as exc:
            message = ""
            try:
                message = json.loads(exc.read().decode("utf-8")).get("status_message", "")
            except Exception:
                pass
            last_error = f"HTTP {exc.code}" + (f": {message}" if message else "")
            if exc.code in (401, 403):
                break
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = getattr(exc, "reason", exc)
    raise RuntimeError(f"TMDB API request failed for {path}: {last_error}")


def choose_poster(details: dict, images: dict) -> str:
    primary = details.get("poster_path")
    posters = [poster for poster in images.get("posters", []) if poster.get("file_path")]
    for poster in posters:
        if poster["file_path"] == primary and abs(float(poster.get("aspect_ratio", 0)) - PREFERRED_BASIS) <= 0.02:
            return primary

    candidates = [
        poster for poster in posters
        if abs(float(poster.get("aspect_ratio", 0)) - PREFERRED_BASIS) <= 0.02
    ]
    if not candidates:
        return ""
    candidates.sort(
        key=lambda poster: (
            float(poster.get("vote_average", 0)) * math.log1p(float(poster.get("vote_count", 0))),
            poster.get("vote_count", 0),
        ),
        reverse=True,
    )
    return candidates[0]["file_path"]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--key-file", help="File containing a TMDB v3 API key or v4 read access token")
    parser.add_argument("--apply", action="store_true", help="Write changes to data/movies.json")
    parser.add_argument("--update-tags", action="store_true", help="Also replace tags with TMDB genres")
    args = parser.parse_args()

    credential = load_credential(args.key_file)
    movies = json.loads(MOVIES_FILE.read_text(encoding="utf-8"))
    changes = []

    for movie in movies:
        tmdb_id = movie.get("tmdbId")
        if not isinstance(tmdb_id, int):
            continue
        details = api_get(f"/movie/{tmdb_id}", {"language": "zh-CN"}, credential)
        images = api_get(
            f"/movie/{tmdb_id}/images",
            {"language": "zh-CN", "include_image_language": "zh,en,null"},
            credential,
        )
        poster = choose_poster(details, images)
        if not poster:
            print(f"SKIP {movie['id']} {movie['title']}: no 2:3 poster")
            continue
        cover = f"{IMAGE_BASE}{poster}"
        genres = [genre["name"] for genre in details.get("genres", []) if genre.get("name")]
        changes.append((movie, cover, genres))
        print(f"{movie['id']} {movie['title']}")
        print(f"  TMDB: {details.get('title')} ({details.get('release_date', '')})")
        print(f"  poster: {poster}")
        if genres:
            print(f"  genres: {', '.join(genres)}")

    if not changes:
        print("No movies with tmdbId found.")
        return 0
    if not args.apply:
        print(f"Preview only: {len(changes)} covers would be updated. Re-run with --apply.")
        return 0

    for movie, cover, genres in changes:
        movie["cover"] = cover
        if args.update_tags and genres:
            movie["tags"] = genres
    MOVIES_FILE.write_text(
        json.dumps(movies, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"Updated {len(changes)} movies in {MOVIES_FILE.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except RuntimeError as error:
        print(error, file=sys.stderr)
        sys.exit(1)
