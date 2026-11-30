import fs from "node:fs";
import path from "node:path";

import {
  GALLERY_CATEGORIES,
  createTemporaryDirectory,
  findAlbum,
  formatPath,
  imageIdIsSafe,
  inspectImage,
  albumIdIsSafe,
} from "./gallery-lib.ts";
import { OPTIMIZATION_VERSION, optimizeImage } from "./image-optimizer.ts";

function usage(): never {
  console.error("Usage: bun run gallery:add <image> --album <album-id> [--category travel|blog|random|screenshots] [--id <image-id>]");
  process.exit(1);
}

function argumentValue(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function createAlbumTemplate(
  albumDirectory: string,
  albumId: string,
  coverId: string,
  category: string,
): void {
  const albumPath = path.join(albumDirectory, "index.md");
  if (fs.existsSync(albumPath)) return;
  fs.writeFileSync(
    albumPath,
    `---
title: ${albumId}
summary:
cover: ${coverId}
category: ${category}
startDate:
endDate:
published: false
---

Add an album summary.
`,
    "utf8",
  );
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const inputPath = args.find((arg) => !arg.startsWith("-"));
  const albumId = argumentValue(args, "--album");
  const category = argumentValue(args, "--category") || "random";
  const requestedId = argumentValue(args, "--id");
  if (!inputPath || !albumId || !albumIdIsSafe(albumId)) usage();
  if (!(GALLERY_CATEGORIES as readonly string[]).includes(category)) usage();
  if (requestedId && (!imageIdIsSafe(requestedId) || requestedId === "index")) usage();
  if (!fs.existsSync(inputPath)) throw new Error(`Input image does not exist: ${inputPath}`);

  const album = findAlbum(albumId);
  if (!album) {
    throw new Error(`Unknown album: ${albumId}. Add it to gallery/albums.json first.`);
  }
  const imageDirectory = album.directory;
  const id = requestedId || path.basename(inputPath, path.extname(inputPath));
  if (!imageIdIsSafe(id) || id === "index") usage();
  const destinationPath = path.join(imageDirectory, `${id}.jpg`);
  const sidecarPath = path.join(imageDirectory, `${id}.md`);
  if (fs.existsSync(destinationPath) || fs.existsSync(sidecarPath)) {
    throw new Error(`Gallery image already exists: ${albumId}/${id}`);
  }

  fs.mkdirSync(imageDirectory, { recursive: true });
  createAlbumTemplate(imageDirectory, albumId, id, category);

  const temporaryDirectory = createTemporaryDirectory("gallery-add-");
  const temporaryPath = path.join(temporaryDirectory, `${id}.jpg`);
  try {
    const output = await optimizeImage(inputPath);
    fs.writeFileSync(temporaryPath, output.data);

    const inspection = await inspectImage(temporaryPath);
    if (inspection.metadataReasons.length) {
      throw new Error(
        `sanitised output still contains ${inspection.metadataReasons.join(", ")}`,
      );
    }
    fs.renameSync(temporaryPath, destinationPath);
    fs.writeFileSync(
      sidecarPath,
      `---
title:
alt:
takenAt:
location:
published: false
featured: false
optimized: true
optimizationVersion: "${OPTIMIZATION_VERSION}"
---

Write a caption for this photo.
`,
      "utf8",
    );
    console.log(`Added sanitised master: ${formatPath(destinationPath)}`);
    console.log(`Created caption sidecar: ${formatPath(sidecarPath)}`);
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
