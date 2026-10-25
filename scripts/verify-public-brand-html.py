"""Audit rendered public content, metadata and discovery; ignore technical bundle identifiers."""
from html.parser import HTMLParser
from pathlib import Path
import json
import os
import re


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.text = []
        self.discovery = []
        self.canonical = []
        self.hreflang = []
        self.robots = []
        self.structured = False
        self.schema = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ('script', 'style'):
            self.skip += 1
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.structured = True
        if tag == 'meta':
            self.discovery.append(attrs.get('content', ''))
            if attrs.get('name') == 'robots':
                self.robots.append(attrs.get('content', ''))
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical.append(attrs.get('href', ''))
        if tag == 'link' and attrs.get('hreflang'):
            self.hreflang.append((attrs['hreflang'], attrs.get('href', '')))
        for key in ('href', 'alt', 'aria-label', 'title'):
            if key in attrs:
                self.discovery.append(attrs[key])

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.skip -= 1
        if tag == 'script':
            self.structured = False

    def handle_data(self, data):
        if not self.skip:
            self.text.append(data)
        if self.structured:
            self.schema.append(data)


root = Path(os.getenv('BRAND_PUBLIC_DIR', '.artifacts/brand-residue/output/public'))
old = Path(os.getenv('BRAND_BASELINE_PUBLIC_DIR', '.artifacts/brand-completion/output/public'))
brand = re.compile(r'nano[\s_-]*banana', re.I)
failures = []
count = 0
rendered_paths = set()
expected_paths = json.loads(Path('src/config/public-prerender-paths.json').read_text(encoding='utf-8'))
expected_files = {('index' if path == '/' else path[1:]) + '.html' for path in expected_paths}
canonical_comparisons = 0
for file in root.rglob('*.html'):
    # Search-engine ownership tokens are not product/content pages.
    if re.fullmatch(r'(?:google|yandex_)[a-f0-9]+\.html', file.name):
        continue
    page = Page()
    page.feed(file.read_text(encoding='utf-8'))
    path = file.relative_to(root).as_posix()
    count += 1
    rendered_paths.add(path)
    if count % 200 == 0:
        print(f'Rendered brand audit: {count} pages', flush=True)
    hits = [value[:240] for value in page.text + page.discovery + page.schema if brand.search(value)]
    if hits:
        failures.append({'page': path, 'legacy_brand': hits})
    previous = old / file.relative_to(root)
    if previous.exists():
        before = Page()
        before.feed(previous.read_text(encoding='utf-8').split('</head>', 1)[0] + '</head>')
        canonical_comparisons += 1
        if page.canonical != before.canonical:
            failures.append({'page': path, 'canonical_changed': page.canonical, 'before': before.canonical})
        if page.hreflang != before.hreflang or page.robots != before.robots:
            failures.append({'page': path, 'locale_or_indexability_changed': True})
    for schema in page.schema:
        try:
            json.loads(schema)
        except ValueError:
            failures.append({'page': path, 'invalid_structured_data': True})
    if not page.canonical or any(not value.startswith('https://seedream55ai.com') for value in page.canonical):
        failures.append({'page': path, 'invalid_canonical': page.canonical})

for name in ('sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', 'index.md', 'product.md', 'pricing.md', 'faq.md', 'evaluation-method.md', 'prompts.md'):
    file = root / name
    if not file.exists() or brand.search(file.read_text(encoding='utf-8')):
        failures.append({'discovery_document': name})

report = {'pages': count, 'stable_canonical_comparisons': canonical_comparisons, 'failures': failures}
Path(os.getenv('BRAND_AUDIT_REPORT', '.artifacts/brand-residue/rendered-brand-audit.json')).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
assert rendered_paths == expected_files, f'Unexpected or missing published pages: {rendered_paths ^ expected_files}'
assert count == len(expected_paths) and count > 0, f'Incomplete public artifact: {count} pages'
assert not failures, json.dumps(failures[:12], ensure_ascii=False)
print(f'{count} rendered pages and 10 discovery documents passed; {canonical_comparisons} canonical, hreflang and indexability comparisons unchanged.')
