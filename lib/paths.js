// Keep client playback controls independent of server-only metadata helpers.
export const titlePath = (type, id) => `/${type === "tv" ? "tv" : "movie"}/${id}`;
export function playPath(type, id, season, episode) {
  const base = `/play?id=${encodeURIComponent(id)}&type=${type === "tv" ? "tv" : "movie"}`;
  return type === "tv" ? `${base}&season=${season || 1}&episode=${episode || 1}` : base;
}
