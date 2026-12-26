import historyFile from "../../data/history.json" with { type: "json" };

/** Everything since 1900. The page asks for it only when someone wants to see it. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(historyFile.earthquakes);
}
