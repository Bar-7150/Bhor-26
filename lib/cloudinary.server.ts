import { v2 as cloudinary } from 'cloudinary';

// Server-only module: it reads CLOUDINARY_API_SECRET. Never import it from a client component.
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();

cloudinary.config({
  cloud_name: cloudName,
  api_key: process.env.CLOUDINARY_API_KEY?.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
  secure: true,
});

export async function getPageCount(id: string): Promise<number> {
  const res = await cloudinary.api.resources({
    type: 'upload',
    prefix: `${id}/page-`,
    max_results: 500,
  });
  const count = res.resources.length;
  if (count < 1) throw new Error('No pages found');
  return count;
}
