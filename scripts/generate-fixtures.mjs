import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const outputDirectory = path.join(process.cwd(), "tests", "fixtures");
await mkdir(outputDirectory, { recursive: true });

function renderPng({ lines, font, width = 900, height = 300, color = "#000000" }) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.fillStyle = color;
  context.font = font;
  lines.forEach((line, index) => {
    context.fillText(line, 40, 80 + index * 70);
  });
  return canvas.toBuffer("image/png");
}

const englishLines = ["Shobai reads this page.", "Numbers 42 and 3.14"];
const banglaLines = ["সবাই তথ্য পড়তে পারে", "নাম: Rahim Uddin 42"];

const englishPng = renderPng({
  lines: englishLines,
  font: "48px Arial",
  height: 240,
});
const banglaPng = renderPng({
  lines: banglaLines,
  font: "48px 'Nirmala UI'",
  height: 240,
});
const englishJpegCanvas = createCanvas(900, 240);
const englishJpegContext = englishJpegCanvas.getContext("2d");
englishJpegContext.fillStyle = "#ffffff";
englishJpegContext.fillRect(0, 0, 900, 240);
englishJpegContext.fillStyle = "#000000";
englishJpegContext.font = "48px Arial";
englishLines.forEach((line, index) => {
  englishJpegContext.fillText(line, 40, 80 + index * 70);
});
const englishJpeg = englishJpegCanvas.toBuffer("image/jpeg", 90);

await writeFile(path.join(outputDirectory, "english.png"), englishPng);
await writeFile(path.join(outputDirectory, "bangla.png"), banglaPng);
await writeFile(path.join(outputDirectory, "english.jpg"), englishJpeg);

const textPdf = await PDFDocument.create();
const font = await textPdf.embedFont(StandardFonts.Helvetica);
const pageOne = textPdf.addPage([595, 842]);
pageOne.drawText("Shobai extraction test page one.", {
  x: 50,
  y: 780,
  size: 16,
  font,
  color: rgb(0, 0, 0),
});
pageOne.drawText("A second line with numbers 42 and 3.14.", {
  x: 50,
  y: 745,
  size: 14,
  font,
});
const pageTwo = textPdf.addPage([595, 842]);
pageTwo.drawText("Page two has a different sentence.", {
  x: 50,
  y: 780,
  size: 16,
  font,
});
await writeFile(path.join(outputDirectory, "text.pdf"), await textPdf.save());

const scannedPdf = await PDFDocument.create();
const scannedPage = scannedPdf.addPage([595, 842]);
const embeddedPng = await scannedPdf.embedPng(englishPng);
scannedPage.drawImage(embeddedPng, {
  x: 45,
  y: 540,
  width: 500,
  height: 133,
});
await writeFile(
  path.join(outputDirectory, "scanned.pdf"),
  await scannedPdf.save(),
);

const blankCanvas = createCanvas(900, 240);
const blankContext = blankCanvas.getContext("2d");
blankContext.fillStyle = "#ffffff";
blankContext.fillRect(0, 0, 900, 240);
const blankPng = blankCanvas.toBuffer("image/png");
const blankScanPdf = await PDFDocument.create();
const blankScanPage = blankScanPdf.addPage([595, 842]);
const embeddedBlank = await blankScanPdf.embedPng(blankPng);
blankScanPage.drawImage(embeddedBlank, {
  x: 45,
  y: 540,
  width: 500,
  height: 133,
});
await writeFile(
  path.join(outputDirectory, "blank-scan.pdf"),
  await blankScanPdf.save(),
);

const realScanJpeg = await readFile(
  path.join(outputDirectory, "real-english-page.jpg"),
);
const realScanPdf = await PDFDocument.create();
const realScanPage = realScanPdf.addPage([612, 845]);
const embeddedRealScan = await realScanPdf.embedJpg(realScanJpeg);
realScanPage.drawImage(embeddedRealScan, {
  x: 0,
  y: 0,
  width: 612,
  height: 845,
});
await writeFile(
  path.join(outputDirectory, "real-english-scan.pdf"),
  await realScanPdf.save(),
);

const manyPagesPdf = await PDFDocument.create();
const manyFont = await manyPagesPdf.embedFont(StandardFonts.Helvetica);
for (let index = 1; index <= 51; index += 1) {
  const page = manyPagesPdf.addPage([595, 842]);
  page.drawText(`Page ${index}`, {
    x: 50,
    y: 780,
    size: 14,
    font: manyFont,
  });
}
await writeFile(
  path.join(outputDirectory, "many-pages.pdf"),
  await manyPagesPdf.save(),
);

const partialPdf = await PDFDocument.create();
const partialFont = await partialPdf.embedFont(StandardFonts.Helvetica);
const partialTextPage = partialPdf.addPage([595, 842]);
partialTextPage.drawText("This page has selectable text.", {
  x: 50,
  y: 780,
  size: 16,
  font: partialFont,
});
partialPdf.addPage([595, 842]);
await writeFile(
  path.join(outputDirectory, "partial.pdf"),
  await partialPdf.save(),
);

await writeFile(
  path.join(outputDirectory, "corrupt.pdf"),
  "%PDF-1.7\nThis is not a complete PDF file.\n",
);

// A structurally valid PDF with a Standard security handler. The random
// owner/user values make every password attempt fail, so PDF.js raises its
// PasswordException before extracting any content.
function buildEncryptedPdf() {
  const randomHex = (length) =>
    Array.from({ length }, () =>
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, "0"),
    ).join("");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>",
    "<< /Length 0 >>\nstream\n\nendstream",
    `<< /Filter /Standard /V 1 /R 2 /O <${randomHex(32)}> /U <${randomHex(
      32,
    )}> /P -4 >>`,
  ];

  let pdf = "%PDF-1.7\n";
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Encrypt 5 0 R /ID [<${randomHex(
    16,
  )}><${randomHex(16)}>] >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return pdf;
}

await writeFile(
  path.join(outputDirectory, "encrypted.pdf"),
  buildEncryptedPdf(),
);

console.log(`Fixtures written to ${outputDirectory}`);
