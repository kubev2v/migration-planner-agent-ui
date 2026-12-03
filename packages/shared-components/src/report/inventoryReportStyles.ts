import { css } from "@emotion/css";

export const inventoryTableScroll = css`
  max-height: 420px;
  overflow: auto;
`;

export const storageDatastoreUsedCell = css`
  min-width: 6.5rem;
`;

export const tableFullWidthStyle = css`
  margin-inline: calc(-1 * var(--pf-v6-c-card--child--PaddingInlineStart));
  width: calc(
    100% + var(--pf-v6-c-card--child--PaddingInlineStart) +
      var(--pf-v6-c-card--child--PaddingInlineEnd)
  );
`;
