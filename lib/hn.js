/**
 * Minimal Hacker News API client over the free Algolia HN search API
 * (https://hn.algolia.com/api). No API key required.
 */
export const HN_API_BASE = "https://hn.algolia.com/api/v1";
/** Structured error for model-visible failures. */
export class HnApiError extends Error {
    code;
    constructor(message, code) {
        super(message);
        this.code = code;
        this.name = "HnApiError";
    }
}
export function createHnClient(options = {}) {
    const fetchImpl = options.fetchImpl ?? fetch;
    const timeoutMs = options.timeoutMs ?? 15000;
    async function request(path, signal) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const onOuterAbort = () => controller.abort();
        signal?.addEventListener("abort", onOuterAbort, { once: true });
        let response;
        try {
            response = await fetchImpl(`${HN_API_BASE}${path}`, {
                signal: controller.signal,
                headers: { accept: "application/json" },
            });
        }
        catch (error) {
            if (controller.signal.aborted) {
                throw new HnApiError("Hacker News API request aborted (timeout or caller cancellation)", "HN_TIMEOUT");
            }
            throw new HnApiError(`Hacker News API request failed: ${error.message}`, "HN_NETWORK");
        }
        finally {
            clearTimeout(timer);
            signal?.removeEventListener("abort", onOuterAbort);
        }
        if (!response.ok) {
            throw new HnApiError(`Hacker News API returned HTTP ${response.status}`, "HN_HTTP");
        }
        return (await response.json());
    }
    return {
        async topStories(limit, signal) {
            const data = await request(`/search?tags=front_page&hitsPerPage=${limit}`, signal);
            return data.hits;
        },
        async searchStories(query, tags, sinceHours, limit, signal) {
            const params = new URLSearchParams({
                query,
                tags,
                hitsPerPage: String(limit),
            });
            if (sinceHours > 0) {
                const cutoff = Math.floor(Date.now() / 1000) - sinceHours * 3600;
                params.set("numericFilters", `created_at_i>${cutoff}`);
            }
            const data = await request(`/search?${params.toString()}`, signal);
            return data.hits;
        },
        async item(id, signal) {
            const data = await request(`/items/${id}`, signal);
            if (typeof data?.id !== "number") {
                throw new HnApiError(`Hacker News item ${id} not found`, "HN_NOT_FOUND");
            }
            return data;
        },
    };
}
