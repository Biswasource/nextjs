import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getCollections } from "@/lib/mongodb";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 },
      );
    }

    const { users } = await getCollections();
    const user = await users.findOne({ email });
    const validPassword = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!user || !validPassword) {
      return NextResponse.json(
        { message: "Email or password is incorrect." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });

    await setSessionCookie(response, user._id.toString());

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to log in right now." },
      { status: 500 },
    );
  }
}
