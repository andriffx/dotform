import NextImage from "next/image";
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { ChevronDown, Frame, ImagePlus, Palette, ScanLine, Shapes, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { initialDesign, type Design } from "./qr-artwork";

const patterns = [
  ["square", "Square"], ["dots", "Dots"], ["rounded", "Rounded"],
  ["extra-rounded", "Soft"], ["classy", "Classy"], ["classy-rounded", "Fluid"],
] as const;

const presets = [
  { name: "Classic", pattern: "square", corners: "square", eyes: "square", ink: "#161616", paper: "#ffffff" },
  { name: "Soft Press", pattern: "rounded", corners: "extra-rounded", eyes: "dot", ink: "#202020", paper: "#f4f1e9" },
  { name: "Halftone", pattern: "dots", corners: "dot", eyes: "dot", ink: "#161616", paper: "#ffffff" },
] as const;

function PatternMark({ pattern }: { pattern: Design["pattern"] }) {
  return <span className="pattern-mark" data-pattern={pattern} aria-hidden><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>;
}

function DesignSection({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <details className="design-section">
      <summary>{icon}<span>{title}</span><ChevronDown size={16} className="section-chevron" aria-hidden /></summary>
      <div className="design-section-body">{children}</div>
    </details>
  );
}

type DesignProps = { design: Design; setDesign: Dispatch<SetStateAction<Design>> };

export function DesignEditor({ design, setDesign }: DesignProps) {
  const [logoError, setLogoError] = useState("");
  const [logoName, setLogoName] = useState("");
  const [draggingLogo, setDraggingLogo] = useState(false);
  const uploadVersion = useRef(0);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const uploadControl = useRef<HTMLInputElement>(null);
  const browseControl = useRef<HTMLButtonElement>(null);
  const removeControl = useRef<HTMLButtonElement>(null);
  const moveLogoFocus = useRef(false);
  const update = <K extends keyof Design>(key: K, value: Design[K]) => setDesign({ ...design, [key]: value });

  useEffect(() => {
    if (!moveLogoFocus.current) return;
    moveLogoFocus.current = false;
    (design.logo ? removeControl.current : browseControl.current)?.focus();
  }, [design.logo]);

  function resetDesign() {
    uploadVersion.current++;
    setLogoError("");
    setLogoName("");
    setDesign(initialDesign);
    resetDialog.current?.close();
  }

  function removeLogo() {
    uploadVersion.current++;
    moveLogoFocus.current = true;
    setLogoName("");
    update("logo", "");
  }

  async function upload(file?: File) {
    if (!file) return;
    const version = ++uploadVersion.current;
    setLogoError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setLogoError("Choose a PNG, JPEG, or WebP file up to 5 MB.");
      return;
    }
    const source = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      if (version !== uploadVersion.current) return;
      const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const logo = canvas.toDataURL("image/png");
      setLogoName(file.name);
      moveLogoFocus.current = document.activeElement === browseControl.current;
      setDesign((current) => ({ ...current, logo, correction: "H" }));
    } catch {
      if (version === uploadVersion.current) setLogoError("This image could not be read.");
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  return (
    <div className="design-controls">
      <div className="preset-grid" role="group" aria-label="Design presets">
        {presets.map(({ name, ...preset }) => (
          <Button
            className="preset-button" variant="outline" key={name}
            aria-pressed={design.fill === "solid" && !design.transparent && Object.entries(preset).every(([key, value]) => design[key as keyof Design] === value)}
            onClick={() => setDesign({ ...design, ...preset, fill: "solid", transparent: false })}
          >
            <span className="preset-swatch" style={{ color: preset.ink, background: preset.paper }}><PatternMark pattern={preset.pattern} /></span>
            {name}
          </Button>
        ))}
      </div>
      <DesignSection title="Modules & corners" icon={<Shapes size={17} aria-hidden />}>
        <div className="pattern-grid" role="group" aria-label="Module pattern">
          {patterns.map(([pattern, label]) => (
            <Button variant="outline" key={pattern} className="pattern-button" aria-pressed={design.pattern === pattern} onClick={() => update("pattern", pattern)}>
              <PatternMark pattern={pattern} />{label}
            </Button>
          ))}
        </div>
        <div className="two-cols">
          <div className="field-label">
            <label htmlFor="corner-frames">Corner frames</label>
            <Select id="corner-frames" value={design.corners} onValueChange={(value) => update("corners", value)}
              options={[["square", "Square"], ["extra-rounded", "Rounded"], ["dot", "Circle"]]} />
          </div>
          <div className="field-label">
            <label htmlFor="corner-eyes">Corner eyes</label>
            <Select id="corner-eyes" value={design.eyes} onValueChange={(value) => update("eyes", value)}
              options={[["square", "Square"], ["rounded", "Rounded"], ["dot", "Circle"]]} />
          </div>
        </div>
      </DesignSection>
      <DesignSection title="Colors & background" icon={<Palette size={17} aria-hidden />}>
        <div className="field-label">
          <label htmlFor="module-fill">Module fill</label>
          <Select id="module-fill" value={design.fill} onValueChange={(value) => update("fill", value)}
            options={[["solid", "Solid"], ["linear", "Linear gradient"], ["radial", "Radial gradient"]]} />
        </div>
        <div className="two-cols">
          <label className="field-label">Ink color <Input type="color" value={design.ink} onChange={(event) => update("ink", event.target.value)} /></label>
          {design.fill !== "solid" && <label className="field-label">Gradient end <Input type="color" value={design.inkEnd} onChange={(event) => update("inkEnd", event.target.value)} /></label>}
          {design.fill === "linear" && <label className="field-label">Angle ({design.angle}°) <Input type="range" min={0} max={360} value={design.angle} onChange={(event) => update("angle", +event.target.value)} /></label>}
          <label className="field-label">Background <Input type="color" disabled={design.transparent} value={design.paper} onChange={(event) => update("paper", event.target.value)} /></label>
        </div>
        <label className="check-label"><input type="checkbox" checked={design.transparent} onChange={(event) => update("transparent", event.target.checked)} /> Transparent background</label>
      </DesignSection>
      <DesignSection title="Center logo" icon={<ImagePlus size={17} aria-hidden />}>
        {design.logo ? (
          <>
            <div className="logo-selection">
              <NextImage unoptimized src={design.logo} width={40} height={40} alt="" />
              <span className="truncate" title={logoName}>{logoName}</span>
              <Button ref={removeControl} variant="ghost" size="icon" aria-label="Remove logo" title="Remove logo" onClick={removeLogo}>
                <X size={17} aria-hidden />
              </Button>
            </div>
            <label className="field-label">Logo size ({design.logoSize}%) <Input type="range" min={10} max={50} value={design.logoSize} onChange={(event) => update("logoSize", +event.target.value)} /></label>
          </>
        ) : (
          <>
            <input
              ref={uploadControl} type="file" accept="image/png,image/jpeg,image/webp" hidden
              onChange={({ currentTarget }) => {
                const file = currentTarget.files?.[0];
                currentTarget.value = "";
                void upload(file);
              }}
            />
            <Button
              ref={browseControl} className="logo-dropzone" variant="ghost" data-dragging={draggingLogo}
              aria-label="Browse files for a logo" aria-describedby="logo-file-types"
              onClick={() => uploadControl.current?.click()}
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes("Files")) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
                setDraggingLogo(true);
              }}
              onDragLeave={() => setDraggingLogo(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDraggingLogo(false);
                void upload(event.dataTransfer.files[0]);
              }}
            >
              <ImagePlus size={20} aria-hidden />
              <span>Drop a logo here or <span className="underline underline-offset-4">browse files</span></span>
              <span id="logo-file-types" className="field-hint">PNG, JPEG or WebP · up to 5 MB</span>
            </Button>
            {logoError && <p role="alert" className="error-message">{logoError}</p>}
          </>
        )}
      </DesignSection>
      <DesignSection title="Frame & caption" icon={<Frame size={17} aria-hidden />}>
        <div className="field-label">
          <label htmlFor="frame-style">Frame style</label>
          <Select id="frame-style" value={design.frame} onValueChange={(value) => update("frame", value)}
            options={[["none", "None"], ["outline", "Outline"], ["label", "Caption band"]]} />
        </div>
        <label className="field-label">Caption <Input maxLength={32} value={design.caption} placeholder="Scan me" onChange={(event) => update("caption", event.target.value)} /></label>
      </DesignSection>
      <DesignSection title="Error correction" icon={<ScanLine size={17} aria-hidden />}>
        <div className="field-label">
          <label htmlFor="recovery-level">Recovery level</label>
          <Select id="recovery-level" value={design.correction} onValueChange={(value) => update("correction", value)}
            options={[["L", "Low · 7%"], ["M", "Medium · 15%"], ["Q", "Quartile · 25%"], ["H", "High · 30%"]]} />
        </div>
        <p className="field-hint">Higher recovery helps a code scan when parts of it are obscured.</p>
      </DesignSection>
      <Button variant="ghost" size="sm" className="reset-button" aria-haspopup="dialog" onClick={() => resetDialog.current?.showModal()}>
        <SlidersHorizontal size={15} aria-hidden /> Reset design
      </Button>
      <dialog ref={resetDialog} className="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description">
        <h3 id="reset-title" className="text-xl font-semibold tracking-tight">Reset design?</h3>
        <p id="reset-description" className="section-description">Your design settings will return to their defaults. Your QR content will stay as it is.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2 text-sm">
          <Button variant="outline" onClick={() => resetDialog.current?.close()}>Cancel</Button>
          <Button onClick={resetDesign}>Reset design</Button>
        </div>
      </dialog>
    </div>
  );
}
