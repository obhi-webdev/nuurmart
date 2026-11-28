import ImageKit, { toFile } from "@imagekit/nodejs";
import { ProductMediaModel } from "./product-media.model.js";
import { ProductModel } from "./product.model.js";

function client() {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

  if (!privateKey) {
    throw new Error(
      "IMAGEKIT_PRIVATE_KEY is not configured"
    );
  }

  return new ImageKit({ privateKey });
}

export async function uploadProductMedia(
  buffer: Buffer,
  filename: string
) {
  const result = await client().files.upload({
    file: await toFile(buffer, filename),
    fileName: filename,
    folder: "/nuurmart/products",
    useUniqueFileName: true
  });

  if (!result.url || !result.fileId) {
    throw new Error("ImageKit returned incomplete metadata");
  }

  const media = await ProductMediaModel.create({
    url: result.url,
    fileId: result.fileId,
    filePath: result.filePath || ""
  });

  return {
    url: media.url,
    fileId: media.fileId,
    filename,
    size: buffer.length,
    mimeType: "image/webp"
  };
}

export async function validateProductImages(
  images: string[]
) {
  for (const url of images) {
    if (url.startsWith("/")) {
      continue;
    }

    const record = await ProductMediaModel.exists({
      url
    });

    if (!record) {
      return false;
    }
  }

  return true;
}

export async function deleteProductMedia(
  url: string
): Promise<"deleted" | "in_use" | "not_managed"> {
  const media = await ProductMediaModel.findOne({
    url
  });

  if (!media) {
    return "not_managed";
  }

  // Never remove a file still referenced by a product.
  const referenced = await ProductModel.exists({
    images: url
  });

  if (referenced) {
    return "in_use";
  }

  await client().files.delete(media.fileId);

  await ProductMediaModel.deleteOne({
    _id: media._id,
    fileId: media.fileId
  });

  return "deleted";
}

export async function cleanupRemovedImages(
  previous: string[],
  current: string[]
) {
  const removed = [...new Set(previous)].filter(
    url => !current.includes(url)
  );

  const result = {
    deleted: 0,
    retained: 0,
    failed: 0
  };

  for (const url of removed) {
    try {
      const status = await deleteProductMedia(url);

      if (status === "deleted") {
        result.deleted++;
      } else {
        result.retained++;
      }
    } catch (error) {
      result.failed++;
      console.error(
        "ImageKit cleanup failed:",
        error instanceof Error ? error.message : error
      );
    }
  }

  return result;
}
