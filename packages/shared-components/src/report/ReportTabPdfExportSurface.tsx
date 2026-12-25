import type { FC, ReactNode } from "react";
import { ChartExportSurface } from "./ChartExportSurface.js";
import { REPORT_TAB_PDF_CHART_IDS } from "./overviewPdfExportSections.js";

export type ReportTabPdfExportSurfaceProps = {
  variant: keyof typeof REPORT_TAB_PDF_CHART_IDS;
  children: ReactNode;
};

const TITLES: Record<keyof typeof REPORT_TAB_PDF_CHART_IDS, string> = {
  applications: "Applications list",
  appliances: "Appliance detection results",
};

export const ReportTabPdfExportSurface: FC<ReportTabPdfExportSurfaceProps> = ({
  variant,
  children,
}) => (
  <ChartExportSurface
    id={REPORT_TAB_PDF_CHART_IDS[variant]}
    title={TITLES[variant]}
  >
    {children}
  </ChartExportSurface>
);

ReportTabPdfExportSurface.displayName = "ReportTabPdfExportSurface";
