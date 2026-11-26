import { Content, Stack, StackItem, Title } from "@patternfly/react-core";
import type { FC, ReactNode } from "react";

export interface InventoryDetailsViewProps {
  children: ReactNode;
}

export const InventoryDetailsView: FC<InventoryDetailsViewProps> = ({
  children,
}) => (
  <Stack hasGutter>
    <StackItem>
      <Title headingLevel="h2" size="2xl">
        Inventory details
      </Title>
    </StackItem>
    <StackItem>
      <Content component="p">
        Explore networks, datastores, and hosts in the selected scope. Expand a
        row to view configuration, hardware, and storage details.
      </Content>
    </StackItem>
    <StackItem>{children}</StackItem>
  </Stack>
);

InventoryDetailsView.displayName = "InventoryDetailsView";
