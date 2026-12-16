import { css } from "@emotion/css";

export const detectionTableConfidenceHeaderStyle = css`
  display: inline-flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: var(--pf-t--global--spacer--2xs);
  white-space: nowrap;
`;

/**
 * Detection rules expandable table: point chevron right when collapsed (mockup).
 * Overrides PatternFly table toggle icon rotation variables.
 */
export const detectionRulesExpandableTableStyle = css`
  --pf-v6-c-table__toggle--c-button__toggle-icon--Rotate: -90deg;
  --pf-v6-c-table__toggle--c-button--m-expanded__toggle-icon--Rotate: 0deg;
`;
