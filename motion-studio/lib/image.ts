export type StartFrame = { blob: Blob; url: string; width: number; height: number };

const MAX_EDGE = 2048;

/** Applies camera rotation, shrinks big photos and drops metadata such as location. */
export async function prepareImage(file: File): Promise<StartFrame> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not an image. Use a JPG, PNG or WebP.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser cannot open that image. Save it as JPG or PNG and try again.");
  }
  if (Math.min(bitmap.width, bitmap.height) < 240) {
    throw new Error("That image is too small. Use one at least 240 pixels on its short side.");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff"; // JPEG has no transparency.
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92));
  if (!blob) throw new Error("Could not read that image. Try another one.");
  return { blob, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height };
}
