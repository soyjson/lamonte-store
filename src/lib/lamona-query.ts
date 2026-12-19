import { api } from "./api";
import { endpoints } from "./endpoints";
import type { LamonaChatRequest, LamonaChatResponse } from "../types/api";

export const MAX_LAMONA_MESSAGE_LENGTH = 500;
export const MAX_LAMONA_HISTORY_TURNS = 8;

export async function sendLamonaMessage(
  payload: LamonaChatRequest,
): Promise<LamonaChatResponse> {
  return api<LamonaChatResponse>(endpoints.assistant.chat, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
