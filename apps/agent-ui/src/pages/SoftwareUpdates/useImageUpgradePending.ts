import { useSyncExternalStore } from "react";
import {
  readImageUpgradePending,
  subscribeImageUpgradePending,
} from "./imageUpgradeSession";

export function useImageUpgradePending() {
  return useSyncExternalStore(
    subscribeImageUpgradePending,
    readImageUpgradePending,
    readImageUpgradePending,
  );
}
