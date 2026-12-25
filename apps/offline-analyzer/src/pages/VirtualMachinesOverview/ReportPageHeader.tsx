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
import { AddRvtoolsFilesAction } from "../../common/report/AddRvtoolsFilesAction";
import { DeleteCollectedDataButton } from "../../common/report/DeleteCollectedDataButton";
import { ExportButton } from "../../common/report/ExportButton";
import { buildOverviewExportOptions } from "./reportExportOptions";

interface ReportPageHeaderProps {
  showExport?: boolean;
  onExportClick?: () => void;
  exportOptions?: ReportExportOption[];
  isExporting?: boolean;
  exportLoadingLabel?: string | null;
  additionalActions?: React.ReactNode;
}

export const ReportPageHeader: React.FC<ReportPageHeaderProps> = ({
  showExport = false,
  onExportClick,
  exportOptions,
  isExporting = false,
  exportLoadingLabel = null,
  additionalActions,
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
        <FlexItem>
          <InputGroup>
            {additionalActions ? (
              <InputGroupItem>{additionalActions}</InputGroupItem>
            ) : null}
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
  onExportInventory?: () => void;
  onExportPdf?: () => void;
  onExportHtml?: () => void;
  onExportPng?: () => void;
  documentTitle: string;
  enableHtml?: boolean;
  onRvtoolsUploadSuccess?: () => void;
}

export const OverviewReportHeader: React.FC<OverviewReportHeaderProps> = ({
  showExport = false,
  onExportInventory,
  onExportPdf,
  onExportHtml,
  onExportPng,
  documentTitle,
  enableHtml = true,
  onRvtoolsUploadSuccess,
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
    onExportInventory: showExport ? onExportInventory : undefined,
  });

  return (
    <>
      <ReportPageHeader
        showExport={showExport || exportOptions.length > 0}
        exportOptions={exportOptions}
        isExporting={Boolean(charts?.isBusy)}
        exportLoadingLabel={charts?.exportLoadingLabel}
        additionalActions={
          <AddRvtoolsFilesAction onUploadSuccess={onRvtoolsUploadSuccess} />
        }
      />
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
