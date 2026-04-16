import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollections } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const user = await requireUser();
  const { id } = await context.params;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid task id." }, { status: 400 });
  }

  const body = (await request.json()) as { completed?: boolean };

  if (typeof body.completed !== "boolean") {
    return NextResponse.json(
      { message: "Completed must be true or false." },
      { status: 400 },
    );
  }

  const { tasks } = await getCollections();
  const result = await tasks.updateOne(
    {
      _id: new ObjectId(id),
      userId: new ObjectId(user.id),
    },
    {
      $set: {
        completed: body.completed,
        updatedAt: new Date(),
      },
    },
  );

  if (!result.matchedCount) {
    return NextResponse.json({ message: "Task not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireUser();
  const { id } = await context.params;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid task id." }, { status: 400 });
  }

  const { tasks } = await getCollections();
  const result = await tasks.deleteOne({
    _id: new ObjectId(id),
    userId: new ObjectId(user.id),
  });

  if (!result.deletedCount) {
    return NextResponse.json({ message: "Task not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
