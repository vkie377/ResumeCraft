export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ExtractionResult {
  text: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  fileSizeBytes: number;
  pageCount?: number;
  wordCount: number;
  likelyScannedPdf: boolean;
  warnings: string[];
}

function hasPdfSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // "%PDF-"
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function hasZipSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  // "PK\x03\x04" or empty/spanned zip headers
  return bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05);
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<{ text: string; pageCount: number }> {
  const [pdfjs, workerModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (pdfjs.GlobalWorkerOptions && workerModule.default) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    useWorkerFetch: false,
  });

  const pdf = await loadingTask.promise;
  try {
  const pageCount = pdf.numPages;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;
    let lastXEnd: number | null = null;

    for (const rawItem of content.items) {
      if (!('str' in rawItem) || typeof rawItem.str !== 'string') continue;
      const str = rawItem.str;
      const transform = Array.isArray(rawItem.transform) ? rawItem.transform : [1, 0, 0, 1, 0, 0];
      const x = typeof transform[4] === 'number' ? transform[4] : 0;
      const y = typeof transform[5] === 'number' ? transform[5] : 0;
      const width = 'width' in rawItem && typeof rawItem.width === 'number' ? rawItem.width : 0;
      const hasEOL = 'hasEOL' in rawItem && Boolean(rawItem.hasEOL);

      if (lastY !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = '';
        lastXEnd = null;
      }

      if (currentLine && str && lastXEnd !== null && x - lastXEnd > 2 && !currentLine.endsWith(' ') && !str.startsWith(' ')) {
        currentLine += ' ';
      }

      currentLine += str;
      lastY = y;
      lastXEnd = x + width;

      if (hasEOL) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = '';
        lastXEnd = null;
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }
    pageTexts.push(lines.join('\n'));
  }

  return { text: pageTexts.join('\n\n').trim(), pageCount };
  } finally {
    await loadingTask.destroy();
  }
}

async function extractDocxText(arrayBuffer: ArrayBuffer): Promise<{ text: string; warnings: string[] }> {
  const mammothMod = await import('mammoth/mammoth.browser');
  const extractFn = mammothMod.extractRawText ?? mammothMod.default?.extractRawText;
  if (typeof extractFn !== 'function') {
    throw new Error('DOCX extractor could not be initialized in this browser.');
  }
  const result = await extractFn({ arrayBuffer });
  const warnings = (result.messages ?? [])
    .filter((m) => m.type === 'warning' || m.type === 'error')
    .slice(0, 3)
    .map((m) => m.message);
  return {
    text: (result.value ?? '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
    warnings,
  };
}

export async function extractResumeFile(file: File): Promise<ExtractionResult> {
  if (!file) {
    throw new Error('No file was selected.');
  }

  const lowerName = file.name.toLowerCase();
  const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
  const isDocx =
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (lowerName.endsWith('.doc')) {
    throw new Error(
      'Legacy .doc files are not supported. Save the document as .docx or .pdf, or paste the text directly.',
    );
  }

  if (!isPdf && !isDocx) {
    throw new Error('Unsupported file format. Please upload a PDF (.pdf) or Word (.docx) file, or paste your text.');
  }

  if (file.size === 0) {
    throw new Error('This file is empty (0 bytes). Please choose a valid resume document.');
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`This file is ${sizeMb} MB, which exceeds the 10 MB upload limit.`);
  }

  const buffer = await file.arrayBuffer();
  const headerBytes = new Uint8Array(buffer.slice(0, 8));

  if (isPdf) {
    if (!hasPdfSignature(headerBytes)) {
      throw new Error('The selected file does not appear to be a valid PDF document.');
    }
    try {
      const { text, pageCount } = await extractPdfText(buffer);
      const wordCount = countWords(text);
      const likelyScannedPdf = pageCount > 0 && wordCount < Math.max(18, pageCount * 12);
      const warnings: string[] = [];

      if (likelyScannedPdf) {
        warnings.push(
          'Very little selectable text was found in this PDF. It may be a scanned or image-based document. Optical character recognition (OCR) is not supported yet—please paste the resume text manually or upload a text-based PDF/DOCX.',
        );
      }

      if (wordCount === 0 && !likelyScannedPdf) {
        throw new Error('No readable text could be extracted from this PDF.');
      }

      return {
        text,
        fileName: file.name,
        fileType: 'pdf',
        fileSizeBytes: file.size,
        pageCount,
        wordCount,
        likelyScannedPdf,
        warnings,
      };
    } catch (err) {
      if (err instanceof Error && /password/i.test(err.message)) {
        throw new Error('This PDF is password-protected. Unlock it first or paste the resume text directly.');
      }
      if (err instanceof Error && err.message.startsWith('No readable text')) {
        throw err;
      }
      throw new Error('Could not read this PDF file. It may be corrupted or use unsupported encoding.');
    }
  }

  if (!hasZipSignature(headerBytes)) {
    throw new Error('The selected file does not appear to be a valid .docx Word document.');
  }

  try {
    const { text, warnings } = await extractDocxText(buffer);
    const wordCount = countWords(text);
    if (wordCount === 0) {
      throw new Error('No readable text was found inside this DOCX file.');
    }
    return {
      text,
      fileName: file.name,
      fileType: 'docx',
      fileSizeBytes: file.size,
      wordCount,
      likelyScannedPdf: false,
      warnings,
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('No readable text')) {
      throw err;
    }
    throw new Error('Could not parse this DOCX document. Try re-saving it or pasting your resume text.');
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
