import { css } from "@emotion/css";

/**
 * Marks a report tab panel that is inactive but must stay measurable for chart
 * export (html2canvas). Inactive panels are moved off-screen instead of using
 * the HTML `hidden` attribute, which forces a 0×0 layout.
 */
export const REPORT_TAB_INACTIVE_CAPTURE_ATTR = "data-report-tab-inactive";

export const reportTabCapturePanelClass = css`
  &[data-report-tab-inactive] {
    position: fixed !important;
    left: -10000px !important;
    top: 0 !important;
    width: min(1200px, 100vw) !important;
    max-height: none !important;
    overflow: visible !important;
    z-index: -1 !important;
    pointer-events: none !important;
  }
`;

export type ReportTabPanelCaptureProps = {
  className: string;
  hidden: false;
  "aria-hidden": boolean;
  [REPORT_TAB_INACTIVE_CAPTURE_ATTR]?: "";
};

export const getReportTabPanelCaptureProps = (
  isActive: boolean,
): ReportTabPanelCaptureProps => ({
  className: reportTabCapturePanelClass,
  hidden: false,
  "aria-hidden": !isActive,
  ...(isActive ? {} : { [REPORT_TAB_INACTIVE_CAPTURE_ATTR]: "" }),
});
