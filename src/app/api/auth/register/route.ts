import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollections } from "@/lib/mongodb";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };
    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { message: "Please enter a name, valid email, and 6+ character password." },
        { status: 400 },
      );
    }

    const { users } = await getCollections();
    const existingUser = await users.findOne({ email });

    if (existingUser) {
      return NextResponse.json(
        { message: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = new ObjectId();
    const result = await users.insertOne({
      _id: userId,
      name,
      email,
      passwordHash,
      createdAt: new Date(),
    });
    const response = NextResponse.json({
      user: {
        id: result.insertedId.toString(),
        name,
        email,
      },
    });

    await setSessionCookie(response, result.insertedId.toString());

    return response;
  } catch (error) {
    const isDuplicateEmail =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000;

    return NextResponse.json(
      {
        message: isDuplicateEmail
          ? "An account with this email already exists."
          : "Unable to create the account right now.",
      },
      { status: isDuplicateEmail ? 409 : 500 },
    );
  }
}
