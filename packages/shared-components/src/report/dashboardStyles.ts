import { css } from "@emotion/css";

export const dashboardStyles = {
  /**
   * Flex child of {@link dashboardStyles.card}. `min-height: 0` lets the body
   * shrink inside the card max-height; `overflow: auto` scrolls tables and tall
   * charts when needed (phantom scrollbars on donut cards are avoided by the
   * card layout and ChartExportSurface sizing, not a second body class).
   */
  cardBodyScrollable: css`
    overflow: auto;
  `,

  // `!important` on overflow: PatternFly sets `.pf-v6-c-card { overflow: auto }`
  // at the same specificity, which wins in the production build due to stylesheet
  // injection order. `!important` forces `hidden` regardless of that order.
  card: css`
    height: 520px;
    display: flex;
    flex-direction: column;
    overflow: hidden !important;
  `,

  storageCardOverflowHidden: css`
    overflow: hidden;
  `,

  storageChartWrapper: css`
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    padding: var(--pf-t--global--spacer--lg) 0;
  `,

  storageFlexFullWidth: css`
    width: 100%;
  `,

  storageMenuToggleMinWidth: css`
    min-width: 200px;
  `,

  storageTotalsNote: css`
    margin-top: var(--pf-t--global--spacer--sm);
    color: var(--pf-t--global--text--color--subtle);
    font-style: italic;
    text-align: center;
  `,
};
