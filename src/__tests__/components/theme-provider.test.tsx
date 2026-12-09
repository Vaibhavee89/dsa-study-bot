import { describe, it, expect } from "vitest";
import { useEffect } from "react";
import { render, act } from "@testing-library/react";
import { ThemeProvider } from "@/components/theme-provider";

describe("ThemeProvider", () => {
  it("does not remount its children after it mounts", async () => {
    // A remount wipes page state (e.g. text typed before hydration finished).
    let mounts = 0;
    function Probe() {
      useEffect(() => {
        mounts++;
      }, []);
      return <div>probe</div>;
    }

    await act(async () => {
      render(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });

    expect(mounts).toBe(1);
  });
});
