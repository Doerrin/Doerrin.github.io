"""Validate the JSON content files used by the static site."""

from __future__ import annotations

import json
import struct
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
CATEGORIES = {
    "games": {"achievement": True},
    "movies": {"achievement": False},
    "tv": {"achievement": False},
}


def image_size(path: Path) -> tuple[int, int] | None:
    data = path.read_bytes()
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 24:
        width, height = struct.unpack(">II", data[16:24])
        return width, height
    if data.startswith(b"\xff\xd8"):
        index = 2
        while index < len(data):
            if data[index] != 0xFF:
                index += 1
                continue
            while index < len(data) and data[index] == 0xFF:
                index += 1
            if index >= len(data):
                break
            marker = data[index]
            index += 1
            if marker in (0xC0, 0xC1, 0xC2, 0xC3):
                if index + 5 > len(data):
                    break
                height, width = struct.unpack(">HH", data[index + 3:index + 7])
                return width, height
            if marker in (0xD8, 0xD9):
                continue
            if index + 2 > len(data):
                break
            segment_length = struct.unpack(">H", data[index:index + 2])[0]
            index += segment_length
    return None


def validate_category(slug: str) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    path = DATA_DIR / f"{slug}.json"
    if not path.is_file():
        return [f"{slug}: 找不到 {path.name}"], warnings

    try:
        items = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"{slug}: JSON 解析失败：{exc}"], warnings
    if not isinstance(items, list):
        return [f"{slug}: 顶层必须是数组"], warnings

    expected_keys = {"id", "title", "category", "score", "tags", "review", "cover"}
    if CATEGORIES[slug]["achievement"]:
        expected_keys |= {"achievement", "steamAppId"}
    else:
        expected_keys.add("tmdbId")

    ids: Counter[int] = Counter()
    for index, item in enumerate(items):
        prefix = f"{slug}[{index}]"
        if not isinstance(item, dict):
            errors.append(f"{prefix}: 条目必须是对象")
            continue

        unknown = set(item) - expected_keys
        if unknown:
            errors.append(f"{prefix}: 未定义字段 {sorted(unknown)}")

        item_id = item.get("id")
        if not isinstance(item_id, int) or isinstance(item_id, bool):
            errors.append(f"{prefix}: id 必须是整数")
        else:
            ids[item_id] += 1
            prefix = f"{slug}/{item_id}"

        if item.get("category") != slug:
            errors.append(f"{prefix}: category 应为 {slug!r}")

        title = item.get("title")
        if not isinstance(title, str) or not title.strip():
            errors.append(f"{prefix}: title 必须是非空字符串")

        score = item.get("score")
        if (
            not isinstance(score, (int, float))
            or isinstance(score, bool)
            or not 0 <= score <= 10
        ):
            errors.append(f"{prefix}: score 必须是 0–10 的数字")

        tags = item.get("tags")
        if not isinstance(tags, list) or not all(isinstance(tag, str) and tag.strip() for tag in tags):
            errors.append(f"{prefix}: tags 必须是非空字符串数组")
        elif len(set(tags)) != len(tags):
            warnings.append(f"{prefix}: tags 里有重复项")

        if not isinstance(item.get("review"), str):
            errors.append(f"{prefix}: review 必须是字符串（可为空）")

        cover = item.get("cover")
        if not isinstance(cover, str):
            errors.append(f"{prefix}: cover 必须是字符串")
        elif cover:
            parsed = urlsplit(cover)
            if parsed.scheme:
                if parsed.scheme != "https" or not parsed.netloc:
                    errors.append(
                        f"{prefix}: cover 必须是 HTTPS 远程地址或仓库内相对路径"
                    )
            elif cover.startswith(("/", "\\")):
                errors.append(
                    f"{prefix}: cover 必须是 HTTPS 远程地址或仓库内相对路径"
                )
            else:
                cover_path = ROOT / cover
                if not cover_path.is_file():
                    errors.append(f"{prefix}: 封面文件不存在：{cover}")
                else:
                    size = image_size(cover_path)
                    if size and abs(size[0] / size[1] - 2 / 3) > 0.02:
                        warnings.append(
                            f"{prefix}: 本地封面 {cover} 不是 2:3（{size[0]}×{size[1]}），"
                            "页面会完整显示并留白"
                        )

        tmdb_id = item.get("tmdbId")
        if tmdb_id is not None and (
            not isinstance(tmdb_id, int)
            or isinstance(tmdb_id, bool)
            or tmdb_id <= 0
        ):
            errors.append(f"{prefix}: tmdbId 必须是正整数")

        if slug == "games":
            if not isinstance(item.get("achievement"), bool):
                errors.append(f"{prefix}: achievement 必须是布尔值")
            steam_app_id = item.get("steamAppId")
            if steam_app_id is not None and (
                not isinstance(steam_app_id, int)
                or isinstance(steam_app_id, bool)
                or steam_app_id <= 0
            ):
                errors.append(f"{prefix}: steamAppId 必须是正整数")
            if not steam_app_id and not cover:
                warnings.append(f"{prefix}: 没有可用的封面来源")
        else:
            if "achievement" in item:
                errors.append(f"{prefix}: 只有游戏可以包含 achievement")
            if "steamAppId" in item:
                errors.append(f"{prefix}: 只有游戏可以包含 steamAppId")

    for item_id, count in ids.items():
        if count > 1:
            errors.append(f"{slug}: id {item_id} 出现 {count} 次")

    return errors, warnings


def validate_projects() -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    path = DATA_DIR / "projects.json"
    if not path.is_file():
        return ["projects: 找不到 projects.json"], warnings
    try:
        projects = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"projects: JSON 解析失败：{exc}"], warnings
    if not isinstance(projects, list):
        return ["projects: 顶层必须是数组"], warnings

    expected_keys = {
        "id", "name", "fullName", "description", "url", "homepage",
        "language", "topics", "stars", "forks", "fork", "archived",
        "createdAt", "updatedAt", "pushedAt", "defaultBranch", "license"
    }
    seen: set[int] = set()
    for index, project in enumerate(projects):
        prefix = f"projects[{index}]"
        if not isinstance(project, dict):
            errors.append(f"{prefix}: 条目必须是对象")
            continue
        unknown = set(project) - expected_keys
        if unknown:
            warnings.append(f"{prefix}: 含有未定义字段 {sorted(unknown)}")
        project_id = project.get("id")
        if not isinstance(project_id, int) or isinstance(project_id, bool):
            errors.append(f"{prefix}: id 必须是整数")
        elif project_id in seen:
            errors.append(f"{prefix}: id {project_id} 重复")
        else:
            seen.add(project_id)
            prefix = f"projects/{project_id}"
        if not isinstance(project.get("name"), str) or not project["name"].strip():
            errors.append(f"{prefix}: name 必须是非空字符串")
        url = project.get("url")
        if not isinstance(url, str) or not url.startswith("https://github.com/"):
            errors.append(f"{prefix}: url 必须是 GitHub 仓库地址")
        homepage = project.get("homepage")
        if not isinstance(homepage, str) or (homepage and not homepage.startswith(("http://", "https://"))):
            errors.append(f"{prefix}: homepage 必须是空字符串或 http(s) 地址")
        if not isinstance(project.get("topics"), list) or not all(isinstance(t, str) for t in project["topics"]):
            errors.append(f"{prefix}: topics 必须是字符串数组")
        for field in ("stars", "forks"):
            value = project.get(field)
            if not isinstance(value, int) or isinstance(value, bool) or value < 0:
                errors.append(f"{prefix}: {field} 必须是非负整数")
        for field in ("fork", "archived"):
            if not isinstance(project.get(field), bool):
                errors.append(f"{prefix}: {field} 必须是布尔值")
        for field in ("description", "language", "createdAt", "updatedAt", "pushedAt", "defaultBranch", "license"):
            if not isinstance(project.get(field), str):
                errors.append(f"{prefix}: {field} 必须是字符串")

    return errors, warnings


def validate_activities() -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    path = DATA_DIR / "activities.json"
    if not path.is_file():
        return ["activities: 找不到 activities.json"], warnings
    try:
        activities = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"activities: JSON 解析失败：{exc}"], warnings
    if not isinstance(activities, list):
        return ["activities: 顶层必须是数组"], warnings

    repository_ids: set[int] = set()
    repository_path = DATA_DIR / "projects.json"
    if repository_path.is_file():
        try:
            repositories = json.loads(repository_path.read_text(encoding="utf-8"))
            if isinstance(repositories, list):
                repository_ids = {
                    item["id"]
                    for item in repositories
                    if isinstance(item, dict) and isinstance(item.get("id"), int)
                }
        except json.JSONDecodeError:
            pass

    expected_keys = {
        "id", "kind", "name", "description", "url",
        "eventType", "role", "topics"
    }
    seen: set[int] = set()
    for index, activity in enumerate(activities):
        prefix = f"activities[{index}]"
        if not isinstance(activity, dict):
            errors.append(f"{prefix}: 条目必须是对象")
            continue
        unknown = set(activity) - expected_keys
        if unknown:
            warnings.append(f"{prefix}: 含有未定义字段 {sorted(unknown)}")
        activity_id = activity.get("id")
        if not isinstance(activity_id, int) or isinstance(activity_id, bool) or activity_id <= 0:
            errors.append(f"{prefix}: id 必须是正整数")
        elif activity_id in seen:
            errors.append(f"{prefix}: id {activity_id} 重复")
        elif activity_id in repository_ids:
            errors.append(f"{prefix}: id {activity_id} 与 GitHub 仓库重复")
        else:
            seen.add(activity_id)
            prefix = f"activities/{activity_id}"
        if activity.get("kind") != "event":
            errors.append(f"{prefix}: kind 应为 'event'")
        for field in ("name", "eventType", "role"):
            if not isinstance(activity.get(field), str) or not activity[field].strip():
                errors.append(f"{prefix}: {field} 必须是非空字符串")
        if not isinstance(activity.get("description"), str):
            errors.append(f"{prefix}: description 必须是字符串")
        url = activity.get("url")
        if not isinstance(url, str) or not url.startswith("https://"):
            errors.append(f"{prefix}: url 必须是 https 地址")
        if not isinstance(activity.get("topics"), list) or not all(isinstance(t, str) for t in activity["topics"]):
            errors.append(f"{prefix}: topics 必须是字符串数组")

    return errors, warnings


def main() -> int:
    total_errors = 0
    total_warnings = 0
    for slug in CATEGORIES:
        errors, warnings = validate_category(slug)
        path = DATA_DIR / f"{slug}.json"
        count = 0
        if path.is_file():
            try:
                count = len(json.loads(path.read_text(encoding="utf-8")))
            except (json.JSONDecodeError, TypeError):
                pass
        print(f"{slug}: {count} items, {len(errors)} errors, {len(warnings)} warnings")
        for message in errors:
            print(f"  ERROR   {message}")
        for message in warnings:
            print(f"  WARNING {message}")
        total_errors += len(errors)
        total_warnings += len(warnings)

    errors, warnings = validate_projects()
    count = 0
    project_path = DATA_DIR / "projects.json"
    if project_path.is_file():
        try:
            count = len(json.loads(project_path.read_text(encoding="utf-8")))
        except (json.JSONDecodeError, TypeError):
            pass
    print(f"projects: {count} items, {len(errors)} errors, {len(warnings)} warnings")
    for message in errors:
        print(f"  ERROR   {message}")
    for message in warnings:
        print(f"  WARNING {message}")
    total_errors += len(errors)
    total_warnings += len(warnings)

    errors, warnings = validate_activities()
    count = 0
    activity_path = DATA_DIR / "activities.json"
    if activity_path.is_file():
        try:
            count = len(json.loads(activity_path.read_text(encoding="utf-8")))
        except (json.JSONDecodeError, TypeError):
            pass
    print(f"activities: {count} items, {len(errors)} errors, {len(warnings)} warnings")
    for message in errors:
        print(f"  ERROR   {message}")
    for message in warnings:
        print(f"  WARNING {message}")
    total_errors += len(errors)
    total_warnings += len(warnings)

    print(f"Total: {total_errors} errors, {total_warnings} warnings")
    return 1 if total_errors else 0


if __name__ == "__main__":
    sys.exit(main())
