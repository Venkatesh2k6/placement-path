"""Search the bundled AISHE-derived directory without sending profile data elsewhere."""
import csv
from functools import lru_cache
from pathlib import Path
import re

DIRECTORY = Path(__file__).parent / "data" / "institutions.csv"


@lru_cache(maxsize=1)
def directory():
    with DIRECTORY.open(encoding="utf-8", newline="") as source:
        return tuple(dict(row) for row in csv.DictReader(source))


@lru_cache(maxsize=1)
def states():
    return sorted({row["state"] for row in directory() if row["state"]})

@lru_cache(maxsize=1)
def ordered_directory():
    return tuple(sorted(directory(), key=lambda row: (row["name"].casefold(), row["code"])))


def search_institutions(query, state="", limit=30):
    terms = re.findall(r"[\w]+", query.casefold())
    if not query.strip():
        return [row for row in ordered_directory() if not state or row["state"] == state][:limit]
    if len("".join(terms)) < 2:
        return []
    matches = []
    for row in directory():
        if state and row["state"] != state:
            continue
        name = row["name"].casefold()
        searchable = f"{name} {row['code'].casefold()} {row['district'].casefold()}"
        if all(term in searchable for term in terms):
            matches.append((not name.startswith(query.casefold().strip()), name, row))
    matches.sort(key=lambda item: (item[0], item[1], item[2]["code"]))
    return [row for _, _, row in matches[:limit]]
