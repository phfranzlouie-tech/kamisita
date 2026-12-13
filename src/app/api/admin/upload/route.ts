import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { storeImage } from "@/lib/storage";

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  try { return NextResponse.json({ url: await storeImage(file, "catalog") }); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
