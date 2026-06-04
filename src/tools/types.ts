import type React from "react";

export type ToolIcon = "network" | "codec" | "hash" | "token" | "screen" | "security";

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  category: string;
  icon: ToolIcon;
  component: React.ComponentType;
}
