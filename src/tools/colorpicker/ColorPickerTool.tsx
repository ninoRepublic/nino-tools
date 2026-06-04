import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Pipette, Copy, Check, Crosshair } from "lucide-react";
import { useState, useCallback, useEffect } from "react";

interface ColorInfo {
  r: number;
  g: number;
  b: number;
  a: number;
  hex: string;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const v = max;
  const d = max - min;
  s = max === 0 ? 0 : d / max;
  if (max !== min) {
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) };
}

export function ColorPickerTool() {
  const [color, setColor] = useState<ColorInfo | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [error, setError] = useState("");

  const copyToClipboard = useCallback(async (text: string, format: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFormat(format);
      setTimeout(() => setCopiedFormat(null), 2000);
    } catch {
      console.error("Failed to copy");
    }
  }, []);

  const pickColor = useCallback(async () => {
    setError("");
    setIsPicking(true);
    try {
      await invoke("start_color_picker");
    } catch (err) {
      setError(err instanceof Error ? err.message : "启动取色失败");
      setIsPicking(false);
    }
  }, []);

  useEffect(() => {
    const unlistenPicked = listen<ColorInfo>("color-picked", (event) => {
      setColor(event.payload);
      setIsPicking(false);
    });
    const unlistenCancelled = listen("color-picker-cancelled", () => {
      setIsPicking(false);
    });
    return () => {
      unlistenPicked.then((fn) => fn());
      unlistenCancelled.then((fn) => fn());
    };
  }, []);

  if (!color) {
    return (
      <div className="tool-panel">
        <div className="coming-soon-item standalone">
          <Pipette size={22} aria-hidden="true" />
          <strong>屏幕取色</strong>
          <span>{error || (isPicking ? "取色中..." : "点击下方按钮开始取色")}</span>
        </div>
        <div className="color-picker-actions">
          <button
            className="primary-button"
            onClick={pickColor}
            disabled={isPicking}
            type="button"
          >
            <Crosshair size={16} aria-hidden="true" />
            {isPicking ? "取色中..." : "屏幕取色"}
          </button>
        </div>
      </div>
    );
  }

  const hsl = rgbToHsl(color.r, color.g, color.b);
  const hsv = rgbToHsv(color.r, color.g, color.b);

  const formats = [
    { name: "HEX", value: color.hex, format: "hex" },
    { name: "RGB", value: `rgb(${color.r}, ${color.g}, ${color.b})`, format: "rgb" },
    { name: "RGBA", value: `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a / 255})`, format: "rgba" },
    { name: "HSL", value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`, format: "hsl" },
    { name: "HSV", value: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`, format: "hsv" },
  ];

  return (
    <div className="tool-panel">
      <div className="vertical-layout">
        <div className="color-preview-section">
          <div className="color-preview-header">
            <h3>当前颜色</h3>
            <button
              className="primary-button"
              onClick={pickColor}
              disabled={isPicking}
              type="button"
            >
              <Crosshair size={16} aria-hidden="true" />
              {isPicking ? "取色中..." : "重新取色"}
            </button>
          </div>
          <div className="color-preview-container">
            <div className="color-preview" style={{ backgroundColor: color.hex }} />
            <div className="color-values">
              <div className="color-value-item">
                <span className="value-label">R</span>
                <span className="value">{color.r}</span>
              </div>
              <div className="color-value-item">
                <span className="value-label">G</span>
                <span className="value">{color.g}</span>
              </div>
              <div className="color-value-item">
                <span className="value-label">B</span>
                <span className="value">{color.b}</span>
              </div>
              <div className="color-value-item">
                <span className="value-label">A</span>
                <span className="value">{color.a}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="color-formats-section">
          <h3>颜色格式</h3>
          <div className="color-formats-list">
            {formats.map((item) => (
              <div key={item.format} className="color-format-item">
                <span className="format-name">{item.name}</span>
                <code className="format-value">{item.value}</code>
                <button
                  className="copy-button"
                  onClick={() => copyToClipboard(item.value, item.format)}
                  type="button"
                  title={`复制 ${item.name}`}
                >
                  {copiedFormat === item.format ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
