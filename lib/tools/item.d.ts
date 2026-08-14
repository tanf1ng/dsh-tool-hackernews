import type { HnClient } from "../hn.js";
export interface ItemConfig {
    maxComments: number;
    fetchTimeoutMs: number;
}
export declare function itemTool(client: HnClient, config: ItemConfig): import("@deepseek-ai/dsh-tools").ToolDefinition;
