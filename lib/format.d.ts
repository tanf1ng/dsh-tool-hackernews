/**
 * Model-facing text formatting for HN payloads. Pure functions: the rendered
 * text is the canonical tool value the model reads.
 */
import type { HnComment, HnItem, HnStoryHit } from "./hn.js";
/** Stable story link: the external URL when present, else the HN thread. */
export declare function storyLink(story: HnStoryHit): string;
/** "3h ago" style relative time from an ISO timestamp. */
export declare function relativeTime(iso?: string): string;
/** One story as a compact markdown bullet. */
export declare function formatStory(story: HnStoryHit): string;
/** Numbered list of stories with a header line. */
export declare function formatStories(stories: HnStoryHit[]): string;
/**
 * Format an item (story) plus a bounded top-level comment tree.
 * Comments are indented by depth; a comment budget protects the context.
 */
export declare function formatItem(item: HnItem, maxComments: number): {
    text: string;
    shown: number;
    total: number;
};
/** Total comment count including all descendants. */
export declare function countComments(comments?: HnComment[]): number;
