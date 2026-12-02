import {
  Content,
  Flex,
  FlexItem,
  Label,
  Progress,
  Stack,
  StackItem,
  Title,
} from "@patternfly/react-core";
import type { FC } from "react";
import {
  formatCapacityGiB,
  type StorageCapacitySummary,
} from "./storageDatastoreModel.js";

export interface StorageCapacitySummaryBarProps {
  summary: StorageCapacitySummary;
}

export const StorageCapacitySummaryBar: FC<StorageCapacitySummaryBarProps> = ({
  summary,
}) => (
  <Flex
    alignItems={{ default: "alignItemsStretch" }}
    spaceItems={{ default: "spaceItemsXl" }}
  >
    <FlexItem>
      <Stack hasGutter>
        <StackItem>
          <Content component="small">Datastores</Content>
        </StackItem>
        <StackItem>
          <Title
            headingLevel="h3"
            size="4xl"
            data-testid="storage-datastore-count"
          >
            {summary.datastoreCount}
          </Title>
        </StackItem>
      </Stack>
    </FlexItem>
    <FlexItem grow={{ default: "grow" }}>
      <Stack hasGutter>
        <StackItem>
          <Flex justifyContent={{ default: "justifyContentSpaceBetween" }}>
            <Content component="p">Datastore capacity</Content>
            <Content component="p">
              <strong>Total:</strong>{" "}
              {formatCapacityGiB(summary.totalCapacityGB)}
            </Content>
          </Flex>
        </StackItem>
        <StackItem>
          <Progress
            value={summary.usedPercent}
            measureLocation="none"
            aria-label={`Datastore capacity ${summary.usedPercent.toFixed(1)} percent used`}
          />
        </StackItem>
        <StackItem>
          <Flex justifyContent={{ default: "justifyContentSpaceBetween" }}>
            <Flex
              spaceItems={{ default: "spaceItemsSm" }}
              alignItems={{ default: "alignItemsCenter" }}
            >
              <Label color="blue" isCompact aria-hidden>
                {" "}
              </Label>
              <Content component="small">
                <strong>Used:</strong>{" "}
                {formatCapacityGiB(summary.usedCapacityGB)} (
                {summary.usedPercent.toFixed(1)}%)
              </Content>
            </Flex>
            <Content component="small">
              <strong>Free:</strong> {formatCapacityGiB(summary.freeCapacityGB)}{" "}
              ({summary.freePercent.toFixed(1)}%)
            </Content>
          </Flex>
        </StackItem>
      </Stack>
    </FlexItem>
  </Flex>
);

StorageCapacitySummaryBar.displayName = "StorageCapacitySummaryBar";
