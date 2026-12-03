import json

with open('public/manifest.json', 'r') as f:
    manifest = json.load(f)

manifest['icons'] = [
    {
        "src": "/logo.png",
        "type": "image/png",
        "sizes": "192x192"
    },
    {
        "src": "/logo.png",
        "type": "image/png",
        "sizes": "512x512"
    }
]

with open('public/manifest.json', 'w') as f:
    json.dump(manifest, f, indent=2)

with open('index.html', 'r') as f:
    html = f.read()

if '<link rel="apple-touch-icon"' not in html:
    html = html.replace('<link rel="manifest" href="/manifest.json" />', '<link rel="manifest" href="/manifest.json" />\n    <link rel="icon" type="image/png" href="/logo.png" />\n    <link rel="apple-touch-icon" href="/logo.png" />')
    with open('index.html', 'w') as f:
        f.write(html)
print("Updated icons")
