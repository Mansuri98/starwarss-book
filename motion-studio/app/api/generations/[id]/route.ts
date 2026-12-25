import { z } from "zod";
import { deleteProject, HttpError, refreshProject } from "@/lib/server/generations";
import { withUser } from "@/lib/server/handler";

// The poll that sees a finished job also copies the file to storage.
export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

async function readId({ params }: Ctx) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) throw new HttpError(404, "This video no longer exists.");
  return id.data;
}

export const GET = (_: Request, ctx: Ctx) =>
  withUser(async ({ env, db, user }) => Response.json(await refreshProject(env, db, user.id, await readId(ctx))));

export const DELETE = (_: Request, ctx: Ctx) =>
  withUser(async ({ db, user }) => {
    await deleteProject(db, user.id, await readId(ctx));
    return new Response(null, { status: 204 });
  });
