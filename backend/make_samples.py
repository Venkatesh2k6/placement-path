"""Create fictional resumes for trying the upload workflow."""
from pathlib import Path
from docx import Document
import pymupdf

DESTINATION = Path(__file__).resolve().parent.parent / "samples"
LINES = [
    "Avery Example",
    "Education",
    "BSc Artificial Intelligence and Data Science, 2027",
    "Skills",
    "Python, SQL, Excel, Power BI, Statistics, Pandas, Data Visualization",
    "Projects",
    "Student Analytics Dashboard",
    "Built a dashboard using a fictional enrollment dataset. Cleaned missing values",
    "with pandas and wrote SQL queries to summarize course enrollment by semester.",
    "Presented trends with Power BI charts and documented the data preparation steps.",
    "Experience",
    "Analytics club volunteer",
    "Collaborated with a team to prepare monthly reports and explain findings to peers.",
]


def main():
    DESTINATION.mkdir(exist_ok=True)
    document = Document()
    for line in LINES:
        document.add_paragraph(line)
    document.save(DESTINATION / "fictional-resume.docx")
    with pymupdf.open() as pdf:
        page = pdf.new_page()
        page.insert_text((60, 70), "\n".join(LINES), fontsize=11, lineheight=1.5)
        pdf.save(DESTINATION / "fictional-resume.pdf")
    print("Sample resumes created in samples/.")


if __name__ == "__main__":
    main()
