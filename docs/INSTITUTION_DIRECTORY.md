# Institution directory

The profile picker searches a bundled snapshot of 71,736 unique AISHE codes. It includes colleges, universities and other higher education institutions across India. Search by name, district or AISHE code, optionally filtering by state or union territory. A manual entry option covers missing or newly established institutions.

The snapshot is derived from [Indian Educational Institutions Data](https://github.com/arpitagarwala/indian-institutions-data), an independent MIT-licensed compilation of [AISHE directory](https://dashboard.aishe.gov.in/hedirectory) data. The upstream license is included in `backend/data/INSTITUTIONS-LICENSE.txt`. Coverage is limited to the published snapshot and is not a guarantee of every institution in India.

To refresh it, download the upstream `data/csv/all_institutions.csv`, then run

```powershell
python -m backend.import_institutions path\to\all_institutions.csv
```

The importer keeps only the code, name, state, district and category. Review the source license and coverage before publishing a refreshed snapshot.
