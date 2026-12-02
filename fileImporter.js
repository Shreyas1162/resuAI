/* ==========================================
   ResuAI Local File & Document Importer
   Supports PDF, DOCX, DOC, RTF, TXT, MD, HTML, JSON
   ========================================== */

class ResumeFileImporter {
    static MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB safety limit

    static getExtension(filename = "") {
        const idx = filename.lastIndexOf(".");
        return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : "";
    }

    static formatFileSize(bytes) {
        if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    static async extractFromFile(file) {
        if (!file) throw new Error("No file selected.");
        if (file.size > this.MAX_FILE_SIZE_BYTES) {
            throw new Error(`File is too large (${this.formatFileSize(file.size)}). Maximum supported size is 15 MB.`);
        }

        const ext = this.getExtension(file.name);
        const mime = (file.type || "").toLowerCase();

        if (ext === "json" || mime === "application/json") {
            return await this.extractJSON(file);
        }
        if (ext === "pdf" || mime === "application/pdf") {
            return await this.extractPDF(file);
        }
        if (ext === "docx" || mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            return await this.extractDOCX(file);
        }
        if (ext === "doc" || mime === "application/msword") {
            return await this.extractLegacyDOC(file);
        }
        if (ext === "rtf" || mime === "application/rtf" || mime === "text/rtf") {
            return await this.extractRTF(file);
        }
        if (ext === "html" || ext === "htm" || mime === "text/html") {
            return await this.extractHTML(file);
        }
        if (["txt", "md", "markdown", "csv", "text", "log"].includes(ext) || mime.startsWith("text/")) {
            return await this.extractPlainText(file, ext);
        }

        // Unknown extension: attempt UTF-8 text read if mostly printable
        const fallbackText = await file.text();
        const printableRatio = this.computePrintableRatio(fallbackText);
        if (printableRatio > 0.85 && fallbackText.trim().length > 20) {
            return {
                kind: "text",
                format: (ext || "TEXT").toUpperCase(),
                text: fallbackText.trim(),
                meta: "Plain text"
            };
        }

        throw new Error(`Unsupported file type ".${ext || "unknown"}". Please upload PDF, DOCX, DOC, RTF, TXT, MD, HTML, or JSON.`);
    }

    static computePrintableRatio(str) {
        if (!str) return 0;
        const sample = str.slice(0, 2000);
        let printable = 0;
        for (let i = 0; i < sample.length; i++) {
            const code = sample.charCodeAt(i);
            if (code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 126) || code >= 160) {
                printable++;
            }
        }
        return printable / sample.length;
    }

    static async extractPlainText(file, ext) {
        let text = await file.text();
        if (ext === "md" || ext === "markdown") {
            text = text
                .replace(/^#{1,6}\s+/gm, "")
                .replace(/\*\*([^*]+)\*\*/g, "$1")
                .replace(/__([^_]+)__/g, "$1")
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");
        }
        const cleaned = text.replace(/\r\n/g, "\n").trim();
        if (!cleaned) throw new Error("The selected text file is empty.");
        return {
            kind: "text",
            format: (ext || "TXT").toUpperCase(),
            text: cleaned,
            meta: `${cleaned.split(/\s+/).filter(Boolean).length} words`
        };
    }

    static async extractHTML(file) {
        const html = await file.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");
        doc.querySelectorAll("script, style, noscript").forEach(el => el.remove());

        // Insert newlines around block elements so resume lines stay intact
        doc.querySelectorAll("p, div, li, h1, h2, h3, h4, h5, h6, br, tr").forEach(el => {
            if (el.tagName === "BR") {
                el.replaceWith("\n");
            } else {
                el.prepend("\n");
            }
        });

        const text = (doc.body?.textContent || "")
            .replace(/[ \t]+/g, " ")
            .replace(/\n\s*\n+/g, "\n")
            .trim();

        if (!text) throw new Error("No readable text found in this HTML file.");
        return {
            kind: "text",
            format: "HTML",
            text,
            meta: `${text.split(/\s+/).filter(Boolean).length} words`
        };
    }

    static async extractJSON(file) {
        const raw = await file.text();
        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch {
            throw new Error("Invalid JSON file — could not parse JSON syntax.");
        }

        // Check if it is a ResuAI structured resume JSON
        if (parsed && typeof parsed === "object" && (parsed.personal || parsed.experience || parsed.skills)) {
            const normalized = {
                personal: {
                    fullName: parsed.personal?.fullName || "",
                    jobTitle: parsed.personal?.jobTitle || "",
                    email: parsed.personal?.email || "",
                    phone: parsed.personal?.phone || "",
                    location: parsed.personal?.location || "",
                    linkedin: parsed.personal?.linkedin || "",
                    website: parsed.personal?.website || ""
                },
                summary: parsed.summary || "",
                experience: Array.isArray(parsed.experience) ? parsed.experience : [],
                education: Array.isArray(parsed.education) ? parsed.education : [],
                skills: {
                    tech: parsed.skills?.tech || "",
                    tools: parsed.skills?.tools || "",
                    soft: parsed.skills?.soft || ""
                },
                projects: Array.isArray(parsed.projects) ? parsed.projects : [],
                certifications: parsed.certifications || ""
            };

            const previewLines = [
                normalized.personal.fullName,
                normalized.personal.jobTitle,
                [normalized.personal.email, normalized.personal.phone, normalized.personal.location].filter(Boolean).join(" | "),
                normalized.summary ? `\nSUMMARY\n${normalized.summary}` : "",
                normalized.experience.length
                    ? `\nEXPERIENCE\n${normalized.experience.map(e => `${e.role || ""} — ${e.company || ""} (${e.startDate || ""} - ${e.endDate || ""})\n${(e.bullets || []).map(b => `• ${b}`).join("\n")}`).join("\n\n")}`
                    : "",
                normalized.skills.tech ? `\nSKILLS\n${[normalized.skills.tech, normalized.skills.tools, normalized.skills.soft].filter(Boolean).join(", ")}` : ""
            ].filter(Boolean).join("\n");

            return {
                kind: "structured",
                format: "JSON",
                data: normalized,
                text: previewLines,
                meta: "Structured ResuAI JSON"
            };
        }

        // Generic JSON object -> flatten string values
        const strings = [];
        const walk = (node) => {
            if (typeof node === "string" && node.trim()) strings.push(node.trim());
            else if (Array.isArray(node)) node.forEach(walk);
            else if (node && typeof node === "object") Object.values(node).forEach(walk);
        };
        walk(parsed);
        const text = strings.join("\n").trim();
        if (!text) throw new Error("JSON file did not contain extractable resume text.");
        return {
            kind: "text",
            format: "JSON",
            text,
            meta: `${strings.length} text fields`
        };
    }

    static async extractPDF(file) {
        const buffer = await file.arrayBuffer();

        if (typeof window.pdfjsLib !== "undefined") {
            if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
            }

            const loadingTask = window.pdfjsLib.getDocument({ data: buffer });
            const pdf = await loadingTask.promise;
            const pageTexts = [];

            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                const lines = this.reconstructPDFLines(textContent.items || []);
                if (lines.trim()) pageTexts.push(lines);
            }

            const fullText = pageTexts.join("\n\n").trim();
            if (!fullText) {
                throw new Error(
                    "No selectable text found in this PDF (it may be a scanned image PDF). Try exporting as text-based PDF, DOCX, or paste the text directly."
                );
            }

            return {
                kind: "text",
                format: "PDF",
                text: fullText,
                meta: `${pdf.numPages} page${pdf.numPages !== 1 ? "s" : ""} · ${fullText.split(/\s+/).filter(Boolean).length} words`
            };
        }

        // Offline fallback if pdf.js CDN could not load
        const rawLatin = new TextDecoder("latin1").decode(buffer);
        const matches = [...rawLatin.matchAll(/\(([^()\\]{2,200})\)\s*Tj/g)].map(m => m[1]);
        const fallback = matches.join(" ").replace(/\s+/g, " ").trim();
        if (fallback.length > 40) {
            return {
                kind: "text",
                format: "PDF",
                text: fallback,
                meta: "Basic offline PDF scan"
            };
        }

        throw new Error("PDF parser library (PDF.js) is not loaded. Check your internet connection or upload a DOCX / TXT / RTF version.");
    }

    static reconstructPDFLines(items) {
        if (!items.length) return "";
        // Group text items by rounded Y coordinate so lines and bullets stay intact
        const rows = [];
        const Y_TOLERANCE = 3.5;

        for (const item of items) {
            const str = item.str;
            if (!str || !str.trim()) {
                if (item.hasEOL && rows.length) {
                    rows[rows.length - 1].hasEOL = true;
                }
                continue;
            }
            const x = item.transform ? item.transform[4] : 0;
            const y = item.transform ? item.transform[5] : 0;

            let row = rows.find(r => Math.abs(r.y - y) <= Y_TOLERANCE);
            if (!row) {
                row = { y, chunks: [] };
                rows.push(row);
            }
            row.chunks.push({ x, str });
        }

        // Sort top-to-bottom (higher Y first in PDF coordinate space)
        rows.sort((a, b) => b.y - a.y);

        return rows
            .map(row => {
                row.chunks.sort((a, b) => a.x - b.x);
                return row.chunks.map(c => c.str).join(" ").replace(/\s+/g, " ").trim();
            })
            .filter(Boolean)
            .join("\n");
    }

    static async extractDOCX(file) {
        const buffer = await file.arrayBuffer();

        if (typeof window.mammoth !== "undefined") {
            const result = await window.mammoth.extractRawText({ arrayBuffer: buffer });
            const text = (result.value || "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
            if (!text) {
                throw new Error("No readable text found inside this DOCX file.");
            }
            return {
                kind: "text",
                format: "DOCX",
                text,
                meta: `${text.split(/\s+/).filter(Boolean).length} words`
            };
        }

        // Pure-JS ZIP + XML fallback using browser DecompressionStream
        const xmlText = await this.extractDocxXmlFallback(buffer);
        if (xmlText) {
            const doc = new DOMParser().parseFromString(xmlText, "application/xml");
            const paragraphs = Array.from(doc.getElementsByTagNameNS("*", "p"));
            const lines = paragraphs
                .map(p => Array.from(p.getElementsByTagNameNS("*", "t")).map(t => t.textContent).join(""))
                .map(l => l.trim())
                .filter(Boolean);
            const text = lines.join("\n").trim();
            if (text) {
                return {
                    kind: "text",
                    format: "DOCX",
                    text,
                    meta: `${text.split(/\s+/).filter(Boolean).length} words`
                };
            }
        }

        throw new Error("Could not extract text from DOCX file.");
    }

    static async extractDocxXmlFallback(buffer) {
        if (typeof DecompressionStream === "undefined") return null;
        const bytes = new Uint8Array(buffer);
        const view = new DataView(buffer);
        let offset = 0;

        while (offset + 30 < bytes.length) {
            // Local file header signature: 0x04034b50
            if (view.getUint32(offset, true) !== 0x04034b50) break;
            const compression = view.getUint16(offset + 8, true);
            const compSize = view.getUint32(offset + 18, true);
            const nameLen = view.getUint16(offset + 26, true);
            const extraLen = view.getUint16(offset + 28, true);
            const nameStart = offset + 30;
            const fileName = new TextDecoder("utf-8").decode(bytes.slice(nameStart, nameStart + nameLen));
            const dataStart = nameStart + nameLen + extraLen;
            const dataEnd = dataStart + compSize;

            if (fileName === "word/document.xml" && compSize > 0 && dataEnd <= bytes.length) {
                const payload = bytes.slice(dataStart, dataEnd);
                if (compression === 0) {
                    return new TextDecoder("utf-8").decode(payload);
                }
                if (compression === 8) {
                    const ds = new DecompressionStream("deflate-raw");
                    const writer = ds.writable.getWriter();
                    writer.write(payload);
                    writer.close();
                    const decompressed = await new Response(ds.readable).arrayBuffer();
                    return new TextDecoder("utf-8").decode(decompressed);
                }
            }

            if (compSize === 0) break;
            offset = dataEnd;
        }
        return null;
    }

    static async extractLegacyDOC(file) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        // Try extracting UTF-16LE readable segments common in Word 97-2003 .doc files
        const utf16Runs = [];
        let current = "";
        for (let i = 0; i + 1 < bytes.length; i += 2) {
            const code = bytes[i] | (bytes[i + 1] << 8);
            if (code === 13 || code === 10 || code === 9 || (code >= 32 && code <= 126)) {
                current += code === 13 ? "\n" : String.fromCharCode(code);
            } else {
                if (current.trim().length >= 8) utf16Runs.push(current.trim());
                current = "";
            }
        }
        if (current.trim().length >= 8) utf16Runs.push(current.trim());

        // Also scan ASCII runs
        const asciiRaw = new TextDecoder("latin1").decode(bytes);
        const asciiRuns = (asciiRaw.match(/[A-Za-z0-9@.,;:'"!?()\-+/*•\s]{12,}/g) || [])
            .map(s => s.trim())
            .filter(s => /[a-zA-Z]{3,}/.test(s));

        const bestText = (utf16Runs.join("\n").length >= asciiRuns.join("\n").length ? utf16Runs : asciiRuns)
            .join("\n")
            .replace(/\r\n/g, "\n")
            .replace(/\n{3,}/g, "\n\n")
            .trim();

        if (bestText.length < 30) {
            throw new Error("Could not extract clean text from this legacy .doc binary. Please save as .docx or .pdf and re-upload.");
        }

        return {
            kind: "text",
            format: "DOC",
            text: bestText,
            meta: `${bestText.split(/\s+/).filter(Boolean).length} words`
        };
    }

    static async extractRTF(file) {
        const raw = await file.text();
        let text = raw
            .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|object)[^}]*\}/gi, "")
            .replace(/\\par[d]?/gi, "\n")
            .replace(/\\line/gi, "\n")
            .replace(/\\tab/gi, "\t")
            .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/\\u(-?\d+)\??/g, (_, num) => String.fromCharCode(parseInt(num, 10) & 0xffff))
            .replace(/\\[a-zA-Z]+-?\d* ?/g, "")
            .replace(/[{}]/g, "")
            .replace(/\r\n/g, "\n")
            .replace(/\n{3,}/g, "\n\n")
            .trim();

        if (!text) throw new Error("No readable text found in this RTF file.");
        return {
            kind: "text",
            format: "RTF",
            text,
            meta: `${text.split(/\s+/).filter(Boolean).length} words`
        };
    }

    static buildLLMParsePrompt(rawText) {
        const clipped = rawText.slice(0, 14000);
        return `Parse the following extracted resume document text into a clean, accurate JSON object matching this exact schema:
{
  "personal": {
    "fullName": "",
    "jobTitle": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "website": ""
  },
  "summary": "",
  "experience": [
    {
      "id": "exp_1",
      "role": "",
      "company": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "bullets": ["..."]
    }
  ],
  "education": [
    {
      "id": "edu_1",
      "degree": "",
      "institution": "",
      "location": "",
      "endDate": "",
      "details": ""
    }
  ],
  "skills": {
    "tech": "comma-separated technical skills",
    "tools": "comma-separated frameworks and tools",
    "soft": "comma-separated soft skills"
  },
  "projects": [
    {
      "id": "proj_1",
      "name": "",
      "tech": "",
      "description": ""
    }
  ],
  "certifications": "comma-separated certifications if any, else empty string"
}

Preserve exact facts, metrics, dates, and bullet points from the resume without inventing anything. Return ONLY valid JSON with no markdown fences.

RESUME TEXT:
${clipped}`;
    }
}
