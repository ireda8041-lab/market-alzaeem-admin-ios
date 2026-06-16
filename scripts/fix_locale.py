"""Add toLocaleString('ar-EG') to pages that are missing it."""
import os, re

base = r'D:\blogs\elzaeem supermarket\market-alzaeem\apps\web\app\(dashboard)\dashboard'

files_to_check = {
    'categories/page.tsx': [
        (r'_count\?\.\w+', True),
    ],
    'branches/page.tsx': [
        (r'_count\?\.\w+', True),
    ],
    'audit-logs/page.tsx': [
        (r'toLocaleString\(\)(?!.*ar-EG)', True),
    ],
    'delivery-zones/page.tsx': [
        (r'\.fee\b', True),
        (r'\.minOrderAmount\b', True),
    ],
    'blog/page.tsx': [
        (r'toLocaleDateString\(\)', True),
        (r'toLocaleDateString\("ar"\)', True),
    ],
    'reviews/page.tsx': [
        (r'toLocaleDateString\(\)', True),
    ],
}

for filepath, patterns in files_to_check.items():
    full = os.path.join(base, filepath)
    if not os.path.exists(full):
        print(f'MISSING: {filepath}')
        continue

    with open(full, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    modified = False
    for i, line in enumerate(lines):
        for pattern, needs_locale in patterns:
            for m in re.finditer(pattern, line):
                end = m.end()
                # Check if already has .toLocaleString
                rest = line[end:]
                if '.toLocaleString("ar-EG")' not in rest:
                    print(f'{filepath}:{i+1}: Found "{m.group()}" - needs fixing')
                    modified = True

    if not modified:
        print(f'{filepath}: OK - no changes needed')
