import { sameOrigin } from "../../../../lib/security/request";
import {
  identity,
  saveMemberSession,
  ensureProfile,
} from "../../../../lib/account/auth";
import { modulesReady } from "../../../../lib/modules";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  if (!(await modulesReady()))
    return Response.json(
      { error: "Accounts are not available yet." },
      { status: 503 },
    );
  try {
    const { token } = await request.json();
    if (typeof token !== "string" || token.length > 8192) throw new Error();
    const user = await identity(token);
    if (!user)
      return Response.json(
        { error: "Confirmation expired. Request a new email." },
        { status: 401 },
      );
    await saveMemberSession(token);
    await ensureProfile(user);
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Unable to confirm your account." },
      { status: 400 },
    );
  }
}
