"""
R2 Resume Processing Engine (Module A).

Handles PDF (via PyMuPDF), DOCX (via python-docx), and TXT resume extraction
with strict file validation, size limits, corruption/empty/scanned-PDF detection,
SHA-256 deduplication, and provenance-backed skill extraction.
"""

from __future__ import annotations

import hashlib
import io
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from app.r2.skill_catalog import extract_skills_with_provenance

MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB hard limit
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "application/octet-stream",
    "",
}


def compute_sha256_checksum(text: str) -> str:
    normalized = re.sub(r"\s+", " ", (text or "").strip().lower())
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def _extract_text_from_pdf(data: bytes) -> Tuple[str, int, str]:
    """Extract text from PDF bytes using PyMuPDF (`pymupdf`)."""
    import pymupdf  # type: ignore

    doc = pymupdf.open(stream=data, filetype="pdf")
    try:
        page_count = len(doc)
        pages_text: List[str] = []
        for page in doc:
            pages_text.append(page.get_text("text") or "")
        combined = "\n".join(pages_text).strip()
        return combined, page_count, "pymupdf"
    finally:
        doc.close()


def _extract_text_from_docx(data: bytes) -> Tuple[str, str]:
    """Extract text from DOCX bytes using python-docx with XML fallback."""
    try:
        import docx  # type: ignore

        document = docx.Document(io.BytesIO(data))
        chunks: List[str] = []
        for para in document.paragraphs:
            if para.text and para.text.strip():
                chunks.append(para.text.strip())
        for table in document.tables:
            for row in table.rows:
                row_vals = [cell.text.strip() for cell in row.cells if cell.text and cell.text.strip()]
                if row_vals:
                    chunks.append(" | ".join(row_vals))
        return "\n".join(chunks).strip(), "python-docx"
    except zipfile.BadZipFile:
        raise
    except Exception:
        # Fallback pure-stdlib DOCX XML extraction
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            if "word/document.xml" not in zf.namelist():
                raise ValueError("Missing word/document.xml inside DOCX archive.")
            xml_bytes = zf.read("word/document.xml")
        root = ET.fromstring(xml_bytes)
        texts = [elem.text.strip() for elem in root.iter() if elem.text and elem.text.strip()]
        return "\n".join(texts).strip(), "docx-xml-fallback"


def _extract_contact_info(text: str) -> Dict[str, Optional[str]]:
    email_m = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)
    phone_m = re.search(r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", text)
    github_m = re.search(r"(?:https?://)?(?:www\.)?github\.com/([a-zA-Z0-9_-]+)", text, re.IGNORECASE)
    linkedin_m = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/([a-zA-Z0-9_-]+)", text, re.IGNORECASE)

    lines = [l.strip() for l in text.splitlines() if l.strip()]
    name: Optional[str] = None
    if lines:
        first = re.split(r"[|•,]", lines[0])[0].strip()
        if 2 < len(first) < 48 and "@" not in first and not re.search(r"\d{4}", first):
            name = first

    return {
        "name": name,
        "email": email_m.group(0) if email_m else None,
        "phone": phone_m.group(0) if phone_m else None,
        "github": f"github.com/{github_m.group(1)}" if github_m else None,
        "linkedIn": f"linkedin.com/in/{linkedin_m.group(1)}" if linkedin_m else None,
    }


def _extract_education(text: str) -> List[Dict[str, Any]]:
    degree_patterns = [
        r"(B\.?\s*Tech[^,\n]*)",
        r"(Bachelor\s+of\s+(?:Technology|Engineering|Science|Computer\s+Applications)[^,\n]*)",
        r"(B\.?\s*E\.?[^,\n]*)",
        r"(B\.?\s*Sc\.?[^,\n]*)",
        r"(M\.?\s*Tech[^,\n]*)",
        r"(Master\s+of\s+(?:Technology|Science|Computer\s+Applications)[^,\n]*)",
        r"(M\.?\s*S\.?[^,\n]*)",
        r"(MCA|BCA|Diploma[^,\n]*)",
    ]
    items: List[Dict[str, Any]] = []
    seen = set()
    for pat in degree_patterns:
        for m in re.finditer(pat, text, re.IGNORECASE):
            deg = re.sub(r"\s+", " ", m.group(1)).strip()
            if len(deg) >= 3 and deg.lower() not in seen:
                seen.add(deg.lower())
                items.append({"degree": deg[:120], "institution": "Parsed from Resume"})
            if len(items) >= 4:
                return items
    return items


def _extract_experience(text: str) -> Tuple[List[Dict[str, Any]], int]:
    items: List[Dict[str, Any]] = []
    years_total = 0
    current_year = datetime.utcnow().year

    for m in re.finditer(r"(20\d{2}|19\d{2})\s*(?:-|–|to)\s*(20\d{2}|present|current)", text, re.IGNORECASE):
        start = int(m.group(1))
        end_raw = m.group(2).lower()
        end = current_year if end_raw in ("present", "current") else int(end_raw)
        if end >= start and (end - start) <= 40:
            years_total += (end - start)

    exp_section = re.search(
        r"(?:WORK EXPERIENCE|EXPERIENCE|EMPLOYMENT|INTERNSHIP[S]?)([\s\S]*?)(?=\n(?:EDUCATION|PROJECTS|SKILLS|CERTIFICATIONS)\b|$)",
        text,
        re.IGNORECASE,
    )
    if exp_section:
        block_lines = [l.strip() for l in exp_section.group(1).splitlines() if l.strip()]
        for line in block_lines[:10]:
            if len(line) >= 12 and not line.startswith(("-", "*", "•")):
                items.append({"title": line[:120], "technologies": [s["canonical_name"] for s in extract_skills_with_provenance(line, "RESUME")]})
            if len(items) >= 5:
                break

    return items, min(years_total, 40)


def _extract_projects(text: str) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    proj_section = re.search(
        r"(?:PROJECTS|PERSONAL PROJECTS|ACADEMIC PROJECTS)([\s\S]*?)(?=\n(?:EDUCATION|EXPERIENCE|WORK EXPERIENCE|SKILLS|CERTIFICATIONS)\b|$)",
        text,
        re.IGNORECASE,
    )
    if proj_section:
        lines = [l.strip() for l in proj_section.group(1).splitlines() if l.strip()]
        for idx, line in enumerate(lines):
            clean = re.sub(r"^[•\-*\d.]+\s*", "", line).strip()
            if len(clean) >= 15:
                has_metrics = bool(re.search(r"\d+%|\d+x|\$\d+|\d+\s*(?:users|ms|requests|rows)", clean, re.IGNORECASE))
                items.append({
                    "title": f"Project {len(items) + 1}",
                    "description": clean[:240],
                    "technologies": [s["canonical_name"] for s in extract_skills_with_provenance(clean, "RESUME")],
                    "hasAuditableMetrics": has_metrics,
                })
            if len(items) >= 5:
                break
    return items


def process_resume_bytes(
    filename: str,
    content_bytes: bytes,
    content_type: str = "",
) -> Dict[str, Any]:
    """Validate and parse an uploaded PDF, DOCX, or TXT resume into structured data."""
    safe_name = (filename or "resume.txt").strip()
    ext = ""
    if "." in safe_name:
        ext = "." + safe_name.rsplit(".", 1)[-1].lower()

    if ext not in ALLOWED_EXTENSIONS:
        return {
            "ok": False,
            "status": "UNSUPPORTED",
            "error": f"Unsupported file format '{ext or 'unknown'}'. Please upload PDF, DOCX, or TXT.",
            "file_name": safe_name,
            "file_type": ext.lstrip(".").upper() or "UNKNOWN",
            "file_size_bytes": len(content_bytes),
        }

    if content_type and content_type.split(";")[0].strip().lower() not in ALLOWED_MIME_TYPES:
        return {
            "ok": False,
            "status": "UNSUPPORTED",
            "error": f"Unsupported MIME type '{content_type}'.",
            "file_name": safe_name,
            "file_type": ext.lstrip(".").upper(),
            "file_size_bytes": len(content_bytes),
        }

    size = len(content_bytes)
    if size == 0:
        return {
            "ok": False,
            "status": "EMPTY",
            "error": "Uploaded file is empty (0 bytes).",
            "file_name": safe_name,
            "file_type": ext.lstrip(".").upper(),
            "file_size_bytes": 0,
        }

    if size > MAX_RESUME_BYTES:
        return {
            "ok": False,
            "status": "UNSUPPORTED",
            "error": f"File exceeds the 5 MB limit ({size} bytes).",
            "file_name": safe_name,
            "file_type": ext.lstrip(".").upper(),
            "file_size_bytes": size,
        }

    # Magic-byte verification to prevent extension/MIME spoofing
    if ext == ".pdf" and not content_bytes.lstrip().startswith(b"%PDF-"):
        return {
            "ok": False,
            "status": "CORRUPTED",
            "error": "File header does not match valid PDF signature (%PDF-).",
            "file_name": safe_name,
            "file_type": "PDF",
            "file_size_bytes": size,
        }
    if ext == ".docx" and not content_bytes.startswith((b"PK\x03\x04", b"PK\x05\x06")):
        return {
            "ok": False,
            "status": "CORRUPTED",
            "error": "File header does not match valid DOCX archive signature.",
            "file_name": safe_name,
            "file_type": "DOCX",
            "file_size_bytes": size,
        }
    if ext == ".txt" and b"\x00" in content_bytes[:4096]:
        return {
            "ok": False,
            "status": "UNSUPPORTED",
            "error": "Binary bytes detected inside TXT upload.",
            "file_name": safe_name,
            "file_type": "TXT",
            "file_size_bytes": size,
        }

    extracted_text = ""
    extractor_used = "utf-8"
    page_count = 1
    is_scanned_pdf = False

    try:
        if ext == ".pdf":
            extracted_text, page_count, extractor_used = _extract_text_from_pdf(content_bytes)
            if page_count > 0 and len(extracted_text.strip()) < 60:
                is_scanned_pdf = True
        elif ext == ".docx":
            extracted_text, extractor_used = _extract_text_from_docx(content_bytes)
        else:
            extracted_text = content_bytes.decode("utf-8", errors="replace").strip()
            extractor_used = "plain-text"
    except Exception as exc:
        return {
            "ok": False,
            "status": "CORRUPTED",
            "error": f"Could not read {ext.upper()} document (corrupted or malformed file): {exc}",
            "file_name": safe_name,
            "file_type": ext.lstrip(".").upper(),
            "file_size_bytes": size,
        }

    if is_scanned_pdf:
        return {
            "ok": True,
            "status": "NEEDS_OCR",
            "error": "This PDF appears to be scanned or image-only (very little selectable text extracted). OCR or a text-based PDF/DOCX is required.",
            "file_name": safe_name,
            "file_type": "PDF",
            "file_size_bytes": size,
            "extractor": extractor_used,
            "page_count": page_count,
            "is_scanned_pdf": True,
            "needs_ocr": True,
            "checksum": compute_sha256_checksum(extracted_text or safe_name),
            "raw_text": extracted_text,
            "extracted_text_length": len(extracted_text),
            "contact": {},
            "education": [],
            "experience": [],
            "projects": [],
            "total_years_experience": 0,
            "extracted_skills": [],
            "section_detection": {
                "hasSummary": False,
                "hasSkills": False,
                "hasExperience": False,
                "hasEducation": False,
                "hasProjects": False,
            },
        }

    if not extracted_text or len(extracted_text.strip()) < 15:
        return {
            "ok": False,
            "status": "EMPTY",
            "error": "No readable text could be extracted from the resume.",
            "file_name": safe_name,
            "file_type": ext.lstrip(".").upper(),
            "file_size_bytes": size,
        }

    return process_resume_text(
        raw_text=extracted_text,
        file_name=safe_name,
        file_type=ext.lstrip(".").upper(),
        file_size_bytes=size,
        extractor=extractor_used,
        page_count=page_count,
    )


def _extract_certifications(text: str) -> List[str]:
    items: List[str] = []
    seen = set()
    cert_section = re.search(
        r"(?:CERTIFICATIONS|CERTIFICATES|LICENSES)([\s\S]*?)(?=\n(?:EDUCATION|EXPERIENCE|WORK EXPERIENCE|PROJECTS|SKILLS)\b|$)",
        text,
        re.IGNORECASE,
    )
    if cert_section:
        for line in cert_section.group(1).splitlines():
            clean = re.sub(r"^[•\-*\d.]+\s*", "", line.strip()).strip()
            if len(clean) >= 4 and clean.lower() not in seen:
                seen.add(clean.lower())
                items.append(clean[:140])
            if len(items) >= 8:
                break
    return items


def process_resume_text(
    raw_text: str,
    file_name: str = "pasted_resume.txt",
    file_type: str = "TXT",
    file_size_bytes: Optional[int] = None,
    extractor: str = "plain-text",
    page_count: int = 1,
) -> Dict[str, Any]:
    """Parse raw extracted resume text into structured sections and normalized skills."""
    text = (raw_text or "").strip()
    if len(text) < 15:
        return {
            "ok": False,
            "status": "EMPTY",
            "error": "Resume text is empty or too short (minimum 15 characters).",
            "file_name": file_name,
            "file_type": file_type,
            "file_size_bytes": file_size_bytes if file_size_bytes is not None else len(text.encode("utf-8")),
        }

    contact = _extract_contact_info(text)
    education = _extract_education(text)
    experience, total_years = _extract_experience(text)
    projects = _extract_projects(text)
    certifications = _extract_certifications(text)
    skills = extract_skills_with_provenance(text, source_type="RESUME")

    return {
        "ok": True,
        "status": "PARSED",
        "file_name": file_name,
        "file_type": file_type,
        "file_size_bytes": file_size_bytes if file_size_bytes is not None else len(text.encode("utf-8")),
        "extractor": extractor,
        "page_count": page_count,
        "is_scanned_pdf": False,
        "needs_ocr": False,
        "checksum": compute_sha256_checksum(text),
        "raw_text": text,
        "extracted_text_length": len(text),
        "contact": contact,
        "education": education,
        "experience": experience,
        "projects": projects,
        "certifications": certifications,
        "total_years_experience": total_years,
        "extracted_skills": skills,
        "section_detection": {
            "hasSummary": bool(re.search(r"\b(summary|profile|objective)\b", text, re.IGNORECASE)),
            "hasSkills": bool(re.search(r"\b(skills|technical skills|competencies)\b", text, re.IGNORECASE)),
            "hasExperience": bool(re.search(r"\b(experience|work history|employment|internship)\b", text, re.IGNORECASE)),
            "hasEducation": bool(re.search(r"\b(education|academics|university|b\.tech|bachelor|master)\b", text, re.IGNORECASE)),
            "hasProjects": bool(re.search(r"\b(projects|portfolio|personal projects)\b", text, re.IGNORECASE)),
        },
    }
