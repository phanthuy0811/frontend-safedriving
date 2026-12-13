const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const MEDIA_PATH = "/driverguard-media/";

/**
 * Ảnh MinIO được Caddy phục vụ qua HTTPS tại `${API}/driverguard-media/...`
 * (Edge -> Cloudflare -> Caddy -> minio:9000).
 * Bản ghi cũ trong DB còn lưu link http://<IP>:9000/driverguard-media/..., trang HTTPS
 * không được nhúng ảnh HTTP (Mixed Content), nên đổi các link đó sang địa chỉ API HTTPS.
 */
export function getProxiedImageUrl(rawUrl?: string | null): string {
  if (!rawUrl) return "";

  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  const mediaIndex = trimmed.indexOf(MEDIA_PATH);
  if (
    trimmed.startsWith("http://") &&
    mediaIndex !== -1 &&
    API_BASE_URL.startsWith("https://")
  ) {
    return `${API_BASE_URL.replace(/\/+$/, "")}${trimmed.slice(mediaIndex)}`;
  }

  return trimmed;
}
