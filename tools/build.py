"""Build ASTERRA's self-contained index.html using only Python's standard library."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import struct

from identity import glyph, letter_json, lockup

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
ASSETS = ROOT / "assets"
DATA = ROOT / "data"
OUTPUT = ROOT / "index.html"
TOKEN = re.compile(r"@@(?P<kind>[a-z]+)(?:/(?P<name>[\w./-]+))?@@")


def read(path):
    return path.read_text(encoding="utf-8")


def encode(data):
    return base64.b64encode(data).decode("ascii")


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def asset(path):
    prefix = {".webp": "data:image/webp;base64,", ".png": "data:image/png;base64,"}
    return prefix.get(path.suffix, "") + encode(path.read_bytes())


def favicon():
    svg = glyph().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    svg = svg.replace("currentColor", "#ffda96").replace(
        "<g stroke-width",
        '<circle cx="56" cy="56" r="56" fill="#081125" stroke="none"/><g stroke-width',
    )
    return "data:image/svg+xml;base64," + encode(svg.encode("utf-8"))


def catalogue():
    # Records are in HR order. Keep the same order in the packed buffer.
    stars = {}
    for line in read(DATA / "stars.data").splitlines():
        hr, ra, dec, mag, temperature, group, bayer = line.split("|")
        require(int(hr) not in stars, "Duplicate HR " + hr)
        stars[int(hr)] = (float(ra), float(dec), float(mag), float(temperature), group, bayer)
    require(len(stars) == 9096, "Expected 9,096 bright star records")
    segments = json.loads(read(DATA / "segments.json"))
    names = json.loads(read(DATA / "names.json"))
    stories = {line[:3]: line[4:] for line in read(DATA / "stories.txt").splitlines() if line.strip()}
    require(len(names) == 88 and names.keys() == segments.keys() == stories.keys(),
            "Names, stories and lines must cover the same 88 constellations")

    groups = []
    endpoints = set()
    for code, paths in segments.items():
        edges = []
        seen = set()
        for chain in paths:
            # Use the brighter component of the Gamma Velorum system.
            chain = [3207 if code == "Vel" and h == 3206 else h for h in chain]
            endpoints.update(chain)
            for a, b in zip(chain, chain[1:]):
                key = (min(a, b), max(a, b))
                if key not in seen:
                    edges.append([a, b])
                    seen.add(key)
        groups.append([code, *names[code], edges, stories[code]])
    require(endpoints.issubset(stars), "Constellation line references an unknown HR number")

    buffer = bytearray()
    labels = {}
    for hr, (ra, dec, mag, temperature, group, bayer) in stars.items():
        require(0 <= ra <= 24 and -90 <= dec <= 90, f"Invalid coordinates for HR {hr}")
        if hr == 5958:  # T Coronae Borealis at quiescence
            mag = 10.0
        # JS DataView in src/data.js reads these 14-byte, little-endian records.
        buffer.extend(struct.pack("<HIIhH", hr, round(ra * 1e8), round((dec + 90) * 1e7),
                                  round(mag * 100), min(65000, round(temperature or 6920))))
        if hr in endpoints:
            labels[hr] = f"{bayer} {group}" if bayer else f"HR {hr}"
    return {"catalog": encode(buffer), "groups": compact(groups), "names": compact(dict(sorted(labels.items())))}


def inside(folder, name):
    path = (folder / name).resolve()
    require(path.is_relative_to(folder), f"Invalid path in template: {name}")
    return path


def build():
    tokens = catalogue()
    tokens.update(favicon=favicon(), letters=letter_json(), lockup=lockup(),
                  places=read(DATA / "places.json").replace("</", "<\\/"))

    def expand(path, parents=()):
        require(path not in parents, f"Circular include at {path.name}")

        def include(match):
            kind, name = match.group("kind", "name")
            if kind == "file":
                return expand(inside(SOURCE, name), (*parents, path))
            if kind == "asset":
                return asset(inside(ASSETS, name))
            if kind == "icon":
                return read(inside(ASSETS / "icons", name + ".svg"))
            require(name is None and kind in tokens, f"Unknown token {match[0]}")
            return tokens[kind]

        return TOKEN.sub(include, read(path))

    page = expand(SOURCE / "index.tpl")
    require("@@" not in page, "Unexpanded template token")
    require(page.count("<script>") == page.count("</script>") == 1, "Expected one inline script")
    require(not re.search(r'(?:src|poster)\s*=\s*["\'](?:https?:)?//', page, re.I), "External dependency")
    return page.encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify that the committed index.html is up to date")
    args = parser.parse_args()
    payload = build()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_bytes() != payload:
            raise SystemExit("index.html is out of date. Run python tools/build.py")
    else:
        OUTPUT.write_bytes(payload)
    print(f"index.html  {len(payload):,} bytes  sha256={hashlib.sha256(payload).hexdigest()}")


if __name__ == "__main__":
    main()
