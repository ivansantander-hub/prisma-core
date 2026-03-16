import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

/**
 * Middleware usa getToken (next-auth/jwt) para no cargar auth.ts en Edge.
 * auth.ts usa Prisma en callbacks y Prisma no es compatible con Edge Runtime.
 */
export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
  });
  const isSignedIn = !!token;
  const isAuthPage = req.nextUrl.pathname.startsWith("/auth/");

  if (isAuthPage) {
    if (isSignedIn) return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }
  if (!isSignedIn) {
    const signInUrl = new URL("/auth/signin", req.url);
    signInUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
