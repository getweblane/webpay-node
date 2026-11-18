/**
 * A query string in the API's bracket syntax: an array is `types[]=a&
 * types[]=b`, an object `created[gte]=…`; `undefined` is left out. `""` when
 * nothing is sent, else `?…`.
 */
export function toQueryString(
  query: Record<string, unknown> | undefined,
): string {
  if (query === undefined) return "";
  const search = new URLSearchParams();
  const scalar = (value: unknown): string => {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return String(value);
    }
    throw new TypeError(
      `A query parameter must be a string, a number or a boolean, not ${typeof value}.`,
    );
  };
  for (const [name, value] of Object.entries(query)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) search.append(`${name}[]`, scalar(item));
    } else if (typeof value === "object" && value !== null) {
      for (const [member, item] of Object.entries(value)) {
        if (item !== undefined)
          search.append(`${name}[${member}]`, scalar(item));
      }
    } else {
      search.append(name, scalar(value));
    }
  }
  const text = search.toString();
  return text === "" ? "" : `?${text}`;
}

/** A path segment: an id, percent-encoded. */
export function pathParam(value: string): string {
  if (typeof value !== "string" || value === "") {
    throw new TypeError("An id must be a non-empty string.");
  }
  return encodeURIComponent(value);
}
