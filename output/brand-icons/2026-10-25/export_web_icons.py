"""Deterministic website-icon exports from the owner's approved PNG.

Run: python output/brand-icons/2026-10-25/export_web_icons.py
Requires Pillow. Does not edit the application's existing public directory.
"""

from pathlib import Path
import hashlib
import io
import json
import math
import struct
import zipfile

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'seedream-icon-master.png'
PACKAGE = ROOT / 'seedream-web-icons'
PUBLIC = PACKAGE / 'public'
PUBLIC.mkdir(parents=True, exist_ok=True)
NAVY = '#03091e'
master = Image.open(SOURCE).convert('RGBA')


def resized(size):
    # Premultiplied alpha prevents a dark fringe on transparent corners.
    return master.convert('RGBa').resize((size, size), Image.Resampling.LANCZOS).convert('RGBA')


def export(name, size, opaque=False, maskable=False):
    if maskable:
        image = Image.new('RGBA', (size, size), NAVY)
        # The entire source square fits in the central 80%-diameter safe circle.
        art_size = math.floor(size * 0.8 / math.sqrt(2))
        art = resized(art_size)
        offset = (size - art_size) // 2
        image.alpha_composite(art, (offset, offset))
    else:
        image = resized(size)
        if opaque:
            background = Image.new('RGBA', image.size, NAVY)
            background.alpha_composite(image)
            image = background
    if opaque or maskable:
        image = image.convert('RGB')
    image.save(PUBLIC / name, optimize=True)


for size in [16, 24, 32, 48, 64, 96, 128, 256]:
    export(f'favicon-{size}x{size}.png', size)
for size in [144, 192, 384, 512, 1024]:
    export(f'icon-{size}.png', size)
export('logo.png', 512)
for size in [120, 152, 167, 180]:
    name = 'apple-touch-icon.png' if size == 180 else f'apple-touch-icon-{size}x{size}.png'
    export(name, size, opaque=True)
for size in [192, 512]:
    export(f'icon-maskable-{size}.png', size, maskable=True)
export('mstile-150x150.png', 150, opaque=True)

# One real ICO container with independently rendered PNG entries.
ico_sizes = [16, 24, 32, 48, 64, 128, 256]
payloads = []
for size in ico_sizes:
    data = io.BytesIO()
    resized(size).save(data, format='PNG', optimize=True)
    payloads.append(data.getvalue())
header = struct.pack('<HHH', 0, 1, len(ico_sizes))
offset = 6 + 16 * len(ico_sizes)
entries = []
for size, data in zip(ico_sizes, payloads):
    entries.append(struct.pack('<BBBBHHII', size % 256, size % 256, 0, 0, 1, 32, len(data), offset))
    offset += len(data)
(PUBLIC / 'favicon.ico').write_bytes(header + b''.join(entries) + b''.join(payloads))

manifest = {
    'id': '/',
    'name': 'Seedream 5.5 AI',
    'short_name': 'Seedream',
    'description': 'AI image creation and editing',
    'start_url': '/',
    'scope': '/',
    'display': 'standalone',
    'theme_color': NAVY,
    'background_color': NAVY,
    'icons': [
        {'src': f'/icon-{size}.png', 'sizes': f'{size}x{size}', 'type': 'image/png', 'purpose': 'any'}
        for size in [192, 512]
    ] + [
        {'src': f'/icon-maskable-{size}.png', 'sizes': f'{size}x{size}', 'type': 'image/png', 'purpose': 'maskable'}
        for size in [192, 512]
    ],
}
(PUBLIC / 'site.webmanifest').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
(PUBLIC / 'browserconfig.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<browserconfig><msapplication><tile>'
    '<square150x150logo src="/mstile-150x150.png"/>'
    f'<TileColor>{NAVY}</TileColor>'
    '</tile></msapplication></browserconfig>\n', encoding='utf-8')

snippet = '''<!-- Copy the package's public/ files into your site's public directory. -->
<link rel="icon" href="/favicon.ico" sizes="16x16 24x24 32x32 48x48 64x64 128x128 256x256" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#03091e" />
<meta name="msapplication-config" content="/browserconfig.xml" />
'''
(PACKAGE / 'head-snippet.html').write_text(snippet, encoding='utf-8')

# Actual-size contact sheet. Small icons are not enlarged to hide their detail.
sheet = Image.new('RGB', (1280, 850), '#eef1f8')
draw = ImageDraw.Draw(sheet)
font_path = 'C:/Windows/Fonts/segoeui.ttf'
title_font = ImageFont.truetype(font_path, 32)
label_font = ImageFont.truetype(font_path, 17)
small_font = ImageFont.truetype(font_path, 15)
draw.text((48, 30), 'Seedream 5.5 / Web icon exports', fill='#182039', font=title_font)
draw.text((48, 80), 'Approved double-leaf artwork / exact-size previews / PNG + ICO', fill='#4e5872', font=label_font)
for row, (bg, ink, label) in enumerate([('#ffffff', '#26304b', 'Light surface'), ('#080d20', '#d4def4', 'Dark surface')]):
    top = 132 + row * 260
    draw.rounded_rectangle((32, top, 1248, top + 244), radius=18, fill=bg)
    draw.text((54, top + 18), label, fill=ink, font=label_font)
    positions = [(16, 94), (32, 224), (48, 360), (64, 504), (96, 664), (128, 866), (180, 1112)]
    for size, x in positions:
        icon = resized(size)
        sheet.paste(icon, (x - size // 2, top + 120 - size // 2), icon)
        draw.text((x, top + 220), f'{size} px', fill=ink, font=small_font, anchor='mt')
draw.text((48, 688), 'Apple Touch: opaque navy background. PWA: standard + safe-area maskable variants.', fill='#4e5872', font=label_font)
draw.text((48, 727), 'Source artwork preserved. No AI regeneration or redrawing during export.', fill='#4e5872', font=label_font)
draw.text((48, 766), 'favicon.ico contains 16, 24, 32, 48, 64, 128 and 256 px images.', fill='#4e5872', font=label_font)
sheet.save(PACKAGE / 'icon-size-preview.png', optimize=True)

readme = '''# Seedream 网站图标包

采用站长于 2026-10-25 确认的双叶与四角星图标，全部尺寸从同一 PNG 母版等比导出，未重新绘制。

## 文件用途

| 文件 | 尺寸 / 用途 |
| --- | --- |
| public/favicon.ico | 内含 16、24、32、48、64、128、256 像素的多尺寸 ICO |
| public/favicon-*x*.png | 16、24、32、48、64、96、128、256 像素浏览器图标 |
| public/icon-*.png（非 maskable） | 144、192、384、512、1024 像素通用图标 |
| public/logo.png | 512 像素网站 Logo |
| public/apple-touch-icon*.png | 120、152、167、180 像素，已铺不透明深蓝底，供系统裁切圆角 |
| public/icon-maskable-*.png | 192、512 像素不透明自适应图标，完整母版位于中央安全圆内 |
| public/mstile-150x150.png | 150 像素旧版 Windows 磁贴 |
| public/site.webmanifest | 应用名称、颜色、普通图标与自适应图标配置 |
| public/browserconfig.xml | Windows 磁贴配置 |
| head-snippet.html | HTML head 接入示例 |
| icon-size-preview.png | 浅色与深色底上的实际尺寸预览 |
| validation.json | 文件尺寸、ICO 目录、透明度、manifest 引用校验 |

## 接入

将本包 public/ 内的文件复制到站点 public/ 目录，按 head-snippet.html 配置页面 head。TanStack Start 应通过路由 head 的 links 和 meta 接入。

本次仅生成文件包，没有覆盖仓库现有的 Nano Banana 图标、修改首页或部署。manifest 可描述安装外观，但单独提供这些图标文件不代表网站已具备完整 PWA 功能。

保留深海军蓝圆角底与原图的光效。普通 PNG 保留透明圆角；Apple 与 maskable 变体为不透明底。原稿为栅格图，本包不伪装输出可编辑矢量 SVG。

重新导出：在项目根目录运行 `python output/brand-icons/2026-10-25/export_web_icons.py`，需要 Pillow。
'''
(PACKAGE / 'README.md').write_text(readme, encoding='utf-8')

# Validate actual encoded dimensions, all ICO frames and referenced resources.
png_files = sorted(PUBLIC.glob('*.png'))
png_report = []
for path in png_files:
    with Image.open(path) as image:
        image.load()
        assert image.width == image.height, path.name
        png_report.append({'file': path.name, 'size': list(image.size), 'mode': image.mode})
with Image.open(PUBLIC / 'favicon.ico') as image:
    frames = image.ico.sizes()
    assert frames == {(s, s) for s in ico_sizes}, frames
    for size in ico_sizes:
        assert image.ico.getimage((size, size)).size == (size, size)
for item in manifest['icons']:
    path = PUBLIC / item['src'].lstrip('/')
    with Image.open(path) as image:
        assert f'{image.width}x{image.height}' == item['sizes']
        if item['purpose'] == 'maskable':
            assert image.mode == 'RGB'
with Image.open(PUBLIC / 'apple-touch-icon.png') as image:
    assert image.mode == 'RGB' and image.size == (180, 180)
with Image.open(PUBLIC / 'favicon-32x32.png') as image:
    assert image.mode == 'RGBA' and image.getpixel((0, 0))[3] < 10
report = {
    'source': SOURCE.name,
    'source_sha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
    'source_dimensions': list(master.size),
    'png_count': len(png_report),
    'pngs': png_report,
    'ico_sizes': sorted([list(s) for s in frames]),
    'manifest_references_valid': True,
    'apple_icon_opaque': True,
    'maskable_icon_opaque': True,
    'maskable_full_tile_safe_circle': True,
    'transparent_corners_preserved': True,
    'status': 'passed',
}
(PACKAGE / 'validation.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
archive = ROOT / 'seedream-web-icons.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as bundle:
    for path in sorted(PACKAGE.rglob('*')):
        if path.is_file():
            bundle.write(path, Path('seedream-web-icons') / path.relative_to(PACKAGE))
    bundle.write(SOURCE, 'seedream-web-icons/seedream-icon-master.png')
print(json.dumps({'status': 'passed', 'png_count': len(png_report), 'ico_sizes': ico_sizes, 'archive': str(archive), 'archive_bytes': archive.stat().st_size}, indent=2))
