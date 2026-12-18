"""Fetch the 29 CC0 samples referenced by the score. Run explicitly, never at build time."""
import hashlib
import json
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

SAMPLES = Path(__file__).resolve().parent / "instruments"
URL = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
MAX_BYTES = 10_500_000


def main():
    notes = json.loads((SAMPLES / "notes.json").read_text(encoding="utf-8"))
    digests = json.loads((SAMPLES / "sha256.json").read_text(encoding="utf-8"))
    for key, source in notes.items():
        if not key.isalnum():
            raise ValueError(f"Unexpected sample ID {key!r}")
        target = SAMPLES / (key + ".wav")
        if target.exists():
            data = target.read_bytes()
        else:
            with urlopen(URL + quote(source), timeout=45) as response:
                data = response.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES or hashlib.sha256(data).hexdigest() != digests[key]:
            raise ValueError(f"Sample checksum mismatch for {target.name}")
        if not target.exists():
            target.write_bytes(data)
    print(f"Verified {len(notes)} samples")


if __name__ == "__main__":
    main()
