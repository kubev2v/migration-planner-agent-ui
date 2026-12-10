import type { DefaultApiInterface } from "./agentApi";
import { getConfigurationBasePath } from "./agentApiClient";

/** Workaround: access SDK configuration.basePath (not exposed on DefaultApiInterface). */
export type ApiWithConfig = DefaultApiInterface & {
  configuration?: { basePath?: string };
};

export function getAgentApiBasePath(agentApi?: DefaultApiInterface): string {
  return (
    (agentApi as ApiWithConfig | undefined)?.configuration?.basePath ||
    getConfigurationBasePath()
  );
}
