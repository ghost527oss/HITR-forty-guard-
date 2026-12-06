import type { PlacementKind } from "../../planner/uhiFactors";

export const TOOL_ORDER: PlacementKind[] = ["tree_cluster", "water_station", "cool_roof", "garden"];

export interface LayerState {
  heat: boolean;
  wind: boolean;
  buildings: boolean;
  green: boolean;
  suggest: boolean;
  after: boolean;
}
