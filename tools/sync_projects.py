"""Snapshot the owner's public GitHub repositories into data/projects.json.

Non-GitHub participation records live in data/activities.json and are not
modified by this script.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

OWNER = "Doerrin"
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "projects.json"
API_URL = (
    f"https://api.github.com/users/{OWNER}/repos"
    "?per_page=100&type=owner&sort=updated"
)


def fetch_repositories() -> list[dict]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Doerrin.github.io-project-sync",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    repositories: list[dict] = []
    page = 1
    while True:
        request = urllib.request.Request(f"{API_URL}&page={page}", headers=headers)
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.load(response)
        if not isinstance(data, list):
            raise ValueError("GitHub API did not return a repository list")
        repositories.extend(data)
        if len(data) < 100:
            return repositories
        page += 1


def normalize(repo: dict) -> dict | None:
    if repo.get("private") or repo.get("visibility", "public") != "public":
        return None

    name = str(repo.get("name", ""))
    homepage = str(repo.get("homepage") or "").strip()
    if not homepage and name.lower() == f"{OWNER}.github.io".lower():
        homepage = f"https://{OWNER.lower()}.github.io/"

    return {
        "id": int(repo["id"]),
        "name": name,
        "fullName": str(repo.get("full_name", "")),
        "description": str(repo.get("description") or "").strip(),
        "url": str(repo.get("html_url", "")),
        "homepage": homepage,
        "language": str(repo.get("language") or ""),
        "topics": list(repo.get("topics") or []),
        "stars": int(repo.get("stargazers_count") or 0),
        "forks": int(repo.get("forks_count") or 0),
        "fork": bool(repo.get("fork")),
        "archived": bool(repo.get("archived")),
        "createdAt": str(repo.get("created_at") or ""),
        "updatedAt": str(repo.get("updated_at") or ""),
        "pushedAt": str(repo.get("pushed_at") or ""),
        "defaultBranch": str(repo.get("default_branch") or ""),
        "license": str((repo.get("license") or {}).get("spdx_id") or ""),
    }


def main() -> int:
    try:
        repositories = fetch_repositories()
    except (urllib.error.URLError, urllib.error.HTTPError, ValueError) as exc:
        print(f"GitHub API request failed: {exc}", file=sys.stderr)
        return 1

    projects = [
        project
        for repo in repositories
        if (project := normalize(repo)) is not None
    ]
    projects.sort(key=lambda project: project["pushedAt"], reverse=True)
    OUTPUT.write_text(
        json.dumps(projects, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )

    print(f"Synced {len(projects)} public repositories to {OUTPUT.relative_to(ROOT)}")
    for project in projects:
        print(f"  {project['name']}  ({project['language'] or 'unknown'})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
