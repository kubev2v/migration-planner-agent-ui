import { captureChartSourcesForBulkExport } from "./captureChartElement.js";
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
}

export type HtmlReportSection = {
  title?: string;
  images: HtmlReportImage[];
};

export type HtmlChartDocumentGroup = {
  title: string;
  charts: ChartCaptureSource[];
};

export function buildHtmlReport(
  documentTitle: string,
  sections: HtmlReportSection[],
  generatedAt = new Date(),
): string {
  const body = sections
    .map((section) => {
      const heading = section.title
        ? `<h2>${escapeHtml(section.title)}</h2>`
        : "";
      const charts = section.images
        .map(
          (image) => `
      <h3>${escapeHtml(image.name)}</h3>
      <img src="${image.dataUrl}" alt="${escapeHtml(image.name)}" />`,
        )
        .join("\n");
      return `<section>${heading}${charts}</section>`;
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
    h2 {
      font-size: 20px;
      margin: 32px 0 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid #d2d2d2;
    }
    section > h2:first-child { margin-top: 16px; }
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
  ${body}
</body>
</html>
`;
}

async function captureHtmlReportSections(
  groups: HtmlChartDocumentGroup[],
): Promise<HtmlReportSection[]> {
  const flatCharts = groups.flatMap((group) => group.charts);
  const canvases = await captureChartSourcesForBulkExport(flatCharts);
  const sections: HtmlReportSection[] = [];
  let chartIndex = 0;
  for (const group of groups) {
    const images: HtmlReportImage[] = [];
    for (const chart of group.charts) {
      const canvas = canvases[chartIndex];
      chartIndex += 1;
      if (!canvas) {
        continue;
      }
      try {
        images.push({
          name: chart.title,
          dataUrl: canvas.toDataURL("image/png"),
        });
      } finally {
        releaseCanvas(canvas);
      }
    }
    if (images.length > 0) {
      sections.push({
        title: group.title || undefined,
        images,
      });
    }
  }
  return sections;
}

export async function buildHtmlFromChartGroups(
  groups: HtmlChartDocumentGroup[],
  documentTitle: string,
): Promise<Blob> {
  const sections = await captureHtmlReportSections(groups);
  if (sections.length === 0) {
    throw new Error("No chart sections could be captured for HTML export.");
  }
  return new Blob([buildHtmlReport(documentTitle, sections)], {
    type: "text/html;charset=utf-8",
  });
}

export async function buildHtmlFromCharts(
  charts: ChartCaptureSource[],
  documentTitle: string,
): Promise<Blob> {
  const groups: HtmlChartDocumentGroup[] =
    charts.length > 0 ? [{ title: "", charts }] : [];
  return buildHtmlFromChartGroups(groups, documentTitle);
}
