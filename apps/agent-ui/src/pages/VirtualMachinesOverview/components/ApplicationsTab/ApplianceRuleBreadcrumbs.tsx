import { Breadcrumb, BreadcrumbItem, Title } from "@patternfly/react-core";
import type React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resolveReturnTo } from "./applianceRuleRoutes";

interface ApplianceRuleBreadcrumbsProps {
  current: string;
  pageTitle: string;
}

export const ApplianceRuleBreadcrumbs: React.FC<
  ApplianceRuleBreadcrumbsProps
> = ({ current, pageTitle }) => {
  const [searchParams] = useSearchParams();
  const rulesListHref = resolveReturnTo(searchParams);

  return (
    <>
      <Breadcrumb>
        <BreadcrumbItem>
          <Link to={rulesListHref}>Appliances</Link>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <Link to={rulesListHref}>Detection rules</Link>
        </BreadcrumbItem>
        <BreadcrumbItem isActive>{current}</BreadcrumbItem>
      </Breadcrumb>
      <Title headingLevel="h1" size="2xl" style={{ marginTop: "16px" }}>
        {pageTitle}
      </Title>
    </>
  );
};

ApplianceRuleBreadcrumbs.displayName = "ApplianceRuleBreadcrumbs";
