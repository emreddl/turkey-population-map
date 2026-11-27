#!/usr/bin/env python3
"""Render report.md as the polished A4 project report PDF."""
import html
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer

ROOT = Path(__file__).parents[1]
OUTPUT = ROOT / "output" / "pdf" / "turkiye-population-map-report.pdf"
DRAFT_OUTPUT = ROOT / "draft-report.pdf"

pdfmetrics.registerFont(TTFont("Arial", "/System/Library/Fonts/Supplemental/Arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Bold", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Italic", "/System/Library/Fonts/Supplemental/Arial Italic.ttf"))


def inline(text):
    text = html.escape(text)
    text = re.sub(r"`([^`]+)`", r'<font name="Courier">\1</font>', text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"\*([^*]+)\*", r"<i>\1</i>", text)
    text = re.sub(r"(https?://[^\s<]+)", r'<link href="\1" color="#146c94">\1</link>', text)
    return text


def footer(canvas, document):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#d6e0e6")); canvas.line(1.65 * cm, 1.35 * cm, A4[0] - 1.65 * cm, 1.35 * cm)
    canvas.setFont("Arial", 8); canvas.setFillColor(colors.HexColor("#607083"))
    canvas.drawString(1.65 * cm, .85 * cm, "Interactive Population Map of Türkiye")
    canvas.drawRightString(A4[0] - 1.65 * cm, .85 * cm, f"Page {document.page}")
    canvas.restoreState()


def build():
    styles = getSampleStyleSheet()
    title = ParagraphStyle("Title", parent=styles["Title"], fontName="Arial-Bold", fontSize=22, leading=26, textColor=colors.HexColor("#10263b"), spaceAfter=8)
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Arial-Bold", fontSize=15, leading=18, textColor=colors.HexColor("#146c94"), spaceBefore=8, spaceAfter=7)
    body = ParagraphStyle("Body", parent=styles["BodyText"], fontName="Arial", fontSize=9.2, leading=13.1, textColor=colors.HexColor("#26394a"), spaceAfter=7)
    bullet = ParagraphStyle("Bullet", parent=body, leftIndent=13, firstLineIndent=-8, bulletIndent=3, spaceAfter=4)
    caption = ParagraphStyle("Caption", parent=body, fontName="Arial-Italic", fontSize=8, leading=10, alignment=TA_CENTER, textColor=colors.HexColor("#5b6d7d"), spaceBefore=4)
    story = []
    lines = (ROOT / "report.md").read_text(encoding="utf-8").splitlines()
    paragraph = []

    def flush():
        if paragraph:
            story.append(Paragraph(inline(" ".join(paragraph)), body)); paragraph.clear()

    for line in lines:
        stripped = line.strip()
        if not stripped:
            flush(); continue
        if stripped.startswith("# "):
            flush(); story.append(Paragraph(inline(stripped[2:]), title)); continue
        if stripped.startswith("## "):
            flush()
            section = stripped[3:]
            if section.startswith("3."): story.append(PageBreak())
            story.append(Paragraph(inline(section), h1)); continue
        if stripped.startswith("!["):
            flush(); image = Image(str(ROOT / "report-map-screenshot.png")); image._restrictSize(17.4 * cm, 7.4 * cm); story.extend([Spacer(1, 4), image]); continue
        if stripped.startswith("- "):
            flush(); story.append(Paragraph(inline(stripped[2:]), bullet, bulletText="•")); continue
        if re.match(r"^\d+\. ", stripped):
            flush(); story.append(Paragraph(inline(stripped), bullet)); continue
        if stripped.startswith("*") and stripped.endswith("*"):
            flush(); story.append(Paragraph(inline(stripped), caption)); continue
        paragraph.append(stripped)
    flush()

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, rightMargin=1.65 * cm, leftMargin=1.65 * cm, topMargin=1.55 * cm, bottomMargin=1.9 * cm, title="Interactive Population Map of Türkiye (2007–2025)", author="GeoWeb semester project")
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    (ROOT / "report.pdf").write_bytes(OUTPUT.read_bytes())
    DRAFT_OUTPUT.write_bytes(OUTPUT.read_bytes())
    print(OUTPUT)


if __name__ == "__main__":
    build()
