"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowDownToLine, CircleAlert, CircleCheck, Link2, LockKeyhole, Moon, ScanLine, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ContentEditor } from "./content-editor";
import { DesignEditor } from "./design-editor";
import { encodeContent, type ContentType, type Fields } from "./qr-content";
import { exportArtwork, initialDesign, renderArtwork, validateArtwork, type Design, type ExportFormat } from "./qr-artwork";
import { toggleTheme } from "./theme";

const formats = ["png", "svg", "jpeg", "webp", "pdf"] as const;

function BrandMark() {
  return <span className="brand-mark" aria-hidden><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>;
}

type Preview = {
  data: string;
  design: Design;
  scanSize: number;
  svg: string;
  url: string;
  status: "checking" | "verified" | "unreadable" | "error";
};

export function Dotform() {
  const [type, setType] = useState<ContentType>("url");
  const [values, setValues] = useState<Partial<Record<ContentType, Fields>>>({ url: { url: "https://example.com" } });
  const [design, setDesign] = useState(initialDesign);
  const [preview, setPreview] = useState<Preview>();
  const [format, setFormat] = useState<ExportFormat>("png");
  const [size, setSize] = useState(1024);
  const [downloading, setDownloading] = useState(false);
  const [exportError, setExportError] = useState("");
  const [startupProgress, setStartupProgress] = useState(0);
  const [introElapsed, setIntroElapsed] = useState(false);
  const fields = values[type] ?? {};
  const data = encodeContent(type, fields).toWellFormed();
  const scanSize = Math.min(size, 640);
  const current = preview?.data === data && preview.design === design && preview.scanSize === scanSize ? preview : undefined;
  const status = data ? current?.status ?? "checking" : "empty";
  const introReady = startupProgress === 100 && introElapsed;
  const introProgress = introReady ? 100 : Math.min(startupProgress, 90);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroElapsed(true), 1000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        if (!data) return;
        setStartupProgress((progress) => Math.max(progress, 30));
        const svg = await renderArtwork(data, design);
        if (!active) return;
        const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
        const artwork = { data, design, scanSize, svg, url } as const;
        setPreview({ ...artwork, status: "checking" });
        setStartupProgress((progress) => Math.max(progress, 70));
        const scanned = await validateArtwork(svg, data, scanSize).catch(() => false);
        if (active) setPreview({ ...artwork, status: scanned ? "verified" : "unreadable" });
      } catch {
        if (active) setPreview({ data, design, scanSize, svg: "", url: "", status: "error" });
      } finally {
        if (active) setStartupProgress(100);
      }
    }, 90);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [data, design, scanSize]);

  async function download() {
    if (!current?.svg || downloading) return;
    setExportError("");
    setDownloading(true);
    try {
      const blob = await exportArtwork(current.svg, format, size);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `dotform-${size}.${format}`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  const statusText = {
    empty: "Enter valid content to generate a code.",
    checking: "Checking scan…",
    verified: design.transparent ? "Preview scan verified on white" : "Preview scan verified",
    unreadable: "Couldn’t verify this design. Try stronger contrast or simpler shapes.",
    error: "Couldn’t generate this code. Try shorter content or a lower recovery level.",
  }[status];

  return (
    <div className="studio">
      <div className="studio-intro" data-ready={introReady} aria-hidden="true">
        <div className="intro-brand">
          <BrandMark />
          <span className="intro-name">Dotform.</span>
          <div className="intro-loading">
            <div className="intro-progress">
              <div style={{ width: `${introProgress}%` }} />
            </div>
            <span>{introProgress}%</span>
          </div>
        </div>
      </div>
      <header className="masthead" id="top">
        <div className="site-width masthead-inner">
          <a className="brand" href="./" aria-label="Dotform home">
            <BrandMark />
            Dotform<span className="brand-period">.</span>
          </a>
          <span className="masthead-label micro">QR DESIGN STUDIO</span>
          <Button variant="outline" size="icon" onClick={toggleTheme} aria-label="Toggle color theme" title="Toggle color theme">
            <Moon className="moon-icon" size={17} aria-hidden />
            <Sun className="sun-icon" size={17} aria-hidden />
          </Button>
        </div>
      </header>

      <main className="site-width workspace">
        <div className="hero">
          <p className="micro eyebrow"><span />EVERY DOT MATTERS</p>
          <h1>Small dots.<br />Endless possibilities.</h1>
          <p className="hero-description">Design QR codes that are as unique as what they connect. Beautifully crafted, effortlessly scanned, and entirely yours.</p>
        </div>

        <section className="editor-section content-section" aria-labelledby="content-heading">
          <div className="section-heading"><h2 id="content-heading">Content</h2></div>
          <p className="section-description">Choose what your QR code links to.</p>
          <ContentEditor
            type={type} fields={fields} setType={setType}
            update={(key, value) => setValues((previous) => ({ ...previous, [type]: { ...previous[type], [key]: value } }))}
          />
        </section>

        <aside className="preview-column" aria-labelledby="preview-heading">
          <div className="preview-panel">
            <div className="preview-header">
              <h2 className="micro" id="preview-heading"><ScanLine size={16} aria-hidden /> LIVE PREVIEW</h2>
              <span className="preview-type micro"><Link2 size={13} aria-hidden className={type === "url" ? "" : "hidden"} />{type}</span>
            </div>
            <div className="preview-stage">
              <div className="preview-target">
                <span className="crop crop-tl" /><span className="crop crop-tr" /><span className="crop crop-bl" /><span className="crop crop-br" />
                <div className="artboard" data-transparent={design.transparent}>
                  {current?.url ? <Image unoptimized src={current.url} width={640} height={640} alt="Generated QR code" />
                    : <ScanLine size={54} strokeWidth={1} aria-hidden />}
                </div>
              </div>
            </div>
            <div className="scan-status" role="status">
              {status === "verified" ? <CircleCheck size={16} aria-hidden /> : status === "error" || status === "unreadable" ? <CircleAlert size={16} aria-hidden /> : <ScanLine size={16} aria-hidden />}
              <span>{statusText}</span>
              <span className="scan-live micro" aria-hidden><i />LIVE</span>
            </div>
            <section className="export-panel" aria-labelledby="export-heading">
              <h2 id="export-heading">Export</h2>
              <div className="export-options">
                <div>
                  <p className="micro export-label" id="format-label">FORMAT</p>
                  <div className="format-group" role="group" aria-labelledby="format-label">
                    {formats.map((value) => <Button key={value} variant="outline" aria-pressed={value === format} onClick={() => { setFormat(value); setExportError(""); }}>{value.toUpperCase()}</Button>)}
                  </div>
                </div>
                <div className="resolution-field">
                  <label className="micro export-label" htmlFor="export-resolution">RESOLUTION</label>
                  <Select id="export-resolution" value={String(size)} onValueChange={(value) => { setSize(Number(value)); setExportError(""); }}
                    options={[256, 512, 1024, 2048, 4096].map((value) => [String(value), `${value} px`])} />
                </div>
              </div>
              <Button className="download-button" disabled={!current?.svg || downloading} onClick={download}>
                <ArrowDownToLine size={18} aria-hidden />{downloading ? "Preparing download…" : `Download ${format.toUpperCase()}`}
              </Button>
              {design.transparent && format === "jpeg" && <p className="export-note">JPEG uses a white background.</p>}
              {exportError && <p className="export-note" role="alert">{exportError}</p>}
            </section>
          </div>
          <p className="privacy"><LockKeyhole size={14} aria-hidden /> Your content stays in this browser.</p>
        </aside>
        <section className="editor-section design-editor" aria-labelledby="design-heading">
          <div className="section-heading"><h2 id="design-heading">Design</h2></div>
          <p className="section-description">Start with a preset or make it your own.</p>
          <DesignEditor design={design} setDesign={setDesign} />
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-width flex items-center justify-between gap-4">
          <p>© 2026 AndriTech</p>
          <a className="underline underline-offset-4 hover:text-(--ink)" href="#top">Back to top <span aria-hidden>↑</span></a>
        </div>
      </footer>
    </div>
  );
}
