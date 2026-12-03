// Reads and writes data/catalog.json and the images under public/images/generated.
// The admin runs only under `next dev`: production hosting has a read-only filesystem,
// so new pieces reach the live site by committing these files and deploying.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Catalog, Entry } from "../tryon";

const ROOT = process.cwd();
const CATALOG = path.join(ROOT, "data", "catalog.json");
const PUBLIC = path.join(ROOT, "public");
const GENERATED = "/images/generated";

export function adminEnabled() {
  return process.env.NODE_ENV === "development";
}

export function newId() {
  return randomUUID().slice(0, 8);
}

export async function readCatalog(): Promise<Catalog> {
  try {
    return JSON.parse(await readFile(CATALOG, "utf8")) as Catalog;
  } catch {
    return { entries: [] };
  }
}

// Several generations finish at once and each one appends a shot, so writes go one at a time.
let queue: Promise<unknown> = Promise.resolve();

export function mutate<T>(fn: (catalog: Catalog) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const catalog = await readCatalog();
    const result = await fn(catalog);
    await mkdir(path.dirname(CATALOG), { recursive: true });
    const tmp = `${CATALOG}.tmp`;
    await writeFile(tmp, JSON.stringify(catalog, null, 2) + "\n");
    await rename(tmp, CATALOG);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function getEntry(id: string): Promise<Entry | undefined> {
  return (await readCatalog()).entries.find((e) => e.id === id);
}

// Saved as WebP: models answer with large PNGs and JPEGs, and these files are committed.
export async function saveImage(entryId: string, name: string, buffer: Buffer) {
  const dir = path.join(PUBLIC, GENERATED, entryId);
  await mkdir(dir, { recursive: true });
  const webp = await sharp(buffer).rotate().webp({ quality: 86 }).toBuffer();
  await writeFile(path.join(dir, `${name}.webp`), webp);
  return `${GENERATED}/${entryId}/${name}.webp`;
}

export async function removeImage(publicPath: string) {
  if (!publicPath.startsWith(GENERATED + "/")) return;
  await rm(path.join(PUBLIC, publicPath), { force: true });
}

export async function removeEntryFiles(entryId: string) {
  await rm(path.join(PUBLIC, GENERATED, entryId), { recursive: true, force: true });
}

// Any image in /public as a data URL, to send to a model as the reference.
export async function asDataUrl(publicPath: string) {
  const file = path.join(PUBLIC, publicPath);
  if (!file.startsWith(PUBLIC)) throw new Error("Bad path");
  const ext = path.extname(file).slice(1).toLowerCase();
  const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : `image/${ext}`;
  return `data:${mime};base64,${(await readFile(file)).toString("base64")}`;
}
