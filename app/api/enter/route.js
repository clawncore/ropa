import { NextResponse } from "next/server";

export async function POST(request) {
  const form = await request.formData();
  const guess = String(form.get("word") || "").trim().toLowerCase();
  const word = String(process.env.PAGE_WORD || "").trim().toLowerCase();

  if (!word) {
    return NextResponse.redirect(new URL("/?error=config", request.url));
  }

  if (guess !== word) {
    return NextResponse.redirect(new URL("/?error=wrong", request.url));
  }

  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set("three_years_open", "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 2,
  });
  return response;
}
