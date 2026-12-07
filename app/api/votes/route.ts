import {
  sameOrigin,
  visitorKey,
  rateLimit,
} from "../../../lib/security/request";
import { uuid } from "../../../lib/security/tokens";
import { queueRequest } from "../../../lib/queue/store";
import { modulesReady } from "../../../lib/modules";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "Request not allowed." }, { status: 403 });
  if (!(await modulesReady()))
    return Response.json(
      { error: "Voting is not available yet." },
      { status: 503 },
    );
  try {
    const data = await request.json();
    const id = uuid(data.id);
    if (
      !Number.isInteger(data.score) ||
      data.score < 1 ||
      data.score > 5 ||
      !Number.isInteger(data.revision) ||
      data.revision < 1
    )
      return Response.json(
        { error: "Choose a score from 1 to 5." },
        { status: 400 },
      );
    if (!(await rateLimit("vote", 30)))
      return Response.json(
        { error: "Please wait a minute before voting again." },
        { status: 429 },
      );
    const result = await queueRequest("rpc/joke_cast_vote", "POST", {
      p_entry: id,
      p_voter: await visitorKey(),
      p_score: data.score,
      p_revision: data.revision,
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      {
        error:
          "Vote not saved. The joke may have changed; refresh and try again.",
      },
      { status: 400 },
    );
  }
}
