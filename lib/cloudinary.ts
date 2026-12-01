import { v2 as cloudinary } from "cloudinary";

// Server-only module: it reads CLOUDINARY_API_SECRET. Never import it from a client component.
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

cloudinary.config({
  cloud_name: cloudName,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const base = `https://res.cloudinary.com/${cloudName}/image/upload`;

const pageName = (page: number) => `page-${String(page).padStart(3, "0")}`;

/** URL for a single magazine page (1-based), optimised, at width `w`. */
export function pageUrl(id: string, page: number, w: number): string {
  return `${base}/w_${w},q_auto,f_auto/${id}/${pageName(page)}.webp`;
}

export function pdfDownload(id: string): string {
  return `${base}/fl_attachment/${id}.pdf`;
}

export async function getPageCount(id: string): Promise<number> {
  const res = await cloudinary.api.resources({
    type: "upload",
    prefix: `${id}/page-`,
    max_results: 500,
  });
  const count = res.resources.length;
  if (count < 1) throw new Error("No pages found");
  return count;
}
