export const MAX_SEARCH_LENGTH = 100;

export const cleanSearchQuery = (q) => {
    if (typeof q !== "string") return null;
    const text = q.trim();
    return text && text.length <= MAX_SEARCH_LENGTH ? text : null;
};

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");