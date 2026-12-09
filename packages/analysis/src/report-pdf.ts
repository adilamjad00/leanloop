export interface ReportPdfSection {
  heading: string;
  lines: string[];
}

export interface ReportPdfInput {
  title: string;
  workspaceName: string;
  generatedAt: string;
  summary: { label: string; value: string }[];
  sections: ReportPdfSection[];
  footer?: string;
}

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 54;
const BODY_SIZE = 10;
const LINE_HEIGHT = 14;
const MAX_CHARS = 92;

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrap(text: string, maxChars = MAX_CHARS): string[] {
  if (text.length <= maxChars) return [text];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface Page {
  lines: { text: string; bold: boolean; size: number }[];
}

function paginate(input: ReportPdfInput): Page[] {
  const pages: Page[] = [];
  let page: Page = { lines: [] };
  let y = PAGE_HEIGHT - MARGIN;
  const push = (text: string, bold = false, size = BODY_SIZE) => {
    if (y - LINE_HEIGHT < MARGIN) {
      pages.push(page);
      page = { lines: [] };
      y = PAGE_HEIGHT - MARGIN;
    }
    page.lines.push({ text, bold, size });
    y -= LINE_HEIGHT;
  };

  for (const line of wrap(input.title)) push(line, true, 18);
  push(`Workspace: ${input.workspaceName}`);
  push(`Generated: ${input.generatedAt}`);
  push("");

  push("Executive summary", true, 13);
  for (const item of input.summary) push(`${item.label}: ${item.value}`);
  push("");

  for (const section of input.sections) {
    push(section.heading, true, 13);
    for (const line of section.lines) {
      if (line === "") {
        push("");
        continue;
      }
      for (const wrapped of wrap(line)) push(wrapped);
    }
    push("");
  }

  if (input.footer) {
    push("");
    for (const line of wrap(input.footer)) push(line);
  }

  pages.push(page);
  return pages;
}

function contentStream(page: Page): string {
  const parts: string[] = ["BT"];
  let y = PAGE_HEIGHT - MARGIN;
  for (const line of page.lines) {
    if (line.text) {
      parts.push(`/${line.bold ? "F2" : "F1"} ${line.size} Tf`);
      parts.push(`1 0 0 1 ${MARGIN} ${y} Tm`);
      parts.push(`(${escapePdfText(line.text)}) Tj`);
    }
    y -= LINE_HEIGHT;
  }
  parts.push("ET");
  return parts.join("\n");
}

/**
 * Render a small, valid PDF 1.4 report without any runtime dependency.
 * Text only, Helvetica, A4-letter page size.
 */
export function renderWasteReportPdf(input: ReportPdfInput): Uint8Array {
  const pages = paginate(input);
  const objects: string[] = [];

  const pageObjectIds = pages.map((_, index) => 3 + index * 2);
  const contentObjectIds = pages.map((_, index) => 4 + index * 2);

  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageObjectIds
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pages.length} >>`;
  objects[3 + pages.length * 2] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[4 + pages.length * 2] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
  const regularFontId = 3 + pages.length * 2;
  const boldFontId = 4 + pages.length * 2;

  pages.forEach((page, index) => {
    const pageId = pageObjectIds[index];
    const contentId = contentObjectIds[index];
    if (pageId === undefined || contentId === undefined) return;
    const stream = contentStream(page);
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      `/Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> >> ` +
      `/Contents ${contentId} 0 R >>`;
    objects[contentId] =
      `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`;
  });

  const header = "%PDF-1.4\n";
  let pdf = header;
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id += 1) {
    const body = objects[id];
    if (!body) continue;
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${body}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  const maxId = objects.length;
  pdf += `xref\n0 ${maxId}\n0000000000 65535 f \n`;
  for (let id = 1; id < maxId; id += 1) {
    pdf += `${String(offsets[id] ?? 0).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxId} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Uint8Array(Buffer.from(pdf, "latin1"));
}
