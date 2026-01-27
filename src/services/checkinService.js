//src/services/checkinService.js
import apiClient from "../api/client";

export async function postCheckin(qrToken) {
  const value = String(qrToken || "").trim();
  if (!value) {
    const err = new Error("qr_token_required");
    err.code = "qr_token_required";
    throw err;
  }

  const res = await apiClient.post("/checkin", { qrToken: value });
  return res.data;
}
