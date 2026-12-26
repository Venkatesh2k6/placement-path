"""Reduce the AISHE-derived CSV to the fields used by the profile picker."""
import argparse
import csv
from pathlib import Path

FIELDS = ["code", "name", "state", "district", "category"]
SOURCE = "https://raw.githubusercontent.com/arpitagarwala/indian-institutions-data/main/data/csv/all_institutions.csv"
OUTPUT = Path(__file__).parent / "data" / "institutions.csv"


def convert(source, destination=OUTPUT):
    seen = set()
    with open(source, encoding="utf-8-sig", newline="") as incoming, open(
        destination, "w", encoding="utf-8", newline=""
    ) as outgoing:
        writer = csv.DictWriter(outgoing, fieldnames=FIELDS)
        writer.writeheader()
        for row in csv.DictReader(incoming):
            code = (row.get("aisheCode") or "").strip()
            name = " ".join((row.get("name") or "").split())
            if not code or not name or code in seen:
                continue
            seen.add(code)
            writer.writerow({
                "code": code, "name": name,
                "state": (row.get("stateName") or "").strip(),
                "district": (row.get("districtName") or "").strip(),
                "category": (row.get("institutionCategory") or "").strip(),
            })
    return len(seen)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import the published AISHE-derived CSV.")
    parser.add_argument("source", help="Path to all_institutions.csv")
    args = parser.parse_args()
    print("Imported institutions:", convert(args.source))
