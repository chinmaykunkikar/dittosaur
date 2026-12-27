import type { PictureMatch } from "@/lib/match/find";
import { apiForm } from "@/lib/queries/client";

export function postPicture(file: File, sourceId: number): Promise<PictureMatch> {
  const body = new FormData();
  body.append("file", file);
  body.append("sourceId", String(sourceId));
  return apiForm("/api/match", body);
}
