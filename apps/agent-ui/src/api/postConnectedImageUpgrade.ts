import { ResponseError } from "@openshift-migration-advisor/agent-sdk";
import { parseApiError } from "../common/parseApiError";
import { getConfigurationBasePath } from "./agentApiClient";

/**
 * Connected-mode image upgrade: POST /image-upgrades with no body. The OpenAPI
 * client requires a multipart `file` parameter, so this uses fetch directly.
 */
export async function postConnectedImageUpgrade(): Promise<void> {
  const response = await fetch(`${getConfigurationBasePath()}/image-upgrades`, {
    method: "POST",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new ResponseError(response);
  }
}

export async function postConnectedImageUpgradeOrThrow(): Promise<void> {
  try {
    await postConnectedImageUpgrade();
  } catch (err) {
    if (err instanceof ResponseError) {
      throw new Error(await parseApiError(err));
    }
    throw err;
  }
}
