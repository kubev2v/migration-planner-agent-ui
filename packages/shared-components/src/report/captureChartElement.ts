import {
  t_color_gray_20,
  t_color_white,
  t_global_text_color_regular,
} from "@patternfly/react-tokens";
import html2canvas from "html2canvas-pro";
import {
  applyLightThemeToDocument,
  CHART_EXPORT_CAPTURING_ATTR,
  CHART_EXPORT_SCROLL_ATTR,
  type ChartCaptureSource,
  shouldIgnoreChartExportElement,
  waitForChartExportPaint,
} from "./chartExport.js";

let chartCaptureChain: Promise<void> = Promise.resolve();

/** html2canvas + hidden-tab reveal must not overlap across charts. */
export async function runExclusiveChartCapture<T>(
  work: () => Promise<T>,
): Promise<T> {
  let release!: () => void;
  const slot = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = chartCaptureChain;
  chartCaptureChain = previous.then(() => slot);
  await previous;
  try {
    return await work();
  } finally {
    release();
  }
}

/** Default scale for bulk exports; single-chart PNG uses a higher scale. */
const CHART_CAPTURE_SCALE_DEFAULT = 1;
const EXPORT_FONT_FAMILY = "RedHatText, Overpass, Helvetica, Arial, sans-serif";

export type CaptureChartElementOptions = {
  /** Higher scale sharpens text in PNG exports; keep at 1 for bulk PDF/zip. */
  scale?: number;
};
const HIDDEN_LAYOUT_STYLE_KEYS = [
  "display",
  "position",
  "left",
  "top",
  "width",
  "maxHeight",
  "overflow",
  "zIndex",
] as const;

type HiddenLayoutStyleKey = (typeof HIDDEN_LAYOUT_STYLE_KEYS)[number];

type HiddenAncestorSnapshot = {
  node: HTMLElement;
  hidden: HTMLElement["hidden"];
  styles: Record<HiddenLayoutStyleKey, string>;
};

function isDisplayNone(node: HTMLElement): boolean {
  return window.getComputedStyle(node).display === "none";
}

/**
 * Tab panels stay mounted with `hidden` / `display:none` when another tab is
 * active. html2canvas then measures a 0×0 box. Reveal those ancestors off-screen
 * for the duration of the capture, then restore.
 */
export function revealHiddenChartAncestors(element: HTMLElement): () => void {
  const saved: HiddenAncestorSnapshot[] = [];
  let node: HTMLElement | null = element;

  while (node && node !== document.documentElement) {
    if (node.hidden || isDisplayNone(node)) {
      saved.push({
        node,
        hidden: node.hidden,
        styles: {
          display: node.style.display,
          position: node.style.position,
          left: node.style.left,
          top: node.style.top,
          width: node.style.width,
          maxHeight: node.style.maxHeight,
          overflow: node.style.overflow,
          zIndex: node.style.zIndex,
        },
      });
    }
    node = node.parentElement;
  }

  if (saved.length === 0) {
    return () => undefined;
  }

  const outermost = saved[saved.length - 1].node;
  const parentWidth = outermost.parentElement?.clientWidth ?? 0;
  const layoutWidth =
    parentWidth || document.documentElement.clientWidth || 1024;

  for (const entry of saved) {
    entry.node.hidden = false;
    entry.node.style.display = "block";
    entry.node.style.position = "fixed";
    entry.node.style.left = "-10000px";
    entry.node.style.top = "0";
    entry.node.style.width = `${layoutWidth}px`;
    entry.node.style.height = "auto";
    entry.node.style.minHeight = "0";
    entry.node.style.maxHeight = "none";
    entry.node.style.overflow = "visible";
    entry.node.style.zIndex = "-1";
  }

  return () => {
    for (const entry of saved) {
      entry.node.hidden = entry.hidden;
      for (const key of HIDDEN_LAYOUT_STYLE_KEYS) {
        entry.node.style[key] = entry.styles[key];
      }
    }
  };
}

const PADDED_CAPTURE_SELECTOR =
  ".pf-v6-c-card__title, .pf-v6-c-card__header, .pf-v6-c-card__body";
const CARD_CAPTURE_SELECTOR = ".pf-v6-c-card";
const TRANSPARENT_FILLS = new Set(["", "transparent", "rgba(0, 0, 0, 0)"]);
/** PatternFly light-theme chrome. html2canvas inlines live computed SVG styles. */
const LIGHT_EXPORT_BACKGROUND = t_color_white.value;
const LIGHT_EXPORT_BORDER = t_color_gray_20.value;
const LIGHT_EXPORT_TEXT = t_global_text_color_regular.value;

function queryCards(root: HTMLElement): HTMLElement[] {
  const cards = Array.from(
    root.querySelectorAll<HTMLElement>(CARD_CAPTURE_SELECTOR),
  );
  if (root.matches(CARD_CAPTURE_SELECTOR)) {
    cards.unshift(root);
  }
  return cards;
}

function resolvedFill(color: string): string {
  return TRANSPARENT_FILLS.has(color) ? "#ffffff" : color;
}

function applyComputedPadding(source: HTMLElement, dest: HTMLElement): void {
  const computed = window.getComputedStyle(source);
  dest.style.paddingTop = computed.paddingTop;
  dest.style.paddingRight = computed.paddingRight;
  dest.style.paddingBottom = computed.paddingBottom;
  dest.style.paddingLeft = computed.paddingLeft;
}

function readCardBorder(source: HTMLElement): {
  width: string;
  style: string;
  color: string;
} | null {
  if (source.style.borderWidth && source.style.borderStyle) {
    return {
      width: source.style.borderWidth,
      style: source.style.borderStyle,
      color: source.style.borderColor,
    };
  }
  const computed = window.getComputedStyle(source);
  const before = window.getComputedStyle(source, "::before");
  const width =
    before.borderTopWidth && before.borderTopWidth !== "0px"
      ? before.borderTopWidth
      : computed.borderTopWidth;
  const style =
    before.borderTopStyle && before.borderTopStyle !== "none"
      ? before.borderTopStyle
      : computed.borderTopStyle;
  const color =
    before.borderTopColor && before.borderTopColor !== "rgba(0, 0, 0, 0)"
      ? before.borderTopColor
      : computed.borderTopColor;
  if (width === "0px" || style === "none") {
    return null;
  }
  return { width, style, color };
}

function applyCardChrome(
  source: HTMLElement,
  dest: HTMLElement,
  colors: "computed" | "light",
): void {
  const computed = window.getComputedStyle(source);
  dest.style.borderRadius = computed.borderRadius;
  dest.style.overflow = "hidden";
  dest.style.backgroundColor =
    colors === "light"
      ? LIGHT_EXPORT_BACKGROUND
      : resolvedFill(computed.backgroundColor);
  const border = readCardBorder(source);
  if (border) {
    dest.style.borderWidth = border.width;
    dest.style.borderStyle = border.style;
    dest.style.borderColor =
      colors === "light" ? LIGHT_EXPORT_BORDER : border.color;
  }
}

function applyLightThemeSvgText(root: HTMLElement): void {
  for (const node of root.querySelectorAll("text, tspan")) {
    if (!(node instanceof SVGElement)) {
      continue;
    }
    node.style.fill = LIGHT_EXPORT_TEXT;
    node.style.color = LIGHT_EXPORT_TEXT;
    node.style.fontFamily = EXPORT_FONT_FAMILY;
  }
}

function hideCardBeforePseudo(): () => void {
  const style = document.createElement("style");
  style.setAttribute("data-chart-export-hide-before", "");
  style.textContent = `
[${CHART_EXPORT_CAPTURING_ATTR}] .pf-v6-c-card::before,
[${CHART_EXPORT_CAPTURING_ATTR}].pf-v6-c-card::before {
  border: none !important;
  box-shadow: none !important;
}
`;
  document.head.append(style);
  return () => {
    style.remove();
  };
}

function copyComputedPadding(node: HTMLElement): {
  paddingTop: string;
  paddingRight: string;
  paddingBottom: string;
  paddingLeft: string;
} {
  const previous = {
    paddingTop: node.style.paddingTop,
    paddingRight: node.style.paddingRight,
    paddingBottom: node.style.paddingBottom,
    paddingLeft: node.style.paddingLeft,
  };
  applyComputedPadding(node, node);
  return previous;
}

function copyCardChrome(node: HTMLElement): {
  borderRadius: string;
  backgroundColor: string;
  overflow: string;
  overflowPriority: string;
  borderWidth: string;
  borderStyle: string;
  borderColor: string;
  minHeight: string;
  height: string;
  maxHeight: string;
} {
  const previous = {
    borderRadius: node.style.borderRadius,
    backgroundColor: node.style.backgroundColor,
    overflow: node.style.getPropertyValue("overflow"),
    overflowPriority: node.style.getPropertyPriority("overflow"),
    borderWidth: node.style.borderWidth,
    borderStyle: node.style.borderStyle,
    borderColor: node.style.borderColor,
    minHeight: node.style.minHeight,
    height: node.style.height,
    maxHeight: node.style.maxHeight,
  };
  applyCardChrome(node, node, "computed");
  node.style.minHeight = "0px";
  node.style.height = "auto";
  node.style.maxHeight = "none";
  return previous;
}

function applyComputedStylesToClone(
  sourceRoot: HTMLElement,
  clonedRoot: HTMLElement,
): void {
  const sourceCards = queryCards(sourceRoot);
  const cloneCards = queryCards(clonedRoot);
  sourceCards.forEach((source, index) => {
    const dest = cloneCards[index];
    if (dest) {
      applyCardChrome(source, dest, "light");
    }
  });

  const sources = sourceRoot.querySelectorAll<HTMLElement>(
    PADDED_CAPTURE_SELECTOR,
  );
  const dests = clonedRoot.querySelectorAll<HTMLElement>(
    PADDED_CAPTURE_SELECTOR,
  );
  sources.forEach((source, index) => {
    const dest = dests[index];
    if (dest) {
      applyComputedPadding(source, dest);
    }
  });
}

function expandFlexHeightCaptureTargets(root: HTMLElement): (() => void)[] {
  const restores: (() => void)[] = [];
  const nodes = new Set<HTMLElement>();
  for (const scrollRegion of root.querySelectorAll<HTMLElement>(
    `[${CHART_EXPORT_SCROLL_ATTR}]`,
  )) {
    nodes.add(scrollRegion);
    let parent: HTMLElement | null = scrollRegion.parentElement;
    while (parent && root.contains(parent)) {
      nodes.add(parent);
      parent = parent.parentElement;
    }
  }
  if (nodes.size === 0) {
    return restores;
  }

  for (const node of nodes) {
    const previous: Record<string, string> = {};
    previous.flex = node.style.flex;
    previous.flexGrow = node.style.flexGrow;
    previous.flexShrink = node.style.flexShrink;
    previous.flexBasis = node.style.flexBasis;
    previous.height = node.style.height;
    previous.minHeight = node.style.minHeight;
    previous.maxHeight = node.style.maxHeight;
    restores.push(() => {
      node.style.flex = previous.flex;
      node.style.flexGrow = previous.flexGrow;
      node.style.flexShrink = previous.flexShrink;
      node.style.flexBasis = previous.flexBasis;
      node.style.height = previous.height;
      node.style.minHeight = previous.minHeight;
      node.style.maxHeight = previous.maxHeight;
    });
    node.style.flex = "none";
    node.style.flexGrow = "0";
    node.style.flexShrink = "0";
    node.style.flexBasis = "auto";
    node.style.height = "auto";
    node.style.maxHeight = "none";
    node.style.minHeight = "0";
  }

  return restores;
}

function prepareCaptureLayout(element: HTMLElement): () => void {
  const flexRestores = expandFlexHeightCaptureTargets(element);
  const expandNodes = [
    element,
    ...Array.from(
      element.querySelectorAll<HTMLElement>(
        `[${CHART_EXPORT_SCROLL_ATTR}], .pf-v6-c-card__body`,
      ),
    ),
  ];
  const cards = queryCards(element);
  const paddedNodes = Array.from(
    element.querySelectorAll<HTMLElement>(PADDED_CAPTURE_SELECTOR),
  );
  const previousExpand = expandNodes.map((node) => ({
    node,
    overflow: node.style.getPropertyValue("overflow"),
    overflowPriority: node.style.getPropertyPriority("overflow"),
    maxHeight: node.style.maxHeight,
    height: node.style.height,
  }));
  const previousChrome = cards.map((node) => ({
    node,
    ...copyCardChrome(node),
  }));
  const previousPadding = paddedNodes.map((node) => ({
    node,
    ...copyComputedPadding(node),
  }));

  for (const node of expandNodes) {
    node.style.setProperty("overflow", "visible", "important");
    node.style.maxHeight = "none";
    node.style.height = "auto";
  }

  return () => {
    for (const restore of flexRestores) {
      restore();
    }
    for (const entry of previousExpand) {
      if (entry.overflow) {
        entry.node.style.setProperty(
          "overflow",
          entry.overflow,
          entry.overflowPriority,
        );
      } else {
        entry.node.style.removeProperty("overflow");
      }
      entry.node.style.maxHeight = entry.maxHeight;
      entry.node.style.height = entry.height;
    }
    for (const entry of previousChrome) {
      entry.node.style.borderRadius = entry.borderRadius;
      entry.node.style.backgroundColor = entry.backgroundColor;
      if (entry.overflow) {
        entry.node.style.setProperty(
          "overflow",
          entry.overflow,
          entry.overflowPriority,
        );
      } else {
        entry.node.style.removeProperty("overflow");
      }
      entry.node.style.borderWidth = entry.borderWidth;
      entry.node.style.borderStyle = entry.borderStyle;
      entry.node.style.borderColor = entry.borderColor;
      entry.node.style.minHeight = entry.minHeight;
      entry.node.style.height = entry.height;
      entry.node.style.maxHeight = entry.maxHeight;
    }
    for (const entry of previousPadding) {
      entry.node.style.paddingTop = entry.paddingTop;
      entry.node.style.paddingRight = entry.paddingRight;
      entry.node.style.paddingBottom = entry.paddingBottom;
      entry.node.style.paddingLeft = entry.paddingLeft;
    }
  };
}

async function html2canvasChartElement(
  element: HTMLElement,
  scale: number,
): Promise<HTMLCanvasElement> {
  await waitForChartExportPaint();
  if (element.getBoundingClientRect().width < 1) {
    await waitForChartExportPaint();
  }
  return html2canvas(element, {
    useCORS: true,
    backgroundColor: LIGHT_EXPORT_BACKGROUND,
    logging: false,
    scale,
    imageTimeout: 0,
    ignoreElements: (node) =>
      node instanceof Element && shouldIgnoreChartExportElement(node, element),
    onclone: (clonedDoc, clonedElement) => {
      // Dropping the dark-theme class off the clone root makes every
      // PatternFly CSS-variable surface (cards, tables, labels) resolve to
      // light automatically — html2canvas reads computed styles from this
      // clone. Only Victory's inlined SVG text needs explicit recoloring.
      applyLightThemeToDocument(clonedDoc);
      applyComputedStylesToClone(element, clonedElement);
      applyLightThemeSvgText(clonedElement);
      clonedElement.style.fontFamily = EXPORT_FONT_FAMILY;
    },
  });
}

/** html2canvas for bulk export while the report tab panel is already revealed. */
export async function captureVisibleChartElement(
  element: HTMLElement,
  options: CaptureChartElementOptions = {},
): Promise<HTMLCanvasElement> {
  const scale = options.scale ?? CHART_CAPTURE_SCALE_DEFAULT;
  const restoreLayout = prepareCaptureLayout(element);
  element.setAttribute(CHART_EXPORT_CAPTURING_ATTR, "");
  const restoreCardBefore = hideCardBeforePseudo();

  try {
    return await html2canvasChartElement(element, scale);
  } finally {
    restoreCardBefore();
    element.removeAttribute(CHART_EXPORT_CAPTURING_ATTR);
    restoreLayout();
  }
}

export async function captureChartElement(
  element: HTMLElement,
  options: CaptureChartElementOptions = {},
): Promise<HTMLCanvasElement> {
  return runExclusiveChartCapture(async () => {
    const scale = options.scale ?? CHART_CAPTURE_SCALE_DEFAULT;
    const restoreHidden = revealHiddenChartAncestors(element);

    try {
      return await captureVisibleChartElement(element, {
        ...options,
        scale,
      });
    } finally {
      restoreHidden();
    }
  });
}

function chartCaptureGroupKey(source: ChartCaptureSource): string {
  const separator = source.id.indexOf("--");
  return separator === -1 ? source.id : source.id.slice(0, separator);
}

function bulkExportTabBatchKey(source: ChartCaptureSource): string {
  return source.reportTabPanelId ?? chartCaptureGroupKey(source);
}

function resolveBulkTabRevealElement(
  source: ChartCaptureSource,
): HTMLElement | null {
  if (source.reportTabPanelId) {
    const panel = document.getElementById(source.reportTabPanelId);
    if (panel instanceof HTMLElement) {
      return panel;
    }
  }
  return source.reportTabRevealElement ?? null;
}

/**
 * Captures export surfaces with one hidden-tab reveal per report tab panel and
 * sequential multi-view charts per shared DOM surface.
 */
export async function captureChartSourcesForBulkExport(
  sources: ChartCaptureSource[],
  captureOnRevealedPanel: (
    element: HTMLElement,
    options?: CaptureChartElementOptions,
  ) => Promise<HTMLCanvasElement> = captureVisibleChartElement,
): Promise<HTMLCanvasElement[]> {
  if (sources.length === 0) {
    return [];
  }

  const canBatchReveal = sources.every(
    (source) => source.captureOnVisibleSurface,
  );
  if (!canBatchReveal) {
    const canvases: HTMLCanvasElement[] = [];
    for (const source of sources) {
      canvases.push(await source.capture());
    }
    return canvases;
  }

  const tabBatches = new Map<string, number[]>();
  for (const [index, source] of sources.entries()) {
    const key = bulkExportTabBatchKey(source);
    const indices = tabBatches.get(key) ?? [];
    indices.push(index);
    tabBatches.set(key, indices);
  }

  const orderedTabBatches = [...tabBatches.values()].sort(
    (left, right) => Math.min(...left) - Math.min(...right),
  );

  const canvases: HTMLCanvasElement[] = new Array(sources.length);

  for (const tabIndices of orderedTabBatches) {
    const firstTabIndex = tabIndices[0];
    const firstTabSource =
      firstTabIndex === undefined ? undefined : sources[firstTabIndex];
    if (!firstTabSource) {
      continue;
    }

    await runExclusiveChartCapture(async () => {
      const revealElement = resolveBulkTabRevealElement(firstTabSource);
      const restoreHidden =
        revealElement instanceof HTMLElement
          ? revealHiddenChartAncestors(revealElement)
          : () => {};

      const viewBuckets = new Map<string, number[]>();
      for (const index of tabIndices) {
        const indexedSource = sources[index];
        if (!indexedSource) {
          continue;
        }
        const key = chartCaptureGroupKey(indexedSource);
        const bucket = viewBuckets.get(key) ?? [];
        bucket.push(index);
        viewBuckets.set(key, bucket);
      }

      try {
        for (const bucketIndices of viewBuckets.values()) {
          const ordered = [...bucketIndices].sort(
            (left, right) => left - right,
          );
          for (const index of ordered) {
            const source = sources[index];
            const captureOnVisible = source?.captureOnVisibleSurface;
            if (!captureOnVisible) {
              if (source) {
                canvases[index] = await source.capture();
              }
              continue;
            }
            canvases[index] = await captureOnVisible(captureOnRevealedPanel);
          }
        }
      } finally {
        restoreHidden();
      }
    });
  }

  return canvases;
}
