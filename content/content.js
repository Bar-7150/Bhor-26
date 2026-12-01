import { buildEditionPages, getMagazinePdfUrl } from '@/lib/cloudinary';

const edition2026 = buildEditionPages('2026', 1400);

export const pages = Object.fromEntries(
  edition2026.map((page) => {
    if (page.isCover) return ['cover', page.imageUrl];
    if (page.isBackCover) return ['backCover', page.imageUrl];
    return [`Page${page.pageNumber - 1}`, page.imageUrl];
  })
);

export const pdf = {
  pdf: getMagazinePdfUrl('2026'),
};

export const pageList = edition2026.map((page) => page.imageUrl);

export default pages;
