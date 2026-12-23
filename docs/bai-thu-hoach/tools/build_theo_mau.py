"""Tạo bài thu hoạch theo mẫu của thầy (mau_bai_thu_hoach.docx) từ bai-thu-hoach-theo-mau.md.

Dùng: py -3 docs/bai-thu-hoach/tools/build_theo_mau.py <tệp .docx đầu ra>
Bố cục theo mẫu: bảng quốc hiệu, tiêu đề, thông tin giảng viên và sinh viên, các mục Tóm tắt,
1 Giới thiệu, 2 Những nghiên cứu liên quan, 3 Nội dung thực hiện, 4 Kết quả, 5 Kết luận và hướng phát triển,
Tài liệu tham khảo, bảng xác nhận. Logo trường trong mẫu chưa được chép sang.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import md_to_docx as base  # noqa: E402
from docx import Document  # noqa: E402
from docx.enum.table import WD_TABLE_ALIGNMENT  # noqa: E402
from docx.enum.text import WD_ALIGN_PARAGRAPH  # noqa: E402
from docx.oxml import OxmlElement  # noqa: E402
from docx.oxml.ns import qn  # noqa: E402
from docx.shared import Cm, Pt  # noqa: E402

ROOT = base.ROOT
BODY = ROOT / "bai-thu-hoach-theo-mau.md"
REFS = ROOT / "07-tai-lieu-tham-khao.md"
# Dấu @@TABLE:tệp|tiêu đề|số thứ tự|cột bỏ@@ hoặc @@CODE:tệp|tiêu đề|số thứ tự@@ chèn bảng hoặc khối mã
# từ các chương chi tiết vào bản theo mẫu.
MARK = re.compile(r"@@(TABLE|CODE):([^|@]+)\|([^|@]+)\|(\d+)\|?([0-9,]*)@@")


def clean(text):
    text = re.sub(r",?\s*xem mục [\d.]+(?:, [\d.]+)*", "", text)
    text = re.sub(r"\s*\((?:hiện [^()]*?)?mục [\d.]+(?:[,–] ?[\d.]+)*\)", "", text)
    text = re.sub(r"\(hiện mô phỏng, ?\)", "(hiện là mô phỏng)", text)
    return text.replace("()", "")


def extract(kind, file, heading, n, drop):
    lines = (ROOT / file).read_text(encoding="utf-8").split("\n")
    start = next(i for i, l in enumerate(lines) if l.startswith(heading))
    end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("#") and not lines[i].startswith("```")), len(lines))
    seg = lines[start + 1:end]
    blocks, cur = [], []
    if kind == "TABLE":
        for l in seg:
            if l.startswith("|"):
                cur.append(l)
            elif cur:
                blocks.append(cur)
                cur = []
        if cur:
            blocks.append(cur)
    else:
        inside = False
        for l in seg:
            if l.startswith("```"):
                cur.append(l)
                if inside:
                    blocks.append(cur)
                    cur = []
                inside = not inside
            elif inside:
                cur.append(l)
    block = blocks[n]
    if kind == "TABLE" and drop:
        cols = {int(c) for c in drop.split(",")}
        block = ["|" + "|".join(c for k, c in enumerate(l.strip().strip("|").split("|")) if k not in cols) + "|" for l in block]
    return clean("\n".join(block))


def expand(text):
    return MARK.sub(lambda m: extract(m.group(1), m.group(2), m.group(3), int(m.group(4)), m.group(5)), text)


def no_borders(table):
    tbl = table._tbl
    pr = tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{edge}")
        e.set(qn("w:val"), "nil")
        borders.append(e)
    anchor = next((c for c in pr if c.tag.split("}")[1] in ("shd", "tblLayout", "tblCellMar", "tblLook", "tblCaption", "tblDescription")), None)
    if anchor is not None:
        anchor.addprevious(borders)
    else:
        pr.append(borders)


def cell_lines(cell, lines, size=12):
    first = True
    for text, bold in lines:
        par = cell.paragraphs[0] if first else cell.add_paragraph()
        first = False
        par.alignment = WD_ALIGN_PARAGRAPH.CENTER
        base.spacing(par, 0, 0, 1.15)
        r = par.add_run(text)
        base.set_font(r, base.FONT, size, bold)


def line(doc, text, size=13, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT, after=6, indent=None, italic=False):
    par = doc.add_paragraph()
    par.alignment = align
    base.spacing(par, 0, after, 1.3)
    if indent:
        par.paragraph_format.left_indent = Cm(indent)
    r = par.add_run(text)
    base.set_font(r, base.FONT, size, bold, italic)
    return par


def cover(doc):
    t = doc.add_table(rows=1, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    no_borders(t)
    cell_lines(t.cell(0, 0), [("ĐẠI HỌC QUỐC GIA TP. HỒ CHÍ MINH", True), ("TRƯỜNG ĐẠI HỌC", True), ("CÔNG NGHỆ THÔNG TIN", True)])
    cell_lines(t.cell(0, 1), [("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", True), ("Độc Lập - Tự Do - Hạnh Phúc", True)])
    for c in t.rows[0].cells:
        c.width = Cm(base.TEXT_WIDTH_CM / 2)
    line(doc, "", after=30)
    line(doc, "BÀI THU HOẠCH MÔN ĐỒ ÁN", 20, True, WD_ALIGN_PARAGRAPH.CENTER, 30)
    for label, value in (("Cán bộ hướng dẫn:", "ThS. Huỳnh Văn Tín"), ("Sinh viên thực hiện:", "Lê Hoàng Thái – MSSV 23521416")):
        par = doc.add_paragraph()
        base.spacing(par, 0, 6, 1.3)
        r = par.add_run(label + " ")
        base.set_font(r, base.FONT, 13, True)
        r = par.add_run(value)
        base.set_font(r, base.FONT, 13)
    line(doc, "Yêu cầu của CBHD:", 13, True, after=2)
    for opt in ("☐ Đồ án môn học tốt nhất", "☐ Đề tài thực tập", "☐ Bài làm"):
        line(doc, opt, 13, after=2, indent=1.0)
    line(doc, "", after=10)
    for label, value in (("Môn học:", "Đồ án"), ("Mã môn:", "IE207 (lớp IE207.R11.CNVN)"), ("Đồ án:", base.TITLE_VI)):
        par = doc.add_paragraph()
        base.spacing(par, 0, 6, 1.3)
        r = par.add_run(label + " ")
        base.set_font(r, base.FONT, 13, True)
        r = par.add_run(value)
        base.set_font(r, base.FONT, 13)
    line(doc, "", after=20)
    line(doc, base.TITLE_VI.upper(), 16, True, WD_ALIGN_PARAGRAPH.CENTER, 8)
    line(doc, f"({base.TITLE_EN})", 12, False, WD_ALIGN_PARAGRAPH.CENTER, 0, italic=True)


def signature(doc):
    doc.add_paragraph()
    t = doc.add_table(rows=1, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    no_borders(t)
    cell_lines(t.cell(0, 0), [("Xác nhận của CBHD", True), ("(Ký tên và ghi rõ họ tên)", False), ("", False), ("", False), ("", False), ("", False), ("Huỳnh Văn Tín", True)])
    cell_lines(t.cell(0, 1), [("TP.HCM, ngày…. tháng …. năm…..", False), ("Sinh viên", True), ("(Ký tên và ghi rõ họ tên)", False), ("", False), ("", False), ("", False), ("Lê Hoàng Thái", True)])
    for c in t.rows[0].cells:
        c.width = Cm(base.TEXT_WIDTH_CM / 2)


def main(out):
    doc = Document()
    base.setup(doc)
    h1 = doc.styles["Heading 1"]
    h1.font.size = Pt(14)
    h1.paragraph_format.space_before = Pt(14)
    cover(doc)
    refs = [l for l in REFS.read_text(encoding="utf-8").split("\n")][2:]
    text = BODY.read_text(encoding="utf-8").replace("@@REFERENCES@@", "\n".join(refs))
    text = expand(text)
    parts = text.split("# TÓM TẮT", 1)
    # mục Tóm tắt bắt đầu ở trang mới, các mục sau liền mạch như mẫu
    base.render_markdown(doc, "# TÓM TẮT" + parts[1], page_break=False)
    first = next(p for p in doc.paragraphs if p.text == "TÓM TẮT")
    first.paragraph_format.page_break_before = True
    signature(doc)
    doc.core_properties.title = base.TITLE_VI
    doc.core_properties.author = "Lê Hoàng Thái"
    doc.save(out)
    print("saved", out)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
