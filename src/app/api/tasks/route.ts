import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollections } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { tasks } = await getCollections();
  const rows = await tasks
    .find({ userId: new ObjectId(user.id) })
    .sort({ createdAt: -1 })
    .toArray();

  return NextResponse.json({
    tasks: rows.map((task) => ({
      id: task._id.toString(),
      title: task.title,
      completed: task.completed,
      createdAt: task.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const user = await requireUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { title?: string };
  const title = body.title?.trim();

  if (!title || title.length > 120) {
    return NextResponse.json(
      { message: "Task title must be between 1 and 120 characters." },
      { status: 400 },
    );
  }

  const now = new Date();
  const { tasks } = await getCollections();
  const taskId = new ObjectId();
  const result = await tasks.insertOne({
    _id: taskId,
    userId: new ObjectId(user.id),
    title,
    completed: false,
    createdAt: now,
    updatedAt: now,
  });

  return NextResponse.json(
    {
      task: {
        id: result.insertedId.toString(),
        title,
        completed: false,
        createdAt: now.toISOString(),
      },
    },
    { status: 201 },
  );
}
