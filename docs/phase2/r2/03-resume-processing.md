# R2 Resume Processing Engine

## 1. Implementation (`apps/api/app/r2/resume_processor.py`)

- **Supported Formats:** `.pdf`, `.docx`, `.txt`.
- **Validation & Guards:**
  - Extension & MIME type check; rejects unsupported formats (`UNSUPPORTED`).
  - Maximum upload size: **5 MB** (`5 * 1024 * 1024` bytes), returning HTTP `413` if exceeded.
  - Empty file / near-empty content guard returning status `EMPTY`.
  - Binary magic-byte & parser exception handling returning `CORRUPTED` for malformed archives or broken PDFs.
- **Libraries Used:**
  - `pymupdf` (`fitz`) for multi-page PDF text extraction.
  - `python-docx` (`docx.Document`) + OOXML paragraph/table fallback for `.docx` resumes.
  - UTF-8 / Latin-1 safe decoding for `.txt` or pasted resume text.
- **Scanned PDF Detection:**
  - When a multi-byte PDF yields `< 30` alphanumeric characters across its pages while containing embedded raster images or zero extractable text, the processor sets `status = "NEEDS_OCR"`, `is_scanned_pdf = True`, and `needs_ocr = True` without inventing content.
- **Duplicate Upload Detection:**
  - Computes SHA-256 over normalized file content (`checksum`) and checks `r2_resume_extractions` (`is_duplicate` flag) to avoid redundant reprocessing.
- **Section Extraction:**
  - Extracts structured lists for `education`, `experience`, `projects`, `total_years_experience`, and normalized `extracted_skills` with line-level provenance.

## 2. Mermaid Resume Processing Workflow

```mermaid
flowchart TD
    A["Upload File or Paste Text\n(POST /api/r2/resume/parse)"] --> B{"Size <= 5 MB &\nExtension in PDF/DOCX/TXT?"}
    B -- No --> E1["Reject: 400 UNSUPPORTED or 413 Too Large"]
    B -- Yes --> C{"Check Empty Bytes\nor Corrupted Header"}
    C -- Empty --> E2["Return EMPTY Status"]
    C -- Corrupt --> E3["Return CORRUPTED Status"]
    C -- Valid --> D{"Extract Text by Format"}
    D --> D1["PDF -> PyMuPDF (fitz)"]
    D --> D2["DOCX -> python-docx + XML"]
    D --> D3["TXT / Raw -> UTF-8 Decode"]
    D1 --> F{"Text Length >= 30 chars?"}
    F -- "No (Scanned Image PDF)" --> E4["Return NEEDS_OCR State\n(Do Not Fabricate Content)"]
    F -- Yes --> G["Compute SHA-256 Checksum &\nCheck Duplicate Upload"]
    D2 --> G
    D3 --> G
    G --> H["Parse Education, Experience, Projects &\nExtract Canonical R2 Skills"]
    H --> I["Store Extraction Record &\nShow Skills to Learner for Review"]
```
