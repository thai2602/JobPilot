"""Ghép các chương Markdown trong docs/bai-thu-hoach thành một tệp .docx để xem xét.

Dùng: py -3 docs/bai-thu-hoach/tools/md_to_docx.py <tệp .docx đầu ra>
Cần python-docx. Mục lục là trường (field) của Word: mở tệp, bấm "Có" khi Word hỏi cập nhật trường,
hoặc chuột phải vào mục lục chọn Update Field.
"""
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
CHAPTERS = ["01-bai-toan-va-muc-tieu.md", "02-nghien-cuu-lien-quan.md", "03-phuong-phap-thuc-hien.md",
            "04-du-lieu-va-danh-gia.md", "05-ket-qua.md", "06-ket-luan-huong-phat-trien.md",
            "07-tai-lieu-tham-khao.md"]
FONT = "Times New Roman"
MONO = "Consolas"
TITLE_VI = ("Chuẩn hóa và khai thác dữ liệu tuyển dụng thực tế bằng Hybrid RAG phục vụ tư vấn nghề nghiệp: "
            "Ứng dụng trong nền tảng phân tích và tìm kiếm việc làm")
TITLE_EN = ("Standardization and Retrieval of Real-World Recruitment Data Using Hybrid RAG for Career Counseling: "
            "An Application in a Job Analytics and Search Platform")
TEXT_WIDTH_CM = 15.5


def set_font(run, name=FONT, size=None, bold=None, italic=None, color=None):
    run.font.name = name
    rpr = run._element.get_or_add_rPr()
    fonts = rpr.find(qn("w:rFonts"))
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.insert(0, fonts)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        fonts.set(qn(attr), name)
    if size:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color:
        run.font.color.rgb = RGBColor(*color)


def style_font(style, name=FONT, size=13, bold=None, italic=None):
    style.font.name = name
    rpr = style.element.get_or_add_rPr()
    fonts = rpr.find(qn("w:rFonts"))
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.insert(0, fonts)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        fonts.set(qn(attr), name)
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        if fonts.get(qn(attr)) is not None:
            del fonts.attrib[qn(attr)]
    style.font.size = Pt(size)
    style.font.color.rgb = RGBColor(0, 0, 0)
    if bold is not None:
        style.font.bold = bold
    if italic is not None:
        style.font.italic = italic


def shade(element_pr, fill):
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    element_pr.append(shd)


INLINE = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)]+\))")


def add_inline(par, text, size=13, bold=False, italic=False):
    for part in INLINE.split(text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            add_inline(par, part[2:-2], size, True, italic)
        elif part.startswith("`") and part.endswith("`"):
            r = par.add_run(part[1:-1])
            set_font(r, MONO, size - 2, bold, italic)
        elif part.startswith("*") and part.endswith("*") and len(part) > 2:
            add_inline(par, part[1:-1], size, bold, True)
        elif part.startswith("[") and "](" in part:
            label = part[1:part.index("](")]
            r = par.add_run(label)
            set_font(r, FONT, size, bold, italic)
        else:
            r = par.add_run(part)
            set_font(r, FONT, size, bold, italic)


def spacing(par, before=0, after=6, line=1.3):
    pf = par.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = line


def add_field(par, instr, placeholder=""):
    def fc(kind):
        r = par.add_run()
        e = OxmlElement("w:fldChar")
        e.set(qn("w:fldCharType"), kind)
        r._element.append(e)
    fc("begin")
    r = par.add_run()
    t = OxmlElement("w:instrText")
    t.set(qn("xml:space"), "preserve")
    t.text = instr
    r._element.append(t)
    fc("separate")
    r = par.add_run(placeholder)
    set_font(r, FONT, 12, italic=True)
    fc("end")


def table_widths(rows):
    n = max(len(r) for r in rows)
    lens = [max(len(re.sub(r"[*`]", "", r[i])) if i < len(r) else 0 for r in rows) for i in range(n)]
    weights = [min(max(l, 6), 60) for l in lens]
    total = sum(weights)
    return [TEXT_WIDTH_CM * w / total for w in weights]


def add_table(doc, rows):
    n = max(len(r) for r in rows)
    table = doc.add_table(rows=len(rows), cols=n)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    widths = table_widths(rows)
    size = 10 if n <= 4 else 9
    for i, row in enumerate(rows):
        for j in range(n):
            cell = table.cell(i, j)
            cell.width = Cm(widths[j])
            par = cell.paragraphs[0]
            spacing(par, 2, 2, 1.1)
            text = row[j] if j < len(row) else ""
            add_inline(par, text, size, bold=(i == 0))
            if i == 0:
                shade(cell._element.get_or_add_tcPr(), "D9E2F3")
    if rows:
        trpr = table.rows[0]._tr.get_or_add_trPr()
        h = OxmlElement("w:tblHeader")
        trpr.append(h)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_code(doc, lines):
    for line in lines:
        par = doc.add_paragraph()
        shade(par._element.get_or_add_pPr(), "F2F2F2")
        spacing(par, 0, 0, 1.0)
        par.paragraph_format.left_indent = Cm(0.3)
        r = par.add_run(line if line else " ")
        set_font(r, MONO, 8)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def split_row(line):
    cells = line.strip().strip("|").split("|")
    return [c.strip() for c in cells]


def render_markdown(doc, text, page_break=True):
    lines = text.split("\n")
    i = 0
    while i < len(lines):
        line = lines[i]
        s = line.rstrip()
        if not s.strip() or re.fullmatch(r"-{3,}", s.strip()):
            i += 1
            continue
        if s.startswith("```"):
            i += 1
            block = []
            while i < len(lines) and not lines[i].startswith("```"):
                block.append(lines[i].rstrip())
                i += 1
            i += 1
            add_code(doc, block)
            continue
        m = re.match(r"^(#{1,4}) (.*)", s)
        if m:
            level = len(m.group(1))
            title = m.group(2).strip()
            if level == 1:
                par = doc.add_paragraph(title, style="Heading 1")
                par.paragraph_format.page_break_before = page_break
            else:
                doc.add_paragraph(title, style=f"Heading {min(level, 3)}")
            i += 1
            continue
        if s.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                row = split_row(lines[i])
                if not all(re.fullmatch(r":?-{2,}:?", c) for c in row if c):
                    rows.append(row)
                i += 1
            add_table(doc, rows)
            continue
        m = re.match(r"^(\s*)([-*]) (.*)", line)
        if m:
            indent = len(m.group(1)) // 2
            par = doc.add_paragraph(style="List Bullet" if indent == 0 else "List Bullet 2")
            spacing(par, 0, 3, 1.25)
            add_inline(par, m.group(3))
            i += 1
            continue
        m = re.match(r"^(\d+)\. (.*)", s)
        if m:
            par = doc.add_paragraph()
            spacing(par, 0, 3, 1.25)
            par.paragraph_format.left_indent = Cm(1.0)
            par.paragraph_format.first_line_indent = Cm(-0.6)
            add_inline(par, f"{m.group(1)}. {m.group(2)}")
            i += 1
            continue
        if s.startswith(">"):
            par = doc.add_paragraph()
            spacing(par, 2, 4, 1.25)
            par.paragraph_format.left_indent = Cm(1.0)
            add_inline(par, s.lstrip("> ").strip(), italic=True)
            i += 1
            continue
        par = doc.add_paragraph()
        spacing(par, 0, 6, 1.3)
        par.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        # nối các dòng liên tiếp thuộc cùng một đoạn
        buf = [s.strip()]
        while i + 1 < len(lines) and lines[i + 1].strip() and not re.match(r"^(#|\||```|\s*[-*] |\d+\. |>)", lines[i + 1]):
            i += 1
            buf.append(lines[i].strip())
        add_inline(par, " ".join(buf))
        i += 1


def setup(doc):
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin, sec.right_margin = Cm(3.5), Cm(2.0)
    sec.top_margin, sec.bottom_margin = Cm(2.5), Cm(2.5)
    sec.different_first_page_header_footer = True
    styles = doc.styles
    style_font(styles["Normal"], size=13)
    styles["Normal"].element.get_or_add_pPr()
    for name, size, bold, italic in (("Heading 1", 16, True, False), ("Heading 2", 14, True, False), ("Heading 3", 13, True, True)):
        st = styles[name]
        style_font(st, size=size, bold=bold, italic=italic)
        st.paragraph_format.space_before = Pt(18 if name == "Heading 1" else 12)
        st.paragraph_format.space_after = Pt(8)
        st.paragraph_format.keep_with_next = True
    for name in ("List Bullet", "List Bullet 2"):
        style_font(styles[name], size=13)
    # trường tự cập nhật khi mở
    settings = doc.settings.element
    zoom = settings.find(qn("w:zoom"))
    if zoom is not None and zoom.get(qn("w:percent")) is None:
        zoom.set(qn("w:percent"), "100")
    upd = OxmlElement("w:updateFields")
    upd.set(qn("w:val"), "true")
    later = ["hdrShapeDefaults", "footnotePr", "endnotePr", "compat", "docVars", "rsids", "mathPr", "attachedSchema", "themeFontLang", "clrSchemeMapping", "doNotIncludeSubdocsInStats", "doNotAutoCompressPictures", "forceUpgrade", "captions", "readModeInkLockDown", "smartTagType", "schemaLibrary", "shapeDefaults", "doNotEmbedSmartTags", "decimalSymbol", "listSeparator"]
    anchor = next((c for c in settings if c.tag.split("}")[1] in later), None)
    if anchor is not None:
        anchor.addprevious(upd)
    else:
        settings.append(upd)
    # số trang ở chân trang
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_field(fp, "PAGE", "1")


def center(doc, text, size=13, bold=False, after=6, italic=False, caps=False):
    par = doc.add_paragraph()
    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    spacing(par, 0, after, 1.2)
    r = par.add_run(text.upper() if caps else text)
    set_font(r, FONT, size, bold, italic)
    return par


def cover(doc):
    center(doc, "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH", 13, True, 0)
    center(doc, "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN", 14, True, 40)
    center(doc, "BÁO CÁO ĐỒ ÁN", 20, True, 6)
    center(doc, "Môn: Đồ án (IE207) – Lớp IE207.R11.CNVN", 13, False, 40)
    center(doc, TITLE_VI, 17, True, 14)
    center(doc, f"({TITLE_EN})", 12, False, 70, italic=True)
    for label, value in (("Giảng viên hướng dẫn:", "ThS. Huỳnh Văn Tín"),
                         ("Sinh viên thực hiện:", "Lê Hoàng Thái – MSSV 23521416")):
        par = doc.add_paragraph()
        spacing(par, 0, 4, 1.3)
        par.paragraph_format.left_indent = Cm(3.0)
        r = par.add_run(label + " ")
        set_font(r, FONT, 13, True)
        r = par.add_run(value)
        set_font(r, FONT, 13)
    center(doc, "", 13, False, 90)
    center(doc, "TP. Hồ Chí Minh, tháng 11 năm 2026", 13, False, 0)
    note = center(doc, "Bản nháp để xem xét", 11, False, 0, italic=True)
    note.paragraph_format.space_before = Pt(10)


def toc(doc):
    par = doc.add_paragraph("MỤC LỤC", style="Heading 1")
    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    par.paragraph_format.page_break_before = True
    p = doc.add_paragraph()
    add_field(p, 'TOC \\o "1-3" \\h \\z \\u',
              "Mục lục sẽ hiện sau khi cập nhật: chuột phải vào đây, chọn Update Field (hoặc bấm F9).")


def main(out):
    doc = Document()
    setup(doc)
    cover(doc)
    toc(doc)
    for name in CHAPTERS:
        render_markdown(doc, (ROOT / name).read_text(encoding="utf-8"))
    doc.core_properties.title = TITLE_VI
    doc.core_properties.author = "Lê Hoàng Thái"
    doc.save(out)
    print("saved", out)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
