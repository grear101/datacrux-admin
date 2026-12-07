"use client";

import { useEffect, useRef, useState } from "react";
import {
  Product,
  getProducts,
  getApiKey,
  getAdCopyUsage,
  generateAdCopy,
  ApiError,
} from "@/lib/api";
import { NodeLoader } from "@/components/NodeLoader";

const inputClass =
  "w-full rounded-lg bg-surface-50 border border-card-border px-4 py-2.5 text-ink-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition";
const labelClass = "block text-sm text-ink-500 mb-1.5";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-card-border bg-card shadow-sm p-5 mb-6">
      <h2 className="font-display text-sm font-semibold text-ink-500 mb-4">{title}</h2>
      {children}
    </div>
  );
}

export default function MarketingToolsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Ad copy
  const [adCopyProductId, setAdCopyProductId] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [caption, setCaption] = useState("");
  const [generating, setGenerating] = useState(false);
  const [usageToday, setUsageToday] = useState<number | null>(null);
  const [dailyLimit, setDailyLimit] = useState<number | null>(null);
  const [captionCopied, setCaptionCopied] = useState(false);

  // QR code
  const [qrProductId, setQrProductId] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // UTM builder
  const [utmProductId, setUtmProductId] = useState("");
  const [utmSource, setUtmSource] = useState("instagram");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [utmLinkCopied, setUtmLinkCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    getProducts()
      .then(setProducts)
      .catch(() => {
        /* non-critical */
      });
    getApiKey()
      .then((r) => setApiKey(r.apiKey))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load your API key."));
    getAdCopyUsage()
      .then((u) => {
        setUsageToday(u.usedToday);
        setDailyLimit(u.limit);
      })
      .catch(() => {
        /* non-critical */
      });
  }, []);

  function buildLink(productId: string, extraParams: Record<string, string> = {}) {
    if (!apiKey) return "";
    const params = new URLSearchParams({ key: apiKey, ...extraParams });
    if (productId) params.set("product", productId);
    return `${origin}/chat?${params.toString()}`;
  }

  async function handleGenerateCaption() {
    if (!adCopyProductId) return;
    setGenerating(true);
    setError(null);
    try {
      const result = await generateAdCopy(adCopyProductId, platform);
      setCaption(result.caption);
      setUsageToday(result.usedToday);
      setDailyLimit(result.limit);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't generate a caption.");
    } finally {
      setGenerating(false);
    }
  }

  function handleCopyCaption() {
    navigator.clipboard.writeText(caption);
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 2000);
  }

  useEffect(() => {
    if (!canvasRef.current || !apiKey) return;
    const link = buildLink(qrProductId);
    if (!link) return;
    import("qrcode")
      .then((QRCode) => {
        QRCode.toCanvas(canvasRef.current, link, { width: 220, margin: 1 }, () => {
          /* ignore render errors silently - the canvas just stays blank */
        });
      })
      .catch(() => {
        /* qrcode package not installed yet - canvas stays blank */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrProductId, apiKey, origin]);

  function handleDownloadQr() {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "amara-qr-code.png";
    a.click();
  }

  const utmLink = buildLink(utmProductId, {
    utm_source: utmSource,
    utm_medium: "social",
    ...(utmCampaign ? { utm_campaign: utmCampaign } : {}),
  });

  function handleCopyUtmLink() {
    navigator.clipboard.writeText(utmLink);
    setUtmLinkCopied(true);
    setTimeout(() => setUtmLinkCopied(false), 2000);
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Marketing Tools</h1>
      <p className="text-ink-500 text-sm mt-1 mb-6">
        AI-written captions, scannable QR codes, and tagged links for tracking which campaign actually
        brings in customers.
      </p>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-6">{error}</p>
      )}

      <Section title="AI ad caption">
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Product</label>
            <select value={adCopyProductId} onChange={(e) => setAdCopyProductId(e.target.value)} className={inputClass}>
              <option value="">Choose a product…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Platform</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={inputClass}>
              <option>Instagram</option>
              <option>Facebook</option>
              <option>TikTok</option>
              <option>WhatsApp status</option>
            </select>
          </div>

          {dailyLimit != null && (
            <p className="text-xs text-ink-400">{usageToday} / {dailyLimit} captions used today</p>
          )}

          <button
            onClick={handleGenerateCaption}
            disabled={!adCopyProductId || generating}
            className="rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-60 text-white text-sm font-medium px-4 py-2.5 transition"
          >
            {generating ? "Writing…" : "Generate caption"}
          </button>

          {caption && (
            <div className="rounded-lg bg-surface-50 border border-card-border p-3">
              <p className="text-sm text-ink-900 whitespace-pre-wrap mb-3">{caption}</p>
              <button
                onClick={handleCopyCaption}
                className="text-sm rounded-lg border border-card-border hover:bg-card text-ink-900 px-3 py-1.5 transition"
              >
                {captionCopied ? "Copied!" : "Copy caption"}
              </button>
            </div>
          )}
        </div>
      </Section>

      <Section title="QR code">
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Link to (optional product)</label>
            <select value={qrProductId} onChange={(e) => setQrProductId(e.target.value)} className={inputClass}>
              <option value="">General chat (no specific product)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          {apiKey === null ? (
            <NodeLoader label="Loading…" />
          ) : (
            <div className="flex flex-col items-center gap-3">
              <canvas ref={canvasRef} className="rounded-lg border border-card-border bg-white p-2" />
              <button
                onClick={handleDownloadQr}
                className="text-sm rounded-lg border border-card-border hover:bg-surface-50 text-ink-900 px-4 py-2 transition"
              >
                Download PNG
              </button>
            </div>
          )}
        </div>
      </Section>

      <Section title="Tagged link builder">
        <p className="text-sm text-ink-400 mb-4">
          Pairs with your Tracking &amp; Marketing integrations (set up under Storefront) - a tagged link
          lets your analytics tell which source an order actually came from.
        </p>
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Product (optional)</label>
            <select value={utmProductId} onChange={(e) => setUtmProductId(e.target.value)} className={inputClass}>
              <option value="">No specific product</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Source</label>
              <select value={utmSource} onChange={(e) => setUtmSource(e.target.value)} className={inputClass}>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="flyer">Flyer / offline</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Campaign name (optional)</label>
              <input
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="e.g. november-sale"
                className={inputClass}
              />
            </div>
          </div>

          {utmLink && (
            <>
              <p className="font-mono text-xs break-all text-ink-700 bg-surface-50 border border-card-border rounded-lg px-3 py-2">
                {utmLink}
              </p>
              <button
                onClick={handleCopyUtmLink}
                className="rounded-lg bg-blue-500 hover:bg-blue-400 text-white text-sm font-medium px-4 py-2 transition"
              >
                {utmLinkCopied ? "Copied!" : "Copy link"}
              </button>
            </>
          )}
        </div>
      </Section>
    </div>
  );
}
