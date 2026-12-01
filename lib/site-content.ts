import { randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export type SitePhoto = {
  id: string;
  fileName: string;
  src: string;
  alt: string;
  uploadedAt: string;
};

export type SiteNews = {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  publishedAt: string;
  coverPhotoId: string | null;
};

export type SiteContent = { news: SiteNews[]; photos: SitePhoto[] };

const contentPath = path.join(process.cwd(), "data", "site-content.json");
let writeQueue: Promise<unknown> = Promise.resolve();

export async function readSiteContent(): Promise<SiteContent> {
  const raw = await readFile(contentPath, "utf8");
  const parsed = JSON.parse(raw) as Partial<SiteContent>;
  return {
    news: Array.isArray(parsed.news) ? parsed.news : [],
    photos: Array.isArray(parsed.photos) ? parsed.photos : [],
  };
}

export function updateSiteContent<T>(mutate: (content: SiteContent) => T | Promise<T>): Promise<T> {
  const update = writeQueue.then(async () => {
    const content = await readSiteContent();
    const result = await mutate(content);
    const temporaryPath = `${contentPath}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(content, null, 2)}\n`, "utf8");
    await rename(temporaryPath, contentPath);
    return result;
  });
  writeQueue = update.catch(() => undefined);
  return update;
}
