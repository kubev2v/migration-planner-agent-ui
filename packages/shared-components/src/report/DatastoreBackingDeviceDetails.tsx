import {
  ClipboardCopy,
  ClipboardCopyVariant,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Grid,
  GridItem,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type { FC } from "react";
import type { StorageDatastoreRow } from "./storageDatastoreModel.js";

export interface DatastoreBackingDeviceDetailsProps {
  row: StorageDatastoreRow;
}

export const DatastoreBackingDeviceDetails: FC<
  DatastoreBackingDeviceDetailsProps
> = ({ row }) => (
  <Grid hasGutter>
    <GridItem md={6}>
      <DescriptionList isHorizontal isCompact>
        <DescriptionListGroup>
          <DescriptionListTerm>Backing-device vendor</DescriptionListTerm>
          <DescriptionListDescription>{row.vendor}</DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Attached hosts</DescriptionListTerm>
          <DescriptionListDescription>
            {row.attachedHosts}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Backing device IDs</DescriptionListTerm>
          <DescriptionListDescription>
            {row.deviceIds.length === 0 ? (
              "Not available"
            ) : (
              <Stack hasGutter>
                {row.deviceIds.map((deviceId) => (
                  <StackItem key={deviceId}>
                    <ClipboardCopy
                      hoverTip="Copy"
                      clickTip="Copied"
                      isReadOnly
                      variant={ClipboardCopyVariant.inlineCompact}
                    >
                      {deviceId}
                    </ClipboardCopy>
                  </StackItem>
                ))}
              </Stack>
            )}
          </DescriptionListDescription>
        </DescriptionListGroup>
      </DescriptionList>
    </GridItem>
    <GridItem md={6}>
      <DescriptionList isHorizontal isCompact>
        <DescriptionListGroup>
          <DescriptionListTerm>Backing-device model</DescriptionListTerm>
          <DescriptionListDescription>{row.model}</DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Storage I/O control</DescriptionListTerm>
          <DescriptionListDescription>
            {row.storageIoControl}
          </DescriptionListDescription>
        </DescriptionListGroup>
      </DescriptionList>
    </GridItem>
  </Grid>
);

DatastoreBackingDeviceDetails.displayName = "DatastoreBackingDeviceDetails";
