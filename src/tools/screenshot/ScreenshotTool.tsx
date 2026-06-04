import { ScanLine, Download, Monitor, Camera, Copy, Crosshair, X, Pencil, Square, Type, Undo, Check, ArrowUpRight, Layers } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

interface ScreenInfo {
  id: number;
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  scale_factor: number;
}

interface WindowInfo {
  id: number;
  title: string;
  app_name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DrawAction {
  type: "line" | "rect" | "arrow";
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: string;
}

interface TextAction {
  type: "text";
  x: number;
  y: number;
  color: string;
  text: string;
}

type Annotation = DrawAction | TextAction;
type ToolType = "select" | "pencil" | "arrow" | "rect" | "text";

export function ScreenshotTool() {
  const [screens, setScreens] = useState<ScreenInfo[]>([]);
  const [windows, setWindows] = useState<WindowInfo[]>([]);
  const [selectedScreen, setSelectedScreen] = useState<number>(0);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showEditor, setShowEditor] = useState(false);
  const [editImage, setEditImage] = useState<string | null>(null);
  const [currentTool, setCurrentTool] = useState<ToolType>("select");
  const [drawColor, setDrawColor] = useState("#ff0000");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [currentAction, setCurrentAction] = useState<DrawAction | null>(null);
  const [textInput, setTextInput] = useState("");
  const [showTextInput, setShowTextInput] = useState(false);
  const [textPosition, setTextPosition] = useState({ x: 0, y: 0 });

  const editorCanvasRef = useRef<HTMLCanvasElement>(null);

  const fetchScreens = async () => {
    try {
      const data = await invoke<ScreenInfo[]>("get_all_screens");
      setScreens(data);
      if (data.length > 0 && selectedScreen >= data.length) {
        setSelectedScreen(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "获取屏幕信息失败");
    }
  };

  const fetchWindows = async () => {
    try {
      const data = await invoke<WindowInfo[]>("get_all_windows");
      setWindows(data);
    } catch {
    }
  };

  useEffect(() => {
    fetchScreens();
    fetchWindows();
  }, []);

  const capturePrimaryScreen = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke<string>("capture_primary_screen");
      setScreenshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "截图失败");
    } finally {
      setLoading(false);
    }
  };

  const captureSelectedScreen = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke<string>("capture_screen", { screenId: selectedScreen });
      setScreenshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "截图失败");
    } finally {
      setLoading(false);
    }
  };

  const captureWindow = async (windowId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke<string>("capture_window", { windowId });
      setScreenshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "窗口截图失败");
    } finally {
      setLoading(false);
    }
  };

  const startRegionSelection = async () => {
    setError(null);
    setLoading(true);
    const window = await getCurrentWindow();
    await window.hide();
    try {
      const data = await invoke<string>("capture_region_interactive");
      await window.show();
      setEditImage(data);
      setAnnotations([]);
      setCurrentAction(null);
      setShowEditor(true);
    } catch (err) {
      await window.show();
      const msg = err instanceof Error ? err.message : "截图失败";
      if (!msg.includes("取消")) {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadScreenshot = useCallback(() => {
    if (!screenshot) return;
    const link = document.createElement("a");
    link.href = screenshot;
    link.download = `screenshot-${Date.now()}.png`;
    link.click();
  }, [screenshot]);

  const copyScreenshot = useCallback(async (imageData?: string) => {
    const data = imageData || screenshot;
    if (!data) return;
    try {
      const response = await fetch(data);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "复制失败");
    }
  }, [screenshot]);

  const closeEditor = () => {
    setShowEditor(false);
    setEditImage(null);
    setAnnotations([]);
    setCurrentAction(null);
    setCurrentTool("select");
  };

  const undoAnnotation = () => {
    if (annotations.length > 0) {
      setAnnotations(annotations.slice(0, -1));
    }
  };

  const redrawEditor = useCallback(() => {
    const canvas = editorCanvasRef.current;
    if (!canvas || !editImage) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      annotations.forEach((a) => {
        if (a.type === "text") {
          ctx.fillStyle = a.color;
          ctx.font = "bold 18px sans-serif";
          ctx.fillText(a.text, a.x, a.y);
          return;
        }
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 3;
        ctx.fillStyle = a.color;

        if (a.type === "line") {
          ctx.beginPath();
          ctx.moveTo(a.startX, a.startY);
          ctx.lineTo(a.endX, a.endY);
          ctx.stroke();
        } else if (a.type === "rect") {
          ctx.strokeRect(
            Math.min(a.startX, a.endX),
            Math.min(a.startY, a.endY),
            Math.abs(a.endX - a.startX),
            Math.abs(a.endY - a.startY)
          );
        } else if (a.type === "arrow") {
          const angle = Math.atan2(a.endY - a.startY, a.endX - a.startX);
          const headLen = 12;
          ctx.beginPath();
          ctx.moveTo(a.startX, a.startY);
          ctx.lineTo(a.endX, a.endY);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(a.endX, a.endY);
          ctx.lineTo(
            a.endX - headLen * Math.cos(angle - Math.PI / 6),
            a.endY - headLen * Math.sin(angle - Math.PI / 6)
          );
          ctx.lineTo(
            a.endX - headLen * Math.cos(angle + Math.PI / 6),
            a.endY - headLen * Math.sin(angle + Math.PI / 6)
          );
          ctx.closePath();
          ctx.fill();
        }
      });

      if (currentAction) {
        ctx.strokeStyle = currentAction.color;
        ctx.lineWidth = 3;
        ctx.fillStyle = currentAction.color;

        if (currentAction.type === "arrow") {
          const angle = Math.atan2(currentAction.endY - currentAction.startY, currentAction.endX - currentAction.startX);
          const headLen = 12;
          ctx.beginPath();
          ctx.moveTo(currentAction.startX, currentAction.startY);
          ctx.lineTo(currentAction.endX, currentAction.endY);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(currentAction.endX, currentAction.endY);
          ctx.lineTo(
            currentAction.endX - headLen * Math.cos(angle - Math.PI / 6),
            currentAction.endY - headLen * Math.sin(angle - Math.PI / 6)
          );
          ctx.lineTo(
            currentAction.endX - headLen * Math.cos(angle + Math.PI / 6),
            currentAction.endY - headLen * Math.sin(angle + Math.PI / 6)
          );
          ctx.closePath();
          ctx.fill();
        } else if (currentAction.type === "line") {
          ctx.beginPath();
          ctx.moveTo(currentAction.startX, currentAction.startY);
          ctx.lineTo(currentAction.endX, currentAction.endY);
          ctx.stroke();
        } else if (currentAction.type === "rect") {
          ctx.strokeRect(
            Math.min(currentAction.startX, currentAction.endX),
            Math.min(currentAction.startY, currentAction.endY),
            Math.abs(currentAction.endX - currentAction.startX),
            Math.abs(currentAction.endY - currentAction.startY)
          );
        }
      }
    };
    img.src = editImage;
  }, [editImage, annotations, currentAction]);

  useEffect(() => {
    redrawEditor();
  }, [redrawEditor]);

  const handleEditorMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (currentTool === "select" || showTextInput) return;

    const rect = editorCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (currentTool === "text") {
      setTextPosition({ x, y });
      setShowTextInput(true);
      return;
    }

    setCurrentAction({
      type: currentTool as "line" | "rect" | "arrow",
      startX: x,
      startY: y,
      endX: x,
      endY: y,
      color: drawColor,
    });
  };

  const handleEditorMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!currentAction || currentTool === "select" || showTextInput) return;

    const rect = editorCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    setCurrentAction((prev) =>
      prev ? { ...prev, endX: e.clientX - rect.left, endY: e.clientY - rect.top } : null
    );
  };

  const handleEditorMouseUp = () => {
    if (currentAction) {
      const dx = Math.abs(currentAction.endX - currentAction.startX);
      const dy = Math.abs(currentAction.endY - currentAction.startY);
      if (dx > 2 || dy > 2) {
        setAnnotations((prev) => [...prev, currentAction]);
      }
      setCurrentAction(null);
    }
  };

  const handleTextSubmit = () => {
    if (textInput.trim()) {
      setAnnotations((prev) => [
        ...prev,
        { type: "text", x: textPosition.x, y: textPosition.y, color: drawColor, text: textInput },
      ]);
    }
    setShowTextInput(false);
    setTextInput("");
  };

  const exportImage = () => {
    const canvas = editorCanvasRef.current;
    if (!canvas) return;
    setScreenshot(canvas.toDataURL("image/png"));
    closeEditor();
  };

  const copyEditorImage = async () => {
    const canvas = editorCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (blob) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      }
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showEditor) {
        closeEditor();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && showEditor) {
        e.preventDefault();
        undoAnnotation();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showEditor]);

  if (showEditor && editImage) {
    return (
      <div className="editor-overlay">
        <div className="editor-header">
          <div className="editor-tools">
            <button
              className={`tool-btn ${currentTool === "select" ? "active" : ""}`}
              onClick={() => setCurrentTool("select")}
              title="选择"
            >
              <Crosshair size={18} />
            </button>
            <div className="tool-divider" />
            <button
              className={`tool-btn ${currentTool === "pencil" ? "active" : ""}`}
              onClick={() => setCurrentTool("pencil")}
              title="画笔"
            >
              <Pencil size={18} />
            </button>
            <button
              className={`tool-btn ${currentTool === "arrow" ? "active" : ""}`}
              onClick={() => setCurrentTool("arrow")}
              title="箭头"
            >
              <ArrowUpRight size={18} />
            </button>
            <button
              className={`tool-btn ${currentTool === "rect" ? "active" : ""}`}
              onClick={() => setCurrentTool("rect")}
              title="矩形"
            >
              <Square size={18} />
            </button>
            <button
              className={`tool-btn ${currentTool === "text" ? "active" : ""}`}
              onClick={() => setCurrentTool("text")}
              title="文字"
            >
              <Type size={18} />
            </button>
            <div className="tool-divider" />
            <div className="color-picker">
              <input
                type="color"
                value={drawColor}
                onChange={(e) => setDrawColor(e.target.value)}
                title="颜色"
              />
            </div>
            <button className="tool-btn" onClick={undoAnnotation} title="撤销 (Ctrl+Z)">
              <Undo size={18} />
            </button>
          </div>
          <div className="editor-actions">
            <button className="editor-btn secondary" onClick={copyEditorImage}>
              <Copy size={18} />
              复制
            </button>
            <button className="editor-btn primary" onClick={exportImage}>
              <Check size={18} />
              保存
            </button>
            <button className="editor-btn close" onClick={closeEditor}>
              <X size={18} />
              关闭
            </button>
          </div>
        </div>
        <div className="editor-canvas-container">
          <canvas
            ref={editorCanvasRef}
            className="editor-canvas"
            onMouseDown={handleEditorMouseDown}
            onMouseMove={handleEditorMouseMove}
            onMouseUp={handleEditorMouseUp}
            onMouseLeave={handleEditorMouseUp}
          />
          {showTextInput && (
            <div
              className="text-input-overlay"
              style={{ left: `${textPosition.x}px`, top: `${textPosition.y - 25}px` }}
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleTextSubmit();
                  if (e.key === "Escape") setShowTextInput(false);
                }}
                autoFocus
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="tool-panel">
      <div className="screenshot-tool">
        <div className="screenshot-controls">
          <div className="control-section">
            <h3>
              <Camera size={18} />
              截图操作
            </h3>
            <div className="action-buttons">
              <button
                className="screenshot-primary-button"
                onClick={capturePrimaryScreen}
                disabled={loading}
              >
                <Monitor size={16} />
                截取主屏幕
              </button>
              <button
                className="screenshot-region-button"
                onClick={startRegionSelection}
                disabled={loading}
              >
                <Crosshair size={16} />
                区域截图
              </button>
            </div>
          </div>

          <div className="control-section">
            <h3>
              <Monitor size={18} />
              选择屏幕
            </h3>
            <div className="screen-list">
              {screens.length === 0 ? (
                <p className="list-empty">正在获取屏幕信息...</p>
              ) : (
                screens.map((screen) => (
                  <div key={screen.id} className="list-item">
                    <button
                      className={`list-item-btn ${selectedScreen === screen.id ? "active" : ""}`}
                      onClick={() => setSelectedScreen(screen.id)}
                    >
                      <span className="list-item-name">
                        {screen.name} ({screen.width}×{screen.height})
                      </span>
                    </button>
                    <button
                      className="list-item-action"
                      onClick={captureSelectedScreen}
                      disabled={loading}
                      title="截取此屏幕"
                    >
                      <Camera size={14} />
                    </button>
                  </div>
                ))
              )}
              <button className="text-button" onClick={fetchScreens}>
                刷新屏幕列表
              </button>
            </div>
          </div>

          <div className="control-section">
            <h3>
              <Layers size={18} />
              窗口列表
            </h3>
            <div className="window-list">
              {windows.length === 0 ? (
                <p className="list-empty">
                  {loading ? "正在获取窗口列表..." : "暂无窗口信息"}
                </p>
              ) : (
                windows.map((w) => (
                  <div key={w.id} className="list-item">
                    <div className="list-item-content">
                      <span className="window-app-name">{w.app_name}</span>
                      <span className="window-title">{w.title || "无标题"}</span>
                    </div>
                    <button
                      className="list-item-action"
                      onClick={() => captureWindow(w.id)}
                      disabled={loading}
                      title="截取此窗口"
                    >
                      <Camera size={14} />
                    </button>
                  </div>
                ))
              )}
              <button className="text-button" onClick={fetchWindows}>
                刷新窗口列表
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="screenshot-error">
            <strong>错误：</strong>
            {error}
          </div>
        )}

        {screenshot && (
          <div className="screenshot-preview">
            <div className="preview-header">
              <h3>截图预览</h3>
              <div className="preview-actions">
                <button className="screenshot-secondary-button" onClick={() => copyScreenshot()}>
                  <Copy size={16} />
                  复制
                </button>
                <button className="screenshot-secondary-button" onClick={downloadScreenshot}>
                  <Download size={16} />
                  下载
                </button>
              </div>
            </div>
            <div className="preview-image">
              <img src={screenshot} alt="Screenshot" />
            </div>
          </div>
        )}

        {!screenshot && !loading && !error && (
          <div className="screenshot-empty">
            <ScanLine size={64} />
            <p>点击上方按钮开始截图</p>
          </div>
        )}
      </div>
    </div>
  );
}
