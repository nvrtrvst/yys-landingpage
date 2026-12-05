import { z } from "zod";

const uploadUrl = (extension: string) => z.string().regex(new RegExp(`^/uploads/[a-zA-Z0-9_-]+\\.(${extension})$`, "i"), "Unggah file melalui CMS terlebih dahulu.");

export const workSchema = z.object({
  unit_id: z.number().int().positive(),
  title: z.string().trim().min(3).max(255),
  description: z.string().trim().max(5000).nullable().optional(),
  category: z.string().trim().max(100).nullable().optional(),
  author_name: z.string().trim().max(120).nullable().optional(),
  class_name: z.string().trim().max(100).nullable().optional(),
  file_url: uploadUrl("webp|png|pdf"),
  media_type: z.enum(["image", "pdf"]),
  cover_url: uploadUrl("webp|png").nullable().optional(),
  status: z.enum(["draft", "published"]),
}).refine((data) => data.file_url.toLowerCase().endsWith(".pdf") === (data.media_type === "pdf"), {
  message: "Jenis file tidak sesuai dengan media karya.",
  path: ["media_type"],
});

export type WorkInput = z.infer<typeof workSchema>;
