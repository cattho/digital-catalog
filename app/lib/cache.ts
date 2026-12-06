export const NO_STORE_CACHE_CONTROL =
  "no-store, no-cache, must-revalidate, private";

export const NO_STORE_HEADERS = {
  "Cache-Control": NO_STORE_CACHE_CONTROL,
  Pragma: "no-cache",
  Expires: "0",
} as const;

export function applyNoStoreHeaders(headers: Headers) {
  headers.set("Cache-Control", NO_STORE_CACHE_CONTROL);
  headers.set("Pragma", "no-cache");
  headers.set("Expires", "0");
}
