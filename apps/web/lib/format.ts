export const pretty = (s?: string) => (s ? s.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "");
