"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    if (theme === "light") {
      setTheme("dark");
    } else if (theme === "dark") {
      setTheme("system");
    } else {
      setTheme("light");
    }
  };

  // Like the design, show the theme you would switch to.
  const getIcon = () =>
    theme === "dark" ? (
      <Sun className="h-5 w-5" />
    ) : (
      <Moon className="h-5 w-5" />
    );

  const getLabel = () => {
    if (theme === "system") return "System";
    if (theme === "dark") return "Dark";
    return "Light";
  };

  return (
    <Button
      variant="outline"
      size="icon"
      className="h-10 w-10 rounded-md bg-surface-container-low text-muted-foreground hover:bg-surface-container hover:text-foreground"
      onClick={toggleTheme}
      title={`Current: ${getLabel()}. Click to toggle.`}
    >
      {getIcon()}
      <span className="sr-only">Toggle theme ({getLabel()})</span>
    </Button>
  );
}
