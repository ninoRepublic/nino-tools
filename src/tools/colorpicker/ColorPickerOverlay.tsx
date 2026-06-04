import { useEffect, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";

interface ColorInfo {
  r: number;
  g: number;
  b: number;
  a: number;
  hex: string;
}

interface MagnifierData {
  image: string;
  color: ColorInfo;
}

const CAPTURE_SIZE = 21;
const ZOOM = 4;
const DISPLAY_SIZE = CAPTURE_SIZE * ZOOM;
const MAGNIFIER_RADIUS = DISPLAY_SIZE / 2;
const THROTTLE_MS = 40;
const CROSSHAIR_SIZE = 4;

export function ColorPickerOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const colorRef = useRef<ColorInfo>({ r: 0, g: 0, b: 0, a: 255, hex: "#000000" });
  const lastCaptureRef = useRef(0);
  const capturePendingRef = useRef(false);
  const imageLoadedRef = useRef(false);
  const animFrameRef = useRef(0);

  useEffect(() => {
    document.body.style.background = "transparent";
    document.body.style.minWidth = "0";
    document.documentElement.style.background = "transparent";
    const img = new Image();
    imgRef.current = img;
    img.onload = () => {
      imageLoadedRef.current = true;
    };
    return () => {
      document.body.style.background = "";
      document.body.style.minWidth = "";
      document.documentElement.style.background = "";
    };
  }, []);

  const doCapture = useCallback(async (x: number, y: number) => {
    if (capturePendingRef.current) return;
    capturePendingRef.current = true;
    try {
      const data = await invoke<MagnifierData>("capture_magnifier", { x, y });
      colorRef.current = data.color;
      if (imgRef.current) {
        imageLoadedRef.current = false;
        imgRef.current.src = data.image;
      }
    } catch {
    } finally {
      capturePendingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const appWindow = getCurrentWebviewWindow();

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
      const now = Date.now();
      if (now - lastCaptureRef.current > THROTTLE_MS) {
        lastCaptureRef.current = now;
        doCapture(e.clientX, e.clientY);
      }
    };

    const handleClick = async () => {
      const { x, y } = mouseRef.current;
      try {
        const data = await invoke<MagnifierData>("capture_magnifier", { x, y });
        const c = data.color;
        await invoke("stop_color_picker", { r: c.r, g: c.g, b: c.b, a: c.a, hex: c.hex });
      } catch {
        await invoke("cancel_color_picker");
      }
    };

    const handleKeyDown = async (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        await invoke("cancel_color_picker");
      }
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeyDown);

    doCapture(window.innerWidth / 2, window.innerHeight / 2);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [doCapture]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;

    const render = () => {
      const { x: mx, y: my } = mouseRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let cx = mx + 200;
      let cy = my - MAGNIFIER_RADIUS - 80;
      const rightEdge = cx + MAGNIFIER_RADIUS + 10;
      const leftEdge = cx - MAGNIFIER_RADIUS - 10;
      if (rightEdge > w) {
        cx = mx - 200;
      }
      if (leftEdge < 0) {
        cx = mx + 200;
      }
      if (cy - 80 < 0) {
        cy = my + MAGNIFIER_RADIUS + 80;
      }

      const sx = cx - MAGNIFIER_RADIUS;
      const sy = cy - MAGNIFIER_RADIUS;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, MAGNIFIER_RADIUS + 4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(30, 30, 30, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, MAGNIFIER_RADIUS, 0, Math.PI * 2);
      ctx.clip();

      if (imageLoadedRef.current && imgRef.current) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(imgRef.current, sx, sy, DISPLAY_SIZE, DISPLAY_SIZE);
      } else {
        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(sx, sy, DISPLAY_SIZE, DISPLAY_SIZE);
      }

      const gridStartX = Math.ceil(sx / ZOOM) * ZOOM;
      const gridStartY = Math.ceil(sy / ZOOM) * ZOOM;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 0.5;
      for (let gx = gridStartX; gx < sx + DISPLAY_SIZE; gx += ZOOM) {
        ctx.beginPath();
        ctx.moveTo(gx, sy);
        ctx.lineTo(gx, sy + DISPLAY_SIZE);
        ctx.stroke();
      }
      for (let gy = gridStartY; gy < sy + DISPLAY_SIZE; gy += ZOOM) {
        ctx.beginPath();
        ctx.moveTo(sx, gy);
        ctx.lineTo(sx + DISPLAY_SIZE, gy);
        ctx.stroke();
      }

      const centerX = sx + Math.round((CAPTURE_SIZE - 1) / 2) * ZOOM + ZOOM / 2;
      const centerY = sy + Math.round((CAPTURE_SIZE - 1) / 2) * ZOOM + ZOOM / 2;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(centerX - CROSSHAIR_SIZE, centerY);
      ctx.lineTo(centerX + CROSSHAIR_SIZE, centerY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - CROSSHAIR_SIZE);
      ctx.lineTo(centerX, centerY + CROSSHAIR_SIZE);
      ctx.stroke();

      ctx.restore();

      const color = colorRef.current;
      const hsl = rgbToHsl(color.r, color.g, color.b);
      const textY = cy + MAGNIFIER_RADIUS + 30;
      const textX = cx;

      ctx.save();
      const panelW = 180;
      const panelH = 56;
      const panelX = textX - panelW / 2;
      roundRect(ctx, panelX, textY, panelW, panelH, 8);
      ctx.fillStyle = "rgba(30, 30, 30, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px SFMono-Regular, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(color.hex, textX, textY + 20);

      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.font = "12px SFMono-Regular, Consolas, monospace";
      ctx.fillText(`rgb(${color.r}, ${color.g}, ${color.b}) · hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`, textX, textY + 44);

      ctx.restore();

      const lineEndX = cx;
      const lineEndY = cy + MAGNIFIER_RADIUS;
      const cursorStartY = my - 12;
      if (lineEndY < cursorStartY) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(lineEndX, lineEndY);
        ctx.lineTo(mx, cursorStartY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx - 8, my);
      ctx.lineTo(mx + 8, my);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx, my - 8);
      ctx.lineTo(mx, my + 8);
      ctx.stroke();
      ctx.restore();

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        cursor: "none",
      }}
    />
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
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
