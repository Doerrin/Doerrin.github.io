import json
from collections import Counter
from pathlib import Path

DATA_FILE = Path(__file__).resolve().parents[1] / 'data' / 'games.json'

with DATA_FILE.open('r', encoding='utf-8') as f:
    data = json.load(f)

print(f'总条目数: {len(data)}')

# 统计所有tag
tag_counter = Counter()
multi_tag_items = []
no_tag_items = []

for item in data:
    tags = item.get('tags', [])
    if not tags:
        no_tag_items.append(item['title'])
    elif len(tags) > 1:
        multi_tag_items.append((item['title'], tags))
    for t in tags:
        tag_counter[t] += 1

print(f'\n所有标签出现次数:')
for tag, cnt in tag_counter.most_common():
    print(f'  {tag}: {cnt}')

print(f'\n多标签作品 ({len(multi_tag_items)}):')
for title, tags in multi_tag_items:
    print(f'  {title}: {tags}')

print(f'\n无标签作品 ({len(no_tag_items)}):')
for t in no_tag_items:
    print(f'  {t}')

# 评分范围
scores = [item['score'] for item in data]
print(f'\n评分范围: {min(scores)} ~ {max(scores)}')

# 成就统计
ach_count = sum(1 for item in data if item.get('achievement'))
print(f'全成就: {ach_count}/{len(data)}')

# cover/steamDB统计
has_cover = sum(1 for item in data if item.get('cover'))
has_steam = sum(1 for item in data if item.get('steamDb'))
print(f'有本地封面: {has_cover}/{len(data)}')
print(f'有steamDB: {has_steam}/{len(data)}')
