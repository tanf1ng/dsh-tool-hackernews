/**
 * Model-facing text formatting for HN payloads. Pure functions: the rendered
 * text is the canonical tool value the model reads.
 */
import type { HnComment, HnItem, HnStoryHit } from "./hn.js";

/** Stable story link: the external URL when present, else the HN thread. */
export function storyLink(story: HnStoryHit): string {
  if (story.url && story.url.length > 0) return story.url;
  return `https://news.ycombinator.com/item?id=${story.objectID}`;
}

/** "3h ago" style relative time from an ISO timestamp. */
export function relativeTime(iso?: string): string {
  if (!iso) return "";
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - then) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(then).toISOString().slice(0, 10);
}

/** One story as a compact markdown bullet. */
export function formatStory(story: HnStoryHit): string {
  const title = story.title ?? `HN item ${story.objectID}`;
  const parts = [];
  if (story.points !== undefined) parts.push(`${story.points} points`);
  if (story.num_comments !== undefined) parts.push(`${story.num_comments} comments`);
  if (story.author) parts.push(`by ${story.author}`);
  const when = relativeTime(story.created_at);
  if (when) parts.push(when);
  const meta = parts.length > 0 ? ` — ${parts.join(", ")}` : "";
  return `- [${title}](${storyLink(story)})${meta} [HN thread](https://news.ycombinator.com/item?id=${story.objectID})`;
}

/** Numbered list of stories with a header line. */
export function formatStories(stories: HnStoryHit[]): string {
  if (stories.length === 0) return "No stories found.";
  const lines = stories.map(
    (story, index) => `${index + 1}. ${formatStory(story).replace(/^-\s/, "")}`,
  );
  return `${lines.join("\n")}\n\nStories are from Hacker News (news.ycombinator.com).`;
}

/** Strip HTML tags from comment text (Algolia returns HTML). */
function stripHtml(html: string): string {
  return html
    .replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (_, code: string) =>
      `\n\`\`\`\n${code.replace(/<[^>]*>/g, "")}\n\`\`\`\n`,
    )
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Format an item (story) plus a bounded top-level comment tree.
 * Comments are indented by depth; a comment budget protects the context.
 */
export function formatItem(
  item: HnItem,
  maxComments: number,
): { text: string; shown: number; total: number } {
  const lines: string[] = [];
  const title = item.title ?? `HN item ${item.id}`;
  const meta = [];
  if (item.points !== undefined) meta.push(`${item.points} points`);
  if (item.author) meta.push(`by ${item.author}`);
  const when = relativeTime(item.created_at);
  if (when) meta.push(when);
  lines.push(`# ${title}`);
  lines.push(
    `Link: ${item.url ?? `https://news.ycombinator.com/item?id=${item.id}`} (id ${item.id})`,
  );
  if (meta.length > 0) lines.push(meta.join(", "));
  if (item.text && item.text.trim().length > 0) {
    lines.push("", "## Story text", stripHtml(item.text));
  }

  const total = countComments(item.children);
  const children = item.children ?? [];
  if (children.length === 0) {
    lines.push("", "No comments yet.");
    return { text: lines.join("\n"), shown: 0, total: 0 };
  }
  lines.push("", `## Comments (${Math.min(total, maxComments)} of ${total} shown)`);
  let shown = 0;
  const walk = (comments: HnComment[], depth: number): void => {
    for (const comment of comments) {
      if (shown >= maxComments) return;
      shown += 1;
      const indent = "  ".repeat(depth);
      const author = comment.author ?? "anonymous";
      const whenC = relativeTime(comment.created_at);
      const header = whenC ? `${author} (${whenC})` : author;
      lines.push(`${indent}- **${header}**: ${comment.text ? stripHtml(comment.text) : "(deleted)"}`);
      if (comment.children && comment.children.length > 0) {
        walk(comment.children, depth + 1);
      }
    }
  };
  walk(children, 0);
  if (total > maxComments) {
    lines.push(`… and ${total - maxComments} more comments (use hn_item with a higher max_comments to see more).`);
  }
  return { text: lines.join("\n"), shown, total };
}

/** Total comment count including all descendants. */
export function countComments(comments?: HnComment[]): number {
  if (!comments) return 0;
  let total = 0;
  for (const comment of comments) {
    total += 1 + countComments(comment.children);
  }
  return total;
}
