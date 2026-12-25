import { mayGenerate } from "@/lib/server/env";
import { createProject, HttpError, listProjects } from "@/lib/server/generations";
import { withUser } from "@/lib/server/handler";
import { createSchema } from "@/lib/types";

export const maxDuration = 60;

export const GET = () => withUser(async ({ db, user }) => Response.json(await listProjects(db, user.id)));

export const POST = (req: Request) =>
  withUser(async ({ env, db, user }) => {
    if (!mayGenerate(env.allowedEmails, user.email)) {
      throw new HttpError(403, "This studio is private. Ask its owner to add your email.");
    }
    const input = createSchema.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new HttpError(400, input.error.issues[0]?.message ?? "Check the settings.");
    return Response.json(await createProject(env, db, user.id, input.data), { status: 201 });
  });
