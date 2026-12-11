import { Title } from "@patternfly/react-core";
import type React from "react";
import { VmVSphereAnnotationDisplay } from "./VmVSphereAnnotationDisplay.js";
import { VmVSphereTagsLabelGroup } from "./VmVSphereTagsLabelGroup.js";
import {
  getVmVSphereAnnotation,
  getVmVSphereTags,
  type VmVSphereFields,
} from "./vsphereMetadata.js";

export type VMVSphereMetadataSectionProps = {
  vm: VmVSphereFields;
};

export const VMVSphereMetadataSection: React.FC<
  VMVSphereMetadataSectionProps
> = ({ vm }) => {
  const vsphereTags = getVmVSphereTags(vm);
  const annotation = getVmVSphereAnnotation(vm);

  return (
    <>
      <Title headingLevel="h3" size="md" style={{ marginTop: "1.5rem" }}>
        vSphere tags
      </Title>
      <div style={{ marginTop: "0.5rem" }}>
        <VmVSphereTagsLabelGroup tags={vsphereTags} />
      </div>

      <Title headingLevel="h3" size="md" style={{ marginTop: "1.5rem" }}>
        vSphere annotation
      </Title>
      {annotation ? (
        <VmVSphereAnnotationDisplay annotation={annotation} variant="detail" />
      ) : (
        <div style={{ marginTop: "0.5rem" }}>–</div>
      )}
    </>
  );
};
