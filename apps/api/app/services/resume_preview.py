"""
Safe Resume Document Preview Renderer (Phase 1).

Renders:
- PDF pages via PyMuPDF (`pymupdf`) as high-DPI PNG page images (one page per request,
  preserving fonts, spacing, images, tables, and multi-page layout cleanly).
- DOCX files via `python-docx` into a structured safe JSON document AST (headings,
  paragraphs, alignment, inline bold/italic/underline runs, bullet/numbered lists,
  and tables in true document body order — zero raw XML and zero executable HTML).
- TXT resumes into clean readable document blocks.
"""

from __future__ import annotations

import base64
import io
from typing import Any, Dict, List

MAX_DOCX_BLOCKS = 400


def render_pdf_preview(
    content_bytes: bytes,
    *,
    page: int = 1,
    zoom: float = 1.25,
) -> Dict[str, Any]:
    import pymupdf  # type: ignore

    if not content_bytes or not content_bytes.lstrip().startswith(b"%PDF-"):
        return {
            "ok": False,
            "preview_type": "PDF",
            "error": "Uploaded file is not a valid PDF document.",
        }

    safe_zoom = max(0.5, min(float(zoom or 1.25), 2.5))
    try:
        doc = pymupdf.open(stream=content_bytes, filetype="pdf")
    except Exception:
        return {
            "ok": False,
            "preview_type": "PDF",
            "error": "Unable to open PDF document for preview. The file may be corrupted or encrypted.",
        }

    try:
        page_count = len(doc)
        if page_count <= 0:
            return {
                "ok": False,
                "preview_type": "PDF",
                "error": "This PDF contains zero pages.",
            }

        target_page = max(1, min(int(page or 1), page_count))
        pdf_page = doc[target_page - 1]
        # Base 108 DPI (~1.5x 72pt) scaled by requested zoom
        scale = 1.5 * safe_zoom
        pix = pdf_page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
        png_bytes = pix.tobytes("png")
        b64 = base64.b64encode(png_bytes).decode("ascii")

        return {
            "ok": True,
            "preview_type": "PDF",
            "page_count": page_count,
            "current_page": target_page,
            "zoom": safe_zoom,
            "width": pix.width,
            "height": pix.height,
            "mime_type": "image/png",
            "image_data_url": f"data:image/png;base64,{b64}",
        }
    finally:
        doc.close()


def _extract_runs(paragraph: Any) -> List[Dict[str, Any]]:
    runs_out: List[Dict[str, Any]] = []
    for run in paragraph.runs:
        txt = run.text or ""
        if not txt:
            continue
        runs_out.append({
            "text": txt,
            "bold": bool(run.bold),
            "italic": bool(run.italic),
            "underline": bool(run.underline),
        })
    if not runs_out and (paragraph.text or "").strip():
        runs_out.append({
            "text": paragraph.text,
            "bold": False,
            "italic": False,
            "underline": False,
        })
    return runs_out


def _paragraph_alignment(paragraph: Any) -> str:
    align = getattr(paragraph, "alignment", None)
    name = getattr(align, "name", "") if align is not None else ""
    upper = str(name).upper()
    if upper == "CENTER":
        return "center"
    if upper == "RIGHT":
        return "right"
    if upper == "JUSTIFY":
        return "justify"
    return "left"


def _is_list_paragraph(paragraph: Any) -> bool:
    style_name = str(getattr(getattr(paragraph, "style", None), "name", "") or "").lower()
    if "list" in style_name or "bullet" in style_name or "number" in style_name:
        return True
    p_pr = getattr(paragraph._p, "pPr", None)
    return p_pr is not None and getattr(p_pr, "numPr", None) is not None


def render_docx_preview(content_bytes: bytes) -> Dict[str, Any]:
    try:
        import docx  # type: ignore
        from docx.oxml.table import CT_Tbl  # type: ignore
        from docx.oxml.text.paragraph import CT_P  # type: ignore
        from docx.table import Table  # type: ignore
        from docx.text.paragraph import Paragraph  # type: ignore
    except Exception:
        return {
            "ok": False,
            "preview_type": "DOCX",
            "error": "DOCX rendering dependency unavailable on server.",
        }

    try:
        document = docx.Document(io.BytesIO(content_bytes))
    except Exception:
        return {
            "ok": False,
            "preview_type": "DOCX",
            "error": "Unable to parse DOCX document for preview. The archive may be corrupted.",
        }

    blocks: List[Dict[str, Any]] = []
    truncated = False

    for child in document.element.body.iterchildren():
        if len(blocks) >= MAX_DOCX_BLOCKS:
            truncated = True
            break

        if isinstance(child, CT_P):
            para = Paragraph(child, document)
            text_val = (para.text or "").strip()
            if not text_val:
                continue

            style_name = str(getattr(getattr(para, "style", None), "name", "") or "")
            style_lower = style_name.lower()
            runs = _extract_runs(para)
            align = _paragraph_alignment(para)

            if style_lower == "title":
                blocks.append({"type": "heading", "level": 1, "align": align, "runs": runs})
            elif style_lower == "subtitle":
                blocks.append({"type": "heading", "level": 2, "align": align, "runs": runs})
            elif style_lower.startswith("heading"):
                lvl = 2
                for ch in style_lower:
                    if ch.isdigit():
                        lvl = max(1, min(int(ch), 4))
                        break
                blocks.append({"type": "heading", "level": lvl, "align": align, "runs": runs})
            elif _is_list_paragraph(para):
                blocks.append({"type": "list_item", "align": align, "runs": runs})
            else:
                blocks.append({"type": "paragraph", "align": align, "runs": runs})

        elif isinstance(child, CT_Tbl):
            tbl = Table(child, document)
            rows_out: List[List[str]] = []
            for row in tbl.rows[:50]:
                cells = [cell.text.strip() for cell in row.cells[:12]]
                if any(cells):
                    rows_out.append(cells)
            if rows_out:
                blocks.append({"type": "table", "rows": rows_out})

    return {
        "ok": True,
        "preview_type": "DOCX",
        "page_count": 1,
        "current_page": 1,
        "blocks": blocks,
        "truncated": truncated,
    }


def render_txt_preview(content_bytes: bytes) -> Dict[str, Any]:
    text = content_bytes.decode("utf-8", errors="replace").strip()
    if not text:
        return {
            "ok": False,
            "preview_type": "TXT",
            "error": "Uploaded text resume is empty.",
        }

    blocks: List[Dict[str, Any]] = []
    lines = text.splitlines()
    truncated = len(lines) > MAX_DOCX_BLOCKS
    for line in lines[:MAX_DOCX_BLOCKS]:
        stripped = line.strip()
        if not stripped:
            continue
        is_heading = (
            stripped.isupper() and 3 <= len(stripped) <= 45
        ) or stripped.rstrip(":").lower() in {
            "summary",
            "objective",
            "skills",
            "technical skills",
            "experience",
            "work experience",
            "education",
            "projects",
            "certifications",
            "achievements",
        }
        if is_heading:
            blocks.append({
                "type": "heading",
                "level": 2,
                "align": "left",
                "runs": [{"text": stripped, "bold": True, "italic": False, "underline": False}],
            })
        elif stripped.startswith(("-", "*", "•")):
            clean = stripped.lstrip("-*• ").strip()
            blocks.append({
                "type": "list_item",
                "align": "left",
                "runs": [{"text": clean, "bold": False, "italic": False, "underline": False}],
            })
        else:
            blocks.append({
                "type": "paragraph",
                "align": "left",
                "runs": [{"text": stripped, "bold": False, "italic": False, "underline": False}],
            })

    return {
        "ok": True,
        "preview_type": "TXT",
        "page_count": 1,
        "current_page": 1,
        "blocks": blocks,
        "truncated": truncated,
    }


def render_resume_preview(
    *,
    file_type: str,
    content_bytes: bytes,
    page: int = 1,
    zoom: float = 1.25,
) -> Dict[str, Any]:
    ft = (file_type or "").strip().upper()
    if ft == "PDF":
        return render_pdf_preview(content_bytes, page=page, zoom=zoom)
    if ft == "DOCX":
        return render_docx_preview(content_bytes)
    if ft == "TXT":
        return render_txt_preview(content_bytes)
    return {
        "ok": False,
        "preview_type": ft or "UNKNOWN",
        "error": f"Preview is not supported for file type '{ft or 'UNKNOWN'}'.",
    }
