import { NextRequest, NextResponse } from "next/server";

const production = process.env.NODE_ENV === "production";
const cookieName = production ? "__Host-docya-partner" : "docya-partner";
const noStore = { "Cache-Control": "private, no-store" };
const apiBase = (process.env.PARTNER_API_BASE || process.env.NEXT_PUBLIC_API_BASE ||
  "https://docya-railway-production.up.railway.app").replace(/\/+$/, "");
const uuid = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const patientPath = new RegExp(`^patients(?:/${uuid})?$`, "i");
const documentPath = new RegExp(`^consultations/${uuid}/documents(?:/\\d+)?$`, "i");
const cancelSearchPath = new RegExp(`^consultations/${uuid}/cancel$`, "i");

function error(detail: string, status: number) {
  return NextResponse.json({ detail }, { status, headers: noStore });
}

function setSession(response: NextResponse, value: string, maxAge: number) {
  response.cookies.set(cookieName, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: production,
    path: "/",
    maxAge,
  });
}

async function forward(request: NextRequest, path: string) {
  const isRead = request.method === "GET";
  const login = path === "login" || path === "google";
  const publicPost = login || path === "applications";
  const canRead = path === "portal" || patientPath.test(path) || documentPath.test(path);
  const canWrite = publicPost || path === "logout" || path === "requests" || cancelSearchPath.test(path);
  if (isRead ? !canRead : !canWrite) return error("Ruta no disponible", 404);
  if (!isRead) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    const sameOrigin = host && (origin === `https://${host}` || (!production && origin === `http://${host}`));
    if (!sameOrigin) return error("Solicitud no válida", 403);
  }

  const session = request.cookies.get(cookieName)?.value;
  if (!session && !publicPost) return error("Ingresá al portal", 401);

  const url = new URL(`${apiBase}/monitoreo/partner-portal${path === "portal" ? "" : `/${path}`}`);
  for (const name of ["offset", "kind"]) {
    const value = request.nextUrl.searchParams.get(name);
    if (value !== null) url.searchParams.set(name, value);
  }

  let body: string | undefined;
  if (!isRead && path !== "logout") {
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return error("Solicitud no válida", 415);
    }
    body = await request.text();
    if (body.length > 16000) return error("La solicitud es demasiado extensa", 413);
  }

  try {
    const upstream = await fetch(url, {
      method: request.method,
      headers: {
        ...(session && !publicPost ? { Authorization: `Bearer ${session}` } : {}),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body,
      cache: "no-store",
      redirect: "error",
    });
    if (!upstream.ok) {
      const data: { detail?: unknown } | null = await upstream.json().catch(() => null);
      const response = error(
        typeof data?.detail === "string" && upstream.status < 500 && !(publicPost && upstream.status === 404)
          ? data.detail : "El portal no está disponible en este momento.",
        upstream.status,
      );
      if (!publicPost && upstream.status === 401) setSession(response, "", 0);
      return response;
    }
    if (login) {
      const data = await upstream.json();
      if (typeof data.access_token !== "string" || !data.access_token) {
        return error("No se pudo iniciar sesión", 502);
      }
      const response = new NextResponse(null, { status: 204, headers: noStore });
      setSession(response, data.access_token, 8 * 60 * 60);
      return response;
    }
    if (path === "logout") {
      const response = new NextResponse(null, { status: 204, headers: noStore });
      setSession(response, "", 0);
      return response;
    }

    const headers = new Headers(noStore);
    const attachment = upstream.headers.get("content-disposition");
    headers.set("X-Content-Type-Options", "nosniff");
    if (attachment?.startsWith("attachment;") && documentPath.test(path)) {
      headers.set("Content-Disposition", attachment);
      headers.set("Content-Security-Policy", "sandbox");
      headers.set("Content-Type", upstream.headers.get("content-type") || "application/octet-stream");
    } else {
      headers.set("Content-Type", "application/json");
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    return error("No pudimos conectarnos con el portal. Volvé a intentar.", 502);
  }
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: Context) {
  return forward(request, (await context.params).path.join("/"));
}

export const POST = GET;
