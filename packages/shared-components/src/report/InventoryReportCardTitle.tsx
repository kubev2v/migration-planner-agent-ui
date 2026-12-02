import {
  CardTitle,
  Content,
  Flex,
  FlexItem,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type { FC, ReactNode } from "react";
import { ChartHeaderActions } from "./ChartDownloadButton.js";

export interface InventoryReportCardTitleProps {
  title: string;
  chartId: string;
  subtitle?: string;
  icon?: ReactNode;
}

export const InventoryReportCardTitle: FC<InventoryReportCardTitleProps> = ({
  title,
  chartId,
  subtitle,
  icon,
}) => (
  <CardTitle>
    <Flex
      justifyContent={{ default: "justifyContentSpaceBetween" }}
      alignItems={{ default: "alignItemsCenter" }}
    >
      <FlexItem>
        {subtitle ? (
          <Stack hasGutter>
            <StackItem>
              <Flex
                spaceItems={{ default: "spaceItemsSm" }}
                alignItems={{ default: "alignItemsCenter" }}
              >
                {icon ? <FlexItem>{icon}</FlexItem> : null}
                <FlexItem>{title}</FlexItem>
              </Flex>
            </StackItem>
            <StackItem>
              <Content component="small" className="pf-v6-u-mt-xs">
                {subtitle}
              </Content>
            </StackItem>
          </Stack>
        ) : (
          <Flex
            spaceItems={{ default: "spaceItemsSm" }}
            alignItems={{ default: "alignItemsCenter" }}
          >
            {icon ? <FlexItem>{icon}</FlexItem> : null}
            <FlexItem>{title}</FlexItem>
          </Flex>
        )}
      </FlexItem>
      <ChartHeaderActions chartId={chartId} title={title} />
    </Flex>
  </CardTitle>
);

InventoryReportCardTitle.displayName = "InventoryReportCardTitle";
