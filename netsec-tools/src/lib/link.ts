// Addresses such as /#subnet?ip=10.0.0.1%2F24. Everything after "#" stays in the browser:
// it is never sent to the server, so shared inputs do not end up in any log.

export type Params = [name: string, value: string][];

export interface ToolProps {
  /** Inputs from the address. Empty when the tool is opened from the menu. */
  params: URLSearchParams;
}

export function parseHash(hash: string): { id: string; params: URLSearchParams } {
  const [id, ...rest] = hash.replace(/^#/, "").split("?");
  return { id, params: new URLSearchParams(rest.join("?")) };
}

export function buildHash(id: string, params: Params): string {
  const query = new URLSearchParams(params).toString();
  return query ? `#${id}?${query}` : `#${id}`;
}
