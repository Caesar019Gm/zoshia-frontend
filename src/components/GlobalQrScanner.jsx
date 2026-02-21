  // src/components/GlobalQrScanner.jsx
  import { useCallback } from "react";
  import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";
  import { postCheckin } from "../services/checkinService";

  export default function GlobalQrScanner({ enabled = true, onResult }) {
    const onToken = useCallback(
      async (token) => {
        try {
          const data = await postCheckin(token);
          onResult?.({ ok: true, data });
        } catch (err) {
          const apiErr = err?.response?.data || null;
          onResult?.({
            ok: false,
            error: apiErr?.error || err?.message || "checkin_failed",
            detail: apiErr || null,
          });
        }
      },
      [onResult]
    );

    useHardwareQrKeyboard({ onToken, enabled });

    return null;
  }
