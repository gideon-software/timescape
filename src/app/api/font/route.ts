import { NextResponse } from "next/server";
import { SUPPORTED_FONT_FAMILIES } from "@/lib/calendar/types";

const ALLOWED_FAMILIES = new Set<string>(SUPPORTED_FONT_FAMILIES);
const ALLOWED_WEIGHTS = new Set<string>(["400", "700"]);

// In-memory cache keyed by `${family}:${weight}`
const fontCache = new Map<string, ArrayBuffer>();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const family = (searchParams.get("family") || "").trim();
  const weight = (searchParams.get("weight") || "400").trim();

  if (!ALLOWED_FAMILIES.has(family) || !ALLOWED_WEIGHTS.has(weight)) {
    return NextResponse.json(
      { error: "Unsupported font family or weight." },
      { status: 400 }
    );
  }

  const cacheKey = `${family}:${weight}`;
  const cached = fontCache.get(cacheKey);
  if (cached) {
    return new NextResponse(cached, {
      status: 200,
      headers: {
        "Content-Type": "font/ttf",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  try {
    const encodedFamily = encodeURIComponent(family).replace(/%20/g, "+");
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@${weight}&display=swap`;

    // Use a minimal User-Agent so Google Fonts returns TTF rather than WOFF2
    const cssRes = await fetch(cssUrl, {
      headers: { "User-Agent": "Mozilla/4.0" },
    });
    if (!cssRes.ok) {
      return NextResponse.json(
        { error: "Failed to fetch font stylesheet." },
        { status: 502 }
      );
    }

    const css = await cssRes.text();
    const match = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/i);
    if (!match || !match[1]) {
      return NextResponse.json(
        { error: "TTF font asset not found for requested family." },
        { status: 502 }
      );
    }

    const ttfUrl = match[1];
    const ttfRes = await fetch(ttfUrl);
    if (!ttfRes.ok) {
      return NextResponse.json(
        { error: "Failed to download TTF font binary." },
        { status: 502 }
      );
    }

    const buffer = await ttfRes.arrayBuffer();
    fontCache.set(cacheKey, buffer);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "font/ttf",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("Font proxy error:", err);
    return NextResponse.json({ error: "Font proxy error." }, { status: 500 });
  }
}
