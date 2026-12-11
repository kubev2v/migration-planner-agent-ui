import { createSlice } from "@reduxjs/toolkit";

export interface ImageUpgradeState {
  /** Success toast on the virtual machines overview after a completed upgrade. */
  showUpgradeSuccessToast: boolean;
  upgradeSuccessVersion: string | null;
  /** User returned from restart gate after a host-reported failure. */
  showUpgradeFailedAfterRestart: boolean;
}

const initialState: ImageUpgradeState = {
  showUpgradeSuccessToast: false,
  upgradeSuccessVersion: null,
  showUpgradeFailedAfterRestart: false,
};

const imageUpgradeSlice = createSlice({
  name: "imageUpgrade",
  initialState,
  reducers: {
    imageUpgradeSucceeded: (state, action: { payload: string }) => {
      state.showUpgradeSuccessToast = true;
      state.upgradeSuccessVersion = action.payload;
      state.showUpgradeFailedAfterRestart = false;
    },
    dismissUpgradeSuccessToast: (state) => {
      state.showUpgradeSuccessToast = false;
      state.upgradeSuccessVersion = null;
    },
    imageUpgradeFailed: (state) => {
      state.showUpgradeFailedAfterRestart = true;
    },
    clearImageUpgradeFailed: (state) => {
      state.showUpgradeFailedAfterRestart = false;
    },
  },
});

export const {
  imageUpgradeSucceeded,
  dismissUpgradeSuccessToast,
  imageUpgradeFailed,
  clearImageUpgradeFailed,
} = imageUpgradeSlice.actions;

export const imageUpgradeReducer = imageUpgradeSlice.reducer;

type WithImageUpgrade = { imageUpgrade: ImageUpgradeState };

export const selectShowUpgradeSuccessToast = (
  state: WithImageUpgrade,
): boolean => state.imageUpgrade.showUpgradeSuccessToast;

export const selectUpgradeSuccessVersion = (
  state: WithImageUpgrade,
): string | null => state.imageUpgrade.upgradeSuccessVersion;

export const selectShowImageUpgradeFailedAlert = (
  state: WithImageUpgrade,
): boolean => state.imageUpgrade.showUpgradeFailedAfterRestart;
