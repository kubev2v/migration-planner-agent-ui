import { css } from "@emotion/css";
import {
  Button,
  Checkbox,
  Content,
  Flex,
  FlexItem,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import { AngleDownIcon, AngleRightIcon } from "@patternfly/react-icons";
import type { FC, FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChartExportFormat } from "./chartExportContext.js";
import PopoverIcon from "./PopoverIcon.js";
import {
  collectAvailablePdfExportLeafIds,
  collectPdfExportLeaves,
  countSelectedPdfExportLeavesForAvailability,
  isPdfExportLeafAvailable,
  isPdfExportSectionGroup,
  type PdfExportSectionNode,
  pdfExportGroupSelectionState,
  togglePdfExportSectionSelection,
} from "./pdfExportSections.js";

const sectionListStyle = css`
  max-height: min(50vh, 28rem);
  overflow-y: auto;
  margin-top: var(--pf-t--global--spacer--md);
  border: 1px solid var(--pf-t--global--border--color--default);
  border-radius: var(--pf-t--global--border--radius--medium);
`;

const sectionPanelStyle = css`
  border-bottom: 1px solid var(--pf-t--global--border--color--default);

  &:last-child {
    border-bottom: none;
  }
`;

const sectionPanelHeaderStyle = css`
  padding: var(--pf-t--global--spacer--sm) var(--pf-t--global--spacer--md);
`;

const sectionPanelBodyStyle = css`
  padding: 0 var(--pf-t--global--spacer--md) var(--pf-t--global--spacer--md);
  margin-left: var(--pf-t--global--spacer--xl);
  padding-left: var(--pf-t--global--spacer--lg);
`;

const nestedChildrenIndentStyle = css`
  margin-top: var(--pf-t--global--spacer--xs);
  margin-left: var(--pf-t--global--spacer--xl);
  padding-left: var(--pf-t--global--spacer--md);
`;

const nestedSectionRowStyle = css`
  margin-bottom: var(--pf-t--global--spacer--xs);

  &:last-child {
    margin-bottom: 0;
  }
`;

const topLevelGroupLabelStyle = css`
  font-weight: var(--pf-t--global--font--weight--body--bold);
`;

const EXPORT_MODAL_COPY: Record<
  ChartExportFormat,
  { title: string; description: string; primaryAction: string }
> = {
  pdf: {
    title: "Export as PDF",
    description: "Select the sections you want to include in your PDF export.",
    primaryAction: "Export PDF",
  },
  html: {
    title: "Export as HTML",
    description: "Select the sections you want to include in your HTML export.",
    primaryAction: "Export HTML",
  },
  png: {
    title: "Export as PNG",
    description:
      "Select the sections you want to include in your PNG export (ZIP archive).",
    primaryAction: "Export PNG",
  },
};

export interface PdfExportModalProps {
  isOpen: boolean;
  sections: PdfExportSectionNode[];
  exportFormat?: ChartExportFormat;
  /** Chart ids currently registered for capture; other leaves stay visible but disabled. */
  availableChartIds?: ReadonlySet<string>;
  isExporting?: boolean;
  onClose: () => void;
  onExport: (selectedSectionIds: string[]) => void | Promise<void>;
}

const UNAVAILABLE_SECTION_NOTE =
  "This section is not ready to export yet. Open the corresponding tab or complete the required calculation first.";

const SectionHelp: FC<{ label: string; help?: ReactNode }> = ({
  label,
  help,
}) => {
  if (!help) {
    return null;
  }
  return (
    <PopoverIcon
      aria-label={`More information about ${label}`}
      bodyContent={help}
      maxWidth="24rem"
    />
  );
};

const PdfExportLeafRow: FC<{
  section: PdfExportSectionNode;
  availableChartIds: ReadonlySet<string>;
  selectedSectionIds: ReadonlySet<string>;
  onToggleSection: (sectionId: string, checked: boolean) => void;
}> = ({ section, availableChartIds, selectedSectionIds, onToggleSection }) => {
  const checkboxId = `pdf-export-section-${section.id}`;
  const isAvailable = isPdfExportLeafAvailable(section, availableChartIds);
  const helpContent =
    section.help && !isAvailable ? (
      <>
        {section.help} {UNAVAILABLE_SECTION_NOTE}
      </>
    ) : (
      section.help
    );

  return (
    <div className={nestedSectionRowStyle}>
      <Flex
        alignItems={{ default: "alignItemsCenter" }}
        gap={{ default: "gapSm" }}
      >
        <FlexItem>
          <Checkbox
            id={checkboxId}
            label={section.label}
            isChecked={selectedSectionIds.has(section.id)}
            isDisabled={!isAvailable}
            onChange={(_event, checked) => {
              if (isAvailable) {
                onToggleSection(section.id, checked);
              }
            }}
          />
        </FlexItem>
        {helpContent ? (
          <FlexItem>
            <SectionHelp label={section.label} help={helpContent} />
          </FlexItem>
        ) : null}
      </Flex>
    </div>
  );
};

const PdfExportNestedSectionRow: FC<{
  section: PdfExportSectionNode;
  availableChartIds: ReadonlySet<string>;
  expandedGroups: ReadonlySet<string>;
  selectedSectionIds: ReadonlySet<string>;
  onToggleGroup: (groupId: string) => void;
  onToggleSection: (sectionId: string, checked: boolean) => void;
}> = ({
  section,
  availableChartIds,
  expandedGroups,
  selectedSectionIds,
  onToggleGroup,
  onToggleSection,
}) => {
  const isGroup = isPdfExportSectionGroup(section);
  if (!isGroup) {
    return (
      <PdfExportLeafRow
        section={section}
        availableChartIds={availableChartIds}
        selectedSectionIds={selectedSectionIds}
        onToggleSection={onToggleSection}
      />
    );
  }

  const isExpanded = expandedGroups.has(section.id);
  const isAvailable = collectPdfExportLeaves([section]).some((leaf) =>
    isPdfExportLeafAvailable(leaf, availableChartIds),
  );
  const groupSelection = pdfExportGroupSelectionState(
    section,
    selectedSectionIds,
    availableChartIds,
  );
  const helpContent =
    section.help && !isAvailable ? (
      <>
        {section.help} {UNAVAILABLE_SECTION_NOTE}
      </>
    ) : (
      section.help
    );
  const groupCounts = countSelectedPdfExportLeavesForAvailability(
    [section],
    selectedSectionIds,
    availableChartIds,
  );

  return (
    <div className={nestedSectionRowStyle}>
      <Flex
        alignItems={{ default: "alignItemsCenter" }}
        gap={{ default: "gapSm" }}
      >
        <FlexItem>
          <Button
            type="button"
            variant="plain"
            aria-label={isExpanded ? "Collapse section" : "Expand section"}
            aria-expanded={isExpanded}
            onClick={() => onToggleGroup(section.id)}
            icon={isExpanded ? <AngleDownIcon /> : <AngleRightIcon />}
          />
        </FlexItem>
        <FlexItem grow={{ default: "grow" }}>
          <Flex
            alignItems={{ default: "alignItemsCenter" }}
            gap={{ default: "gapSm" }}
          >
            <FlexItem>
              <Checkbox
                id={`pdf-export-section-${section.id}`}
                label={section.label}
                isChecked={groupSelection}
                isDisabled={!isAvailable}
                onChange={(_event, checked) => {
                  if (isAvailable) {
                    onToggleSection(section.id, checked);
                  }
                }}
              />
            </FlexItem>
            {helpContent ? (
              <FlexItem>
                <SectionHelp label={section.label} help={helpContent} />
              </FlexItem>
            ) : null}
          </Flex>
        </FlexItem>
        <FlexItem>
          <Content component="small">
            {groupCounts.selected.toLocaleString()} of{" "}
            {groupCounts.total.toLocaleString()} selected
          </Content>
        </FlexItem>
      </Flex>
      {isExpanded && section.children ? (
        <div className={nestedChildrenIndentStyle}>
          {section.children.map((child) => (
            <PdfExportNestedSectionRow
              key={child.id}
              section={child}
              availableChartIds={availableChartIds}
              expandedGroups={expandedGroups}
              selectedSectionIds={selectedSectionIds}
              onToggleGroup={onToggleGroup}
              onToggleSection={onToggleSection}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const PdfExportTopLevelSectionPanel: FC<{
  section: PdfExportSectionNode;
  availableChartIds: ReadonlySet<string>;
  expandedGroups: ReadonlySet<string>;
  selectedSectionIds: ReadonlySet<string>;
  onToggleGroup: (groupId: string) => void;
  onToggleSection: (sectionId: string, checked: boolean) => void;
}> = ({
  section,
  availableChartIds,
  expandedGroups,
  selectedSectionIds,
  onToggleGroup,
  onToggleSection,
}) => {
  const isGroup = isPdfExportSectionGroup(section);
  const checkboxId = `pdf-export-section-${section.id}`;
  const isExpanded = expandedGroups.has(section.id);
  const isAvailable = isGroup
    ? collectPdfExportLeaves([section]).some((leaf) =>
        isPdfExportLeafAvailable(leaf, availableChartIds),
      )
    : isPdfExportLeafAvailable(section, availableChartIds);

  const handleCheckboxChange = (
    _event: FormEvent<HTMLInputElement>,
    checked: boolean,
  ) => {
    if (!isAvailable) {
      return;
    }
    onToggleSection(section.id, checked);
  };

  const groupSelection = isGroup
    ? pdfExportGroupSelectionState(
        section,
        selectedSectionIds,
        availableChartIds,
      )
    : null;
  const checkboxState = isGroup
    ? groupSelection
    : selectedSectionIds.has(section.id);
  const helpContent =
    section.help && !isAvailable ? (
      <>
        {section.help} {UNAVAILABLE_SECTION_NOTE}
      </>
    ) : (
      section.help
    );
  const groupCounts = countSelectedPdfExportLeavesForAvailability(
    [section],
    selectedSectionIds,
    availableChartIds,
  );

  return (
    <div className={sectionPanelStyle}>
      <div className={sectionPanelHeaderStyle}>
        <Flex
          alignItems={{ default: "alignItemsCenter" }}
          gap={{ default: "gapSm" }}
        >
          {isGroup ? (
            <FlexItem>
              <Button
                type="button"
                variant="plain"
                aria-label={isExpanded ? "Collapse section" : "Expand section"}
                aria-expanded={isExpanded}
                onClick={() => onToggleGroup(section.id)}
                icon={isExpanded ? <AngleDownIcon /> : <AngleRightIcon />}
              />
            </FlexItem>
          ) : null}
          <FlexItem grow={{ default: "grow" }}>
            <Flex
              alignItems={{ default: "alignItemsCenter" }}
              gap={{ default: "gapSm" }}
            >
              <FlexItem>
                <Checkbox
                  id={checkboxId}
                  label={
                    <span className={topLevelGroupLabelStyle}>
                      {section.label}
                    </span>
                  }
                  isChecked={checkboxState}
                  isDisabled={!isAvailable}
                  onChange={handleCheckboxChange}
                />
              </FlexItem>
              {helpContent ? (
                <FlexItem>
                  <SectionHelp label={section.label} help={helpContent} />
                </FlexItem>
              ) : null}
            </Flex>
          </FlexItem>
          {isGroup ? (
            <FlexItem>
              <Content component="small">
                {groupCounts.selected.toLocaleString()} of{" "}
                {groupCounts.total.toLocaleString()} selected
              </Content>
            </FlexItem>
          ) : null}
        </Flex>
      </div>
      {isGroup && isExpanded && section.children ? (
        <div className={sectionPanelBodyStyle}>
          {section.children.map((child) =>
            isPdfExportSectionGroup(child) ? (
              <PdfExportNestedSectionRow
                key={child.id}
                section={child}
                availableChartIds={availableChartIds}
                expandedGroups={expandedGroups}
                selectedSectionIds={selectedSectionIds}
                onToggleGroup={onToggleGroup}
                onToggleSection={onToggleSection}
              />
            ) : (
              <PdfExportLeafRow
                key={child.id}
                section={child}
                availableChartIds={availableChartIds}
                selectedSectionIds={selectedSectionIds}
                onToggleSection={onToggleSection}
              />
            ),
          )}
        </div>
      ) : null}
    </div>
  );
};

export const PdfExportModal: FC<PdfExportModalProps> = ({
  isOpen,
  sections,
  exportFormat = "pdf",
  availableChartIds = new Set<string>(),
  isExporting = false,
  onClose,
  onExport,
}) => {
  const copy = EXPORT_MODAL_COPY[exportFormat];
  const exportableLeafIds = useMemo(
    () => collectAvailablePdfExportLeafIds(sections, availableChartIds),
    [availableChartIds, sections],
  );
  const [selectedSectionIds, setSelectedSectionIds] = useState<Set<string>>(
    () => new Set(exportableLeafIds),
  );
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(sections.filter(isPdfExportSectionGroup).map((s) => s.id)),
  );
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) {
      return;
    }
    setSelectedSectionIds(new Set(exportableLeafIds));
    setExpandedGroups(
      new Set(sections.filter(isPdfExportSectionGroup).map((s) => s.id)),
    );
  }, [exportableLeafIds, isOpen, sections]);

  const selectionCounts = useMemo(
    () =>
      countSelectedPdfExportLeavesForAvailability(
        sections,
        selectedSectionIds,
        availableChartIds,
      ),
    [availableChartIds, sections, selectedSectionIds],
  );

  const allSelected =
    selectionCounts.selected === selectionCounts.total &&
    selectionCounts.total > 0;
  const someSelected =
    selectionCounts.selected > 0 &&
    selectionCounts.selected < selectionCounts.total;
  const selectAllChecked = allSelected ? true : someSelected ? null : false;

  const handleSelectAllChange = (
    _event: FormEvent<HTMLInputElement>,
    checked: boolean,
  ) => {
    setSelectedSectionIds(checked ? new Set(exportableLeafIds) : new Set());
  };

  const handleToggleGroup = useCallback((groupId: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }, []);

  const handleToggleSection = useCallback(
    (sectionId: string, checked: boolean) => {
      setSelectedSectionIds((current) => {
        const next = togglePdfExportSectionSelection(
          current,
          sections,
          sectionId,
          checked,
        );
        if (!checked) {
          return next;
        }
        for (const leaf of collectPdfExportLeaves(sections)) {
          if (!isPdfExportLeafAvailable(leaf, availableChartIds)) {
            next.delete(leaf.id);
          }
        }
        return next;
      });
    },
    [availableChartIds, sections],
  );

  const handleExport = () => {
    if (isExporting || selectionCounts.selected === 0) {
      return;
    }
    const exportableSelection = exportableLeafIds.filter((id) =>
      selectedSectionIds.has(id),
    );
    void onExport(exportableSelection);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      variant="medium"
      aria-labelledby="pdf-export-modal-title"
      aria-describedby="pdf-export-modal-body"
    >
      <ModalHeader title={copy.title} labelId="pdf-export-modal-title" />
      <ModalBody id="pdf-export-modal-body">
        <Stack hasGutter>
          <StackItem>
            <Content component="p">{copy.description}</Content>
          </StackItem>
          <StackItem>
            <Flex
              justifyContent={{ default: "justifyContentSpaceBetween" }}
              alignItems={{ default: "alignItemsCenter" }}
            >
              <FlexItem>
                <Checkbox
                  id="pdf-export-select-all"
                  label="Select all"
                  isChecked={selectAllChecked}
                  onChange={handleSelectAllChange}
                />
              </FlexItem>
              <FlexItem>
                <Content component="small">
                  {selectionCounts.selected.toLocaleString()} of{" "}
                  {selectionCounts.total.toLocaleString()} items selected
                </Content>
              </FlexItem>
            </Flex>
          </StackItem>
          <StackItem className={sectionListStyle}>
            {sections.map((section) => (
              <PdfExportTopLevelSectionPanel
                key={section.id}
                section={section}
                availableChartIds={availableChartIds}
                expandedGroups={expandedGroups}
                selectedSectionIds={selectedSectionIds}
                onToggleGroup={handleToggleGroup}
                onToggleSection={handleToggleSection}
              />
            ))}
          </StackItem>
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button
          variant="primary"
          onClick={handleExport}
          isDisabled={selectionCounts.selected === 0 || isExporting}
          isLoading={isExporting}
        >
          {copy.primaryAction}
        </Button>
        <Button variant="link" onClick={onClose} isDisabled={isExporting}>
          Cancel
        </Button>
      </ModalFooter>
    </Modal>
  );
};

PdfExportModal.displayName = "PdfExportModal";
