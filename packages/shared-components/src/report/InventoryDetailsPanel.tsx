import { Grid, GridItem } from "@patternfly/react-core";
import type { FC } from "react";
import { useMemo } from "react";
import { EsxiHostHardwareDetails } from "./EsxiHostHardwareDetails.js";
import type { EsxiHostHardwareLike } from "./esxiHostHardwareModel.js";
import { InfrastructureSummary } from "./InfrastructureSummary.js";
import {
  buildClusterDetailRows,
  buildClusterDetails,
  buildInfrastructureSummary,
  type InventoryCluster,
  type InventoryInfra,
} from "./infrastructureSummaryModel.js";
import { StorageDatastoreDetails } from "./StorageDatastoreDetails.js";
import type { DatastoreInventoryLike } from "./storageDatastoreModel.js";
import { VCenterClusterDetails } from "./VCenterClusterDetails.js";

export type InventoryDetailsInfra = InventoryInfra & {
  hosts?: EsxiHostHardwareLike[];
  datastores?: DatastoreInventoryLike[];
};

export interface InventoryDetailsPanelProps {
  infra: InventoryDetailsInfra;
  clusters?: Record<string, InventoryCluster>;
  isAggregateView?: boolean;
  clusterFound?: boolean;
  vcenterVersion?: string;
  vcenterId?: string;
}

export const InventoryDetailsPanel: FC<InventoryDetailsPanelProps> = ({
  infra,
  clusters,
  isAggregateView = true,
  clusterFound = true,
  vcenterVersion,
  vcenterId,
}) => {
  const infrastructureSummary = useMemo(
    () =>
      buildInfrastructureSummary({
        infra,
        vcenterVersion,
        vcenterId,
        clusters,
      }),
    [infra, vcenterVersion, vcenterId, clusters],
  );

  const clusterRows = useMemo(
    () => buildClusterDetailRows(clusters),
    [clusters],
  );

  const clusterDetails = useMemo(() => {
    if (isAggregateView || !clusters) {
      return undefined;
    }
    return buildClusterDetails(Object.values(clusters)[0]);
  }, [clusters, isAggregateView]);

  if (!clusterFound && !isAggregateView) {
    return (
      <Grid hasGutter>
        <GridItem>
          <div style={{ padding: "24px" }}>
            No data is available for the selected cluster.
          </div>
        </GridItem>
      </Grid>
    );
  }

  return (
    <Grid hasGutter>
      <GridItem>
        <InfrastructureSummary summary={infrastructureSummary} />
      </GridItem>
      <GridItem>
        <VCenterClusterDetails
          isAggregateView={isAggregateView}
          rows={clusterRows}
          details={clusterDetails}
        />
      </GridItem>
      <GridItem>
        <EsxiHostHardwareDetails hosts={infra.hosts} />
      </GridItem>
      <GridItem>
        <StorageDatastoreDetails datastores={infra.datastores} />
      </GridItem>
    </Grid>
  );
};

InventoryDetailsPanel.displayName = "InventoryDetailsPanel";
