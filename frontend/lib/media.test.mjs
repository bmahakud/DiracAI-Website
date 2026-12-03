import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { API_URL } from "./config.js";
import {
  DEFAULT_MEDIA_FALLBACK,
  createFilePreviewUrl,
  isBackendMediaPath,
  isFrontendPublicPath,
  resolveMediaPreview,
  resolveMediaUrl,
  revokeFilePreviewUrl,
} from "./media.ts";

const EXPECTED_ORIGIN = String(API_URL)
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/+api$/i, "")
  .replace(/\/+$/, "");

test("resolveMediaUrl preserves absolute http and https URLs unchanged", () => {
  assert.equal(
    resolveMediaUrl("https://cdn.example.com/image.jpg"),
    "https://cdn.example.com/image.jpg"
  );
  assert.equal(
    resolveMediaUrl("https://cdn.example.com/api/image.jpg?v=2#hero"),
    "https://cdn.example.com/api/image.jpg?v=2#hero"
  );
  assert.equal(
    resolveMediaUrl("http://localhost:8000/media/a.jpg"),
    "http://localhost:8000/media/a.jpg"
  );
  assert.equal(
    resolveMediaUrl("https://sgp1.digitaloceanspaces.com/edrspace/edrcontainer1/team/a.jpg?v=1"),
    "https://sgp1.digitaloceanspaces.com/edrspace/edrcontainer1/team/a.jpg?v=1"
  );
});

test("resolveMediaUrl preserves protocol-relative, blob, and data URLs", () => {
  assert.equal(
    resolveMediaUrl("//cdn.example.com/assets/logo.png"),
    "//cdn.example.com/assets/logo.png"
  );
  assert.equal(
    resolveMediaUrl("blob:http://localhost:3000/1234-5678-90ab"),
    "blob:http://localhost:3000/1234-5678-90ab"
  );
  assert.equal(
    resolveMediaUrl("data:image/png;base64,iVBORw0KGgo="),
    "data:image/png;base64,iVBORw0KGgo="
  );
});

test("resolveMediaUrl resolves /media/... and backend-relative keys against normalized backend origin", () => {
  assert.equal(
    resolveMediaUrl("/media/team/a.jpg"),
    `${EXPECTED_ORIGIN}/media/team/a.jpg`
  );
  assert.equal(
    resolveMediaUrl("/media/products/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "http://127.0.0.1:8000/media/products/a.jpg"
  );
  assert.equal(
    resolveMediaUrl("/media/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000/"),
    "http://127.0.0.1:8000/media/a.jpg"
  );
  assert.equal(
    resolveMediaUrl("/media/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000/api"),
    "http://127.0.0.1:8000/media/a.jpg"
  );
  assert.equal(
    resolveMediaUrl("/media/a.jpg", DEFAULT_MEDIA_FALLBACK, "https://diracai.com/api/"),
    "https://diracai.com/media/a.jpg"
  );
  assert.equal(
    resolveMediaUrl("/media/a.jpg", DEFAULT_MEDIA_FALLBACK, ""),
    `${EXPECTED_ORIGIN}/media/a.jpg`
  );
  assert.equal(
    resolveMediaUrl("team/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000/api"),
    "http://127.0.0.1:8000/team/a.jpg"
  );
  assert.equal(
    resolveMediaUrl("certificates/iso.png", DEFAULT_MEDIA_FALLBACK, "https://diracai.com/"),
    "https://diracai.com/certificates/iso.png"
  );
  assert.equal(
    resolveMediaUrl("GIS-services/2.png", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000/"),
    "http://127.0.0.1:8000/GIS-services/2.png"
  );
});

test("resolveMediaUrl preserves known and unknown frontend root-relative paths", () => {
  assert.equal(resolveMediaUrl("/placeholder.svg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"), "/placeholder.svg");
  assert.equal(resolveMediaUrl("/office_images/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"), "/office_images/a.jpg");
  assert.equal(resolveMediaUrl("/homepage-projects/court.png", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"), "/homepage-projects/court.png");
  assert.equal(
    resolveMediaUrl("/hero%20background%20photos/about.png", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "/hero%20background%20photos/about.png"
  );
  assert.equal(resolveMediaUrl("/default-avatar.png"), "/default-avatar.png");
  assert.equal(resolveMediaUrl("/logo.png"), "/logo.png");
  assert.equal(resolveMediaUrl("/new-static-banner.png", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"), "/new-static-banner.png");
  assert.equal(resolveMediaUrl("/favicon.ico", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"), "/favicon.ico");
  assert.equal(resolveMediaUrl("/banners/example.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"), "/banners/example.jpg");

  assert.equal(isFrontendPublicPath("/office_images/a.jpg"), true);
  assert.equal(isFrontendPublicPath("/new-static-banner.png"), true);
  assert.equal(isFrontendPublicPath("/media/team/a.jpg"), false);
  assert.equal(isFrontendPublicPath("team/a.jpg"), false);
  assert.equal(isBackendMediaPath("/media/team/a.jpg"), true);
  assert.equal(isBackendMediaPath("team/a.jpg"), true);
  assert.equal(isBackendMediaPath("/banners/example.jpg"), false);
});

test("resolveMediaUrl preserves query strings, fragments, encoded chars, and spaces while collapsing pathname slashes", () => {
  assert.equal(
    resolveMediaUrl("/office_images/a.jpg#section//1", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "/office_images/a.jpg#section//1"
  );
  assert.equal(
    resolveMediaUrl("/media/a.jpg?next=https://example.com", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "http://127.0.0.1:8000/media/a.jpg?next=https://example.com"
  );
  assert.equal(
    resolveMediaUrl("/media/a.jpg#https://example.com", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "http://127.0.0.1:8000/media/a.jpg#https://example.com"
  );
  assert.equal(
    resolveMediaUrl("/media//Hero%20File%20(1).png?download=1#top//v2", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "http://127.0.0.1:8000/media/Hero%20File%20(1).png?download=1#top//v2"
  );
  assert.equal(
    resolveMediaUrl("/office_images//my image.jpg"),
    "/office_images/my image.jpg"
  );
  assert.equal(
    resolveMediaUrl("Hero Section Video//my video.mp4", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
    "http://127.0.0.1:8000/Hero Section Video/my video.mp4"
  );
});

test("resolveMediaUrl trims whitespace/backticks and handles empty, null, undefined, and custom fallbacks", () => {
  assert.equal(
    resolveMediaUrl("  `https://cdn.example.com/image.jpg`  "),
    "https://cdn.example.com/image.jpg"
  );
  assert.equal(
    resolveMediaUrl(" `/media//team//a.jpg` ", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000///"),
    "http://127.0.0.1:8000/media/team/a.jpg"
  );
  assert.equal(resolveMediaUrl("///office_images//a.jpg"), "/office_images/a.jpg");
  assert.equal(resolveMediaUrl(undefined), DEFAULT_MEDIA_FALLBACK);
  assert.equal(resolveMediaUrl(null), DEFAULT_MEDIA_FALLBACK);
  assert.equal(resolveMediaUrl(""), DEFAULT_MEDIA_FALLBACK);
  assert.equal(resolveMediaUrl("   ``  "), DEFAULT_MEDIA_FALLBACK);
  assert.equal(resolveMediaUrl(null, "/default-avatar.png"), "/default-avatar.png");
  assert.equal(resolveMediaUrl("   ", ""), "");
});

test("File preview helpers handle File objects and missing browser URL APIs safely", () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  let createCalls = 0;
  const revokedUrls = [];

  URL.createObjectURL = () => {
    createCalls += 1;
    return `blob:http://localhost:3000/mock-${createCalls}`;
  };
  URL.revokeObjectURL = (url) => {
    revokedUrls.push(url);
  };

  try {
    resolveMediaUrl("/media/team/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000");
    assert.equal(createCalls, 0);

    const mockFile = typeof File !== "undefined" ? new File(["abc"], "photo.png", { type: "image/png" }) : null;
    if (mockFile) {
      const preview = resolveMediaPreview(mockFile);
      assert.equal(preview.isObjectUrl, true);
      assert.equal(preview.url, "blob:http://localhost:3000/mock-1");
      assert.equal(createCalls, 1);

      const directUrl = createFilePreviewUrl(mockFile);
      assert.equal(directUrl, "blob:http://localhost:3000/mock-2");

      revokeFilePreviewUrl(preview.url);
      revokeFilePreviewUrl("/placeholder.svg");
      assert.deepEqual(revokedUrls, ["blob:http://localhost:3000/mock-1"]);

      // Simulate SSR / missing browser URL API
      URL.createObjectURL = undefined;
      assert.equal(createFilePreviewUrl(mockFile, "/fallback.png"), "/fallback.png");
      assert.deepEqual(resolveMediaPreview(mockFile, "/fallback.png"), {
        url: "/fallback.png",
        isObjectUrl: false,
      });
    }

    assert.deepEqual(
      resolveMediaPreview("/media/team/a.jpg", DEFAULT_MEDIA_FALLBACK, "http://127.0.0.1:8000"),
      {
        url: "http://127.0.0.1:8000/media/team/a.jpg",
        isObjectUrl: false,
      }
    );
  } finally {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }
});

test("Homepage hero and certificate media resolution handles null/empty values without empty src attributes", async () => {
  assert.equal(resolveMediaUrl(null, ""), "");
  assert.equal(resolveMediaUrl(undefined, ""), "");
  assert.equal(resolveMediaUrl("", ""), "");
  assert.equal(resolveMediaUrl("   `` ", ""), "");
  assert.equal(
    resolveMediaUrl(
      "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/certificates/incorporation.png",
      ""
    ),
    "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/certificates/incorporation.png"
  );
  assert.equal(
    resolveMediaUrl(
      "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/hero-images/ChatGPT_Image_Jul_10_2026_04_14_48_PM.png",
      ""
    ),
    "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/hero-images/ChatGPT_Image_Jul_10_2026_04_14_48_PM.png"
  );

  const pagePath = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../app/page.tsx");
  const pageSource = await fs.readFile(pagePath, "utf8");

  assert.equal(pageSource.includes("v.image_url ?? \"\""), false);
  assert.equal(pageSource.includes("v.video_url ?? \"\""), false);
  assert.equal(pageSource.includes("cert.photo.startsWith('http') ? cert.photo : `${API_URL}${cert.photo}`) : ''"), false);
  assert.equal(pageSource.includes("resolveMediaUrl("), true);
  assert.equal(pageSource.includes("src={heroImageSrc}"), true);
  assert.equal(pageSource.includes("src={heroVideoSrc}"), true);
  assert.equal(pageSource.includes("src={certPhotoSrc}"), true);
});
