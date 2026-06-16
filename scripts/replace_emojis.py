"""Replace emoji icons with SVG icon components in all dashboard files."""
import re, os, glob

# Mapping: Unicode codepoint -> icon component name
EMOJI_MAP = {
    0x26A0: ("AlertTriangleIcon", "alertTriangle"),      # ⚠️
    0x1F4B0: ("DollarIcon", "dollar"),                   # 💰
    0x1F550: ("ClockIcon", "clock"),                      # 🕐
    0x1F69A: ("TruckIcon", "truck"),                     # 🚚
    0x2705: ("CheckCircleIcon", "checkCircle"),           # ✅
    0x1F4C8: ("TrendingUpIcon", "trendingUp"),           # 📈
    0x1F464: ("UserIcon", "user"),                        # 👤
    0x1F6D2: ("ShoppingCartIcon", "shoppingCart"),       # 🛒
    0x1F504: ("RefreshCwIcon", "refreshCw"),             # 🔄
    0x1F4E6: ("PackageIcon", "package"),                  # 📦
    0x1F3AB: ("TagIcon", "tag"),                          # 🎫
    0x1F3E2: ("BuildingIcon", "building"),                # 🏢
    0x1F3C6: ("TrophyIcon", "trophy"),                    # 🏆
    0x1F4CB: ("ClipboardListIcon", "clipboardList"),      # 📋
    0x1F3EA: ("StoreIcon", "store"),                      # 🏪
    0x1F916: ("BotIcon", "bot"),                          # 🤖
    0x1F4B3: ("CreditCardIcon", "creditCard"),            # 💳
    0x1F4E5: ("DownloadIcon", "download"),                # 📥
    0x1F514: ("BellIcon", "bell"),                        # 🔔
    0x1F512: ("LockIcon", "lock"),                        # 🔒
    0x1F513: ("UnlockIcon", "unlock"),                    # 🔓
    0x2B50: ("StarIcon", "star"),                         # ⭐
    0x2605: ("StarIcon", "star"),                         # ★
    0x2606: ("StarIcon", "star"),                         # ☆
    0x1F451: ("CrownIcon", "crown"),                      # 👑
    0x1F5D1: ("Trash2Icon", "trash2"),                   # 🗑️
    0x1F3F7: ("TagIcon", "tag"),                          # 🏷️
    0x1F465: ("UsersIcon", "users"),                      # 👥
    0x1F4DD: ("FileTextIcon", "fileText"),                # 📝
    0x1F4C1: ("FolderIcon", "folder"),                    # 📁
    0x1F6F5: ("MotorcycleIcon", "motorcycle"),            # 🛵
    0x1F4CD: ("MapPinIcon", "mapPin"),                    # 📍
    0x1F4DE: ("PhoneIcon", "phone"),                      # 📞
    0x2709: ("MailIcon", "mail"),                         # ✉️
    0x1F5A8: ("PrinterIcon", "printer"),                  # 🖨️
    0x1F50D: ("SearchIcon", "search"),                    # 🔍
    0x274C: ("XIcon", "x"),                               # ❌
    0x2715: ("XIcon", "x"),                               # ✕
    0x2795: ("PlusIcon", "plus"),                         # ➕
    0x1F4CA: ("ChartBarIcon", "chart"),                   # 📊
    0x1F9FE: ("FileTextIcon", "fileText"),                # 🧾
    0x1F4F7: ("CameraIcon", "camera"),                    # 📷
    0x1F4F1: ("SmartphoneIcon", "smartphone"),            # 📱
    0x1F3E6: ("BuildingIcon", "building"),                # 🏦
    0x2699: ("SettingsIcon", "settings"),                  # ⚙️
    0x1F4E8: ("SendIcon", "send"),                        # 📨
    0x26A1: ("ZapIcon", "zap"),                            # ⚡
}

# Build a regex that matches any of the emoji characters
emoji_chars = ''.join(chr(cp) for cp in EMOJI_MAP)
emoji_re = re.compile(f'[{re.escape(emoji_chars)}]')

base = r'D:\\blogs\\elzaeem supermarket\\market-alzaeem\\apps\\web\\app\\(dashboard)\\dashboard'
files = sorted(glob.glob(os.path.join(base, '**', '*.tsx'), recursive=True))

for f in files:
    with open(f, 'r', encoding='utf-8') as fh:
        content = fh.read()

    # Find all unique emojis in this file
    matches = set(emoji_re.findall(content))
    if not matches:
        continue

    rel = os.path.relpath(f, base)
    print(f'\n{rel}: {len(matches)} unique emojis')

    # Determine which icons we need to import
    icons_needed = set()
    for emoji_char in matches:
        cp = ord(emoji_char)
        if cp in EMOJI_MAP:
            component_name, _ = EMOJI_MAP[cp]
            icons_needed.add(component_name)

    # Check current imports
    import_line_match = re.search(r"^import \{.*?\} from ['\"]@/components/ui/icons['\"]", content, re.MULTILINE)

    # Build the replacement content
    new_content = content

    # Track replacements made
    for emoji_char in sorted(set(emoji_re.findall(content)), key=lambda c: -len(c)):
        cp = ord(emoji_char)
        if cp not in EMOJI_MAP:
            print(f'  WARNING: No mapping for U+{cp:04X}')
            continue
        component_name, icon_key = EMOJI_MAP[cp]
        # Build replacement: use JSX icon component
        replacement = f'<{component_name} size={{24}} className="inline-block align-middle" />'
        new_content = new_content.replace(emoji_char, replacement)
        print(f'  U+{cp:04X} -> {component_name}')

    # Update or add import
    if import_line_match:
        existing = import_line_match.group(0)
        # Parse existing imports
        existing_imports = re.search(r'\{(.*?)\}', existing).group(1)
        existing_set = set(name.strip() for name in existing_imports.split(','))
        all_needed = existing_set | icons_needed
        sorted_imports = sorted(all_needed, key=lambda x: x.lower())
        new_import = f'import {{ {", ".join(sorted_imports)} }} from "@/components/ui/icons"'
        new_content = new_content.replace(existing, new_import)
        print(f'  Updated import: {new_import}')
    else:
        # Add import at the top
        sorted_imports = sorted(icons_needed, key=lambda x: x.lower())
        new_import = f'import {{ {", ".join(sorted_imports)} }} from "@/components/ui/icons"\n'
        new_content = new_import + new_content
        print(f'  Added import: {new_import}')

    with open(f, 'w', encoding='utf-8') as fh:
        fh.write(new_content)

print('\nDone!')
