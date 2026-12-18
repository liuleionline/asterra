"""Download upstream inputs for the optional texture and gazetteer tools."""
from pathlib import Path
import json
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
MAX_BYTES = 115_000_000


def main():
    sources = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
    for name, url in sources.items():
        if Path(name).name != name or not url.startswith("https://"):
            raise ValueError(f"Invalid source {name!r}")
        target = ROOT / name
        if target.exists():
            continue
        with urlopen(url, timeout=55) as response:
            data = response.read(MAX_BYTES + 1)
        signature = {".tif": (b"II*\0", b"MM\0*"), ".jpg": (b"\xff\xd8",), ".zip": (b"PK",)}
        if not data.startswith(signature[target.suffix]) or len(data) > MAX_BYTES:
            raise ValueError(f"Unexpected response for {name}")
        target.write_bytes(data)
        print(name, len(data))


if __name__ == "__main__":
    main()
