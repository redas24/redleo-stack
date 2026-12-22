// The Cloudflare Worker (backend). It only runs for /api/*; the React page is served as static files.
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { hashText } from "./lib/hash";
import { PORTS, searchPorts } from "./lib/ports";

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true, service: "redas23-netsec-tools" }));

// GET /api/ports?q=ssh
app.get("/api/ports", (c) => {
  const q = c.req.query("q") ?? "";
  return c.json({ query: q, results: q ? searchPorts(q) : PORTS });
});

// POST /api/hash with {"text":"hello"}
app.post(
  "/api/hash",
  bodyLimit({ maxSize: 100 * 1024, onError: (c) => c.json({ error: "Body is over 100 KB" }, 413) }),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const text = (body as { text?: unknown } | null)?.text;
    if (typeof text !== "string") return c.json({ error: 'Send JSON like {"text":"hello"}' }, 400);
    return c.json(await hashText(text));
  },
);

app.notFound((c) => c.json({ error: "Not found" }, 404));

export default app;
