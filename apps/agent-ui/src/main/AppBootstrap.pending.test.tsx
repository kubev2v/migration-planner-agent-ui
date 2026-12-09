import { render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { getAgentApiClient } from "../api/agentApiClient";
import { createStore } from "../store/index";
import { AppBootstrap } from "./AppBootstrap";

describe("AppBootstrap with image upgrade pending", () => {
  beforeEach(() => {
    sessionStorage.setItem(
      "oma-image-upgrade-pending",
      JSON.stringify({
        targetVersion: "1.0.0",
        previousVersion: "v0.31.0",
        startedAt: 1,
      }),
    );
  });

  it("renders route content instead of an empty document", async () => {
    const store = createStore(getAgentApiClient());
    const router = createMemoryRouter(
      [
        {
          path: "/report",
          element: <div data-testid="report-route">report</div>,
        },
      ],
      { initialEntries: ["/report"] },
    );

    render(
      <StrictMode>
        <Provider store={store}>
          <AppBootstrap>
            <RouterProvider router={router} />
          </AppBootstrap>
        </Provider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("report-route")).toBeInTheDocument();
    });
  });
});
