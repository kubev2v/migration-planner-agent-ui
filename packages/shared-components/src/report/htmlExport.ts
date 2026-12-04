import { type ChartCaptureSource, releaseCanvas } from "./chartExport.js";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface HtmlReportImage {
  name: string;
  dataUrl: string;
  pdfSection?: string;
}

export function buildHtmlReport(
  documentTitle: string,
  images: HtmlReportImage[],
  generatedAt = new Date(),
): string {
  let lastSection: string | undefined;
  const sections = images
    .map((image) => {
      const sectionHeading =
        image.pdfSection && image.pdfSection !== lastSection
          ? (() => {
              lastSection = image.pdfSection;
              return `<h2 class="report-section">${escapeHtml(image.pdfSection)}</h2>`;
            })()
          : "";
      return `${sectionHeading}
    <section>
      <h3>${escapeHtml(image.name)}</h3>
      <img src="${image.dataUrl}" alt="${escapeHtml(image.name)}" />
    </section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(documentTitle)}</title>
  <style>
    body {
      font-family: RedHatText, Helvetica, Arial, sans-serif;
      margin: 32px auto;
      max-width: 1100px;
      background: #fff;
      color: #151515;
    }
    h1 { font-size: 28px; margin-bottom: 8px; }
    h2 { font-size: 18px; margin: 32px 0 12px; }
    h2.report-section {
      font-size: 22px;
      margin: 48px 0 24px;
      border-bottom: 1px solid #d2d2d2;
      padding-bottom: 8px;
    }
    h3 { font-size: 16px; margin: 24px 0 12px; }
    .meta { color: #6a6e73; margin-bottom: 24px; }
    img {
      width: 100%;
      height: auto;
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(documentTitle)}</h1>
  <p class="meta">Generated ${escapeHtml(generatedAt.toLocaleString())}</p>
  ${sections}
</body>
</html>
`;
}

export async function buildHtmlFromCharts(
  charts: ChartCaptureSource[],
  documentTitle: string,
): Promise<Blob> {
  const images: HtmlReportImage[] = [];
  for (const chart of charts) {
    const canvas = await chart.capture();
    try {
      images.push({
        name: chart.title,
        dataUrl: canvas.toDataURL("image/png"),
        pdfSection: chart.pdfSection,
      });
    } finally {
      releaseCanvas(canvas);
    }
  }

  return new Blob([buildHtmlReport(documentTitle, images)], {
    type: "text/html;charset=utf-8",
  });
}
