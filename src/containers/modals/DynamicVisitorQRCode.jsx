import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { QRCodeCanvas } from "qrcode.react";
import { BiQr, BiRefresh } from "react-icons/bi";
import { getVisitorDynamicQr } from "../../api";

const FALLBACK_REFRESH_SECONDS = 30;
const ERROR_RETRY_SECONDS = 10;

// Renders the rotating token from /visitors/dynamic_qr as a QR image.
// Only mounted for companies 56 and 57; other companies keep ViewerQRCode.
const DynamicVisitorQRCode = ({
  visitorId,
  onClose,
  embedded = false,
  size = 214,
  fallbackQrUrl,
}) => {
  const [token, setToken] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(FALLBACK_REFRESH_SECONDS);
  const [expiresAt, setExpiresAt] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    if (!visitorId) return;

    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const response = await getVisitorDynamicQr(visitorId);
      const data = response?.data || {};
      if (!data.token) throw new Error("Missing token in dynamic QR response");
      if (requestId !== requestRef.current) return;

      setToken(data.token);
      const refresh = Number(data.refresh_in);
      const waitSeconds = refresh > 0 ? refresh : FALLBACK_REFRESH_SECONDS;
      setExpiresAt(Date.now() + waitSeconds * 1000);
      setSecondsLeft(waitSeconds);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setToken("");
      setError("Live QR is temporarily unavailable.");
      setExpiresAt(Date.now() + ERROR_RETRY_SECONDS * 1000);
      setSecondsLeft(ERROR_RETRY_SECONDS);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [visitorId]);

  useEffect(() => {
    load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  useEffect(() => {
    if (!expiresAt) return undefined;

    const tick = () =>
      setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    tick();

    const interval = window.setInterval(tick, 500);
    const timeout = window.setTimeout(load, Math.max(0, expiresAt - Date.now()));

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [expiresAt, load]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const content = (
    <div className="flex flex-col items-center gap-3">
      <div className="w-64 h-64 border rounded-lg shadow flex items-center justify-center bg-white">
        {token ? (
          <QRCodeCanvas value={token} size={size} level="H" includeMargin />
        ) : (
          <span className="text-sm text-gray-500 px-4 text-center">
            {loading ? "Loading QR..." : error}
          </span>
        )}
      </div>

      <p className="text-xs text-gray-500">
        {token ? `Refreshes in ${secondsLeft}s` : "Retrying shortly..."}
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={load}
          className="border border-black rounded-lg px-3 py-1 flex items-center gap-1 hover:bg-gray-100"
        >
          <BiRefresh /> Refresh now
        </button>
        {fallbackQrUrl && (
          <a
            href={fallbackQrUrl}
            target="_blank"
            rel="noreferrer"
            className="border border-gray-400 rounded-lg px-3 py-1 flex items-center gap-1 hover:bg-gray-100"
          >
            <BiQr /> Static QR
          </a>
        )}
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
      <div className="bg-white rounded-xl p-6 w-[400px] relative shadow-xl">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-xl font-bold"
        >
          ✕
        </button>
        <h3 className="text-center font-semibold text-lg mb-4">Live QR Code</h3>
        {content}
      </div>
    </div>
  );
};

DynamicVisitorQRCode.propTypes = {
  visitorId: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
    .isRequired,
  onClose: PropTypes.func,
  embedded: PropTypes.bool,
  size: PropTypes.number,
  fallbackQrUrl: PropTypes.string,
};

export default DynamicVisitorQRCode;
