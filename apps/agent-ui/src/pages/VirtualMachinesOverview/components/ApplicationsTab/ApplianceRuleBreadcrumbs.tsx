import { Breadcrumb, BreadcrumbItem } from "@patternfly/react-core";
import type React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resolveReturnTo } from "./applianceRuleRoutes";

interface ApplianceRuleBreadcrumbsProps {
  current: string;
}

export const ApplianceRuleBreadcrumbs: React.FC<
  ApplianceRuleBreadcrumbsProps
> = ({ current }) => {
  const [searchParams] = useSearchParams();
  const rulesListHref = resolveReturnTo(searchParams);

  return (
    <Breadcrumb>
      <BreadcrumbItem>
        <Link to={rulesListHref}>Appliances</Link>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <Link to={rulesListHref}>Detection rules</Link>
      </BreadcrumbItem>
      <BreadcrumbItem isActive>{current}</BreadcrumbItem>
    </Breadcrumb>
  );
};

ApplianceRuleBreadcrumbs.displayName = "ApplianceRuleBreadcrumbs";
