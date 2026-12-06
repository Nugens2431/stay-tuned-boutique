import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { uploadImage, UploadError } from "@/lib/storage";

export async function POST(req: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const fd = await req.formData();
  const file = fd.get("file");
  const folder = String(fd.get("folder") ?? "products");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!["products", "categories", "content"].includes(folder)) return NextResponse.json({ error: "Bad folder" }, { status: 400 });
  try {
    const url = await uploadImage(file, folder as "products");
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof UploadError ? e.message : "Upload failed" }, { status: 400 });
  }
}
