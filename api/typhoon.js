import { runPhilippinesTyphoonCheck } from "../lib/typhoonCheck.js";
import { createTyphoonStatusGetter } from "../lib/typhoonStatus.js";
import { loadTyphoonStatus, saveTyphoonStatus } from "../lib/typhoonStore.js";

const getTyphoonStatus = createTyphoonStatusGetter({
  load: loadTyphoonStatus,
  save: saveTyphoonStatus,
  check: runPhilippinesTyphoonCheck,
});

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const data = await getTyphoonStatus();
  res.setHeader(
    "Cache-Control",
    data.status === "error" ? "s-maxage=30" : "s-maxage=60, stale-while-revalidate=300",
  );
  return res.status(200).json(data);
}
