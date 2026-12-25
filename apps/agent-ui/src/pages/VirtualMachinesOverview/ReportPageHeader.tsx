import {
  ReportExportMenu,
  type ReportExportOption,
  useChartExport,
} from "@openshift-migration-advisor/shared-components";
import {
  Alert,
  AlertActionCloseButton,
  Content,
  ContentVariants,
  Flex,
  FlexItem,
  InputGroup,
  InputGroupItem,
} from "@patternfly/react-core";
import type React from "react";
import { DeleteCollectedDataButton } from "../../common/report/DeleteCollectedDataButton";
import { ExportButton } from "../../common/report/ExportButton";
import { RunNewReportButton } from "../../common/report/RunNewReportButton";
import { buildOverviewExportOptions } from "./reportExportOptions";

interface ReportPageHeaderProps {
  showExport?: boolean;
  onExportClick?: () => void;
  exportOptions?: ReportExportOption[];
  isExporting?: boolean;
  exportLoadingLabel?: string | null;
}

export const ReportPageHeader: React.FC<ReportPageHeaderProps> = ({
  showExport = false,
  onExportClick,
  exportOptions,
  isExporting = false,
  exportLoadingLabel = null,
}) => {
  const hasExportMenu = Boolean(showExport && exportOptions?.length);
  const canExport = hasExportMenu || (showExport && Boolean(onExportClick));

  return (
    <Flex justifyContent={{ default: "justifyContentSpaceBetween" }}>
      <FlexItem>
        <Content component={ContentVariants.h1}>
          Virtual machines overview
        </Content>
      </FlexItem>
      <Flex alignItems={{ default: "alignItemsCenter" }}>
        <RunNewReportButton />
        <FlexItem>
          <InputGroup>
            {canExport && (
              <InputGroupItem>
                {hasExportMenu && exportOptions ? (
                  <ReportExportMenu
                    options={exportOptions}
                    isLoading={isExporting}
                    loadingLabel={exportLoadingLabel}
                  />
                ) : (
                  <ExportButton onClick={onExportClick} />
                )}
              </InputGroupItem>
            )}
            <InputGroupItem>
              <DeleteCollectedDataButton />
            </InputGroupItem>
          </InputGroup>
        </FlexItem>
      </Flex>
    </Flex>
  );
};

ReportPageHeader.displayName = "ReportPageHeader";

interface OverviewReportHeaderProps {
  showExport?: boolean;
  onExportCsv?: () => void;
  onExportXlsx?: () => void;
  onExportJsonZip?: () => void;
  onExportPdf?: () => void;
  onExportHtml?: () => void;
  onExportPng?: () => void;
  isInventoryExporting?: boolean;
  inventoryExportError?: string | null;
  onClearInventoryExportError?: () => void;
  documentTitle: string;
  enableHtml?: boolean;
}

export const OverviewReportHeader: React.FC<OverviewReportHeaderProps> = ({
  showExport = false,
  onExportCsv,
  onExportXlsx,
  onExportJsonZip,
  onExportPdf,
  onExportHtml,
  onExportPng,
  isInventoryExporting = false,
  inventoryExportError = null,
  onClearInventoryExportError,
  documentTitle,
  enableHtml = true,
}) => {
  const charts = useChartExport();
  const exportOptions = buildOverviewExportOptions({
    onExportPdf:
      onExportPdf ??
      (charts
        ? () => {
            void charts.downloadPdf(documentTitle);
          }
        : undefined),
    onExportPng:
      onExportPng ??
      (charts
        ? () => {
            void charts.downloadAll();
          }
        : undefined),
    onExportHtml:
      onExportHtml ??
      (charts && enableHtml
        ? () => {
            void charts.downloadHtml(documentTitle);
          }
        : undefined),
    onExportCsv: showExport ? onExportCsv : undefined,
    onExportXlsx: showExport ? onExportXlsx : undefined,
    onExportJsonZip: showExport ? onExportJsonZip : undefined,
  });

  const isExporting = Boolean(charts?.isBusy) || isInventoryExporting;
  const exportLoadingLabel = isInventoryExporting
    ? "Exporting inventory..."
    : charts?.exportLoadingLabel;

  return (
    <>
      <ReportPageHeader
        showExport={showExport || exportOptions.length > 0}
        exportOptions={exportOptions}
        isExporting={isExporting}
        exportLoadingLabel={exportLoadingLabel}
      />
      {inventoryExportError ? (
        <Alert
          variant="danger"
          title="Export failed"
          isInline
          actionClose={
            onClearInventoryExportError ? (
              <AlertActionCloseButton onClose={onClearInventoryExportError} />
            ) : undefined
          }
        >
          {inventoryExportError}
        </Alert>
      ) : null}
      {charts?.exportError ? (
        <Alert
          variant="danger"
          title="Export failed"
          isInline
          actionClose={
            <AlertActionCloseButton onClose={charts.clearExportError} />
          }
        >
          {charts.exportError}
        </Alert>
      ) : null}
    </>
  );
};

OverviewReportHeader.displayName = "OverviewReportHeader";
