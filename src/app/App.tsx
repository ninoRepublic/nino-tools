import { useEffect, useMemo, useRef, useState } from "react";
import {
  Braces,
  Fingerprint,
  Globe2,
  KeyRound,
  Keyboard,
  Search,
  ShieldCheck,
  Settings,
  Sparkles,
} from "lucide-react";
import { tools } from "../tools/registry";
import { ShortcutPanel, ShortcutConfig } from "../components/ShortcutPanel";
import { ColorPickerOverlay } from "../tools/colorpicker/ColorPickerOverlay";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";

const iconMap = {
  network: Globe2,
  codec: Braces,
  hash: Fingerprint,
  token: KeyRound,
  screen: Sparkles,
  security: ShieldCheck,
};

export function App() {
  const appWindow = getCurrentWebviewWindow();
  if (appWindow.label === "color-picker-overlay") {
    return <ColorPickerOverlay />;
  }
  const [query, setQuery] = useState("");
  const [activeToolId, setActiveToolId] = useState(tools[0]?.id ?? "");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [shortcuts, setShortcuts] = useState<ShortcutConfig>({
    globalToggle: "Alt + Space",
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredTools = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return tools;
    }

    return tools.filter((tool) => {
      return [tool.name, tool.description, tool.category, ...tool.keywords]
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });
  }, [query]);

  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (query.trim() === "") {
      const activeIndex = tools.findIndex((t) => t.id === activeToolId);
      setSelectedIndex(activeIndex >= 0 ? activeIndex : 0);
    } else {
      setSelectedIndex(0);
    }
  }, [query, activeToolId]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        prev < filteredTools.length - 1 ? prev + 1 : prev
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (filteredTools[selectedIndex]) {
        const selectedTool = filteredTools[selectedIndex];
        setActiveToolId(selectedTool.id);
        setQuery("");
      }
    }
  };

  const activeTool = tools.find((tool) => tool.id === activeToolId) ?? tools[0];
  const ActiveComponent = activeTool.component;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">N</div>
          <div>
            <h1>nino Tools</h1>
            <p>Developer system toolbox</p>
          </div>
        </div>

        <label className="search-box">
          <Search size={18} aria-hidden="true" />
          <input
            ref={searchInputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索工具"
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <nav className="tool-list" aria-label="工具列表">
          {filteredTools.map((tool, index) => {
            const Icon = iconMap[tool.icon] ?? Sparkles;
            const isSelected = index === selectedIndex;
            const isActive = tool.id === activeTool.id;
            const isSearching = query.trim() !== "";
            return (
              <button
                key={tool.id}
                className={`tool-item ${isSearching && isSelected ? "selected" : ""} ${isActive ? "active" : ""}`}
                onClick={() => {
                  setActiveToolId(tool.id);
                  setSelectedIndex(index);
                  setIsSettingsOpen(false);
                }}
                type="button"
              >
                <Icon size={18} aria-hidden="true" />
                <span>
                  <strong>{tool.name}</strong>
                  <small>{tool.description}</small>
                </span>
              </button>
            );
          })}
        </nav>

        <button
          className={`settings-button ${isSettingsOpen ? "active" : ""}`}
          onClick={() => setIsSettingsOpen(!isSettingsOpen)}
          type="button"
          aria-label="设置"
        >
          <Settings size={18} />
        </button>
      </aside>

      <section className="workspace">
        {isSettingsOpen ? (
          <>
            <header className="workspace-header">
              <div>
                <p>系统设置</p>
                <h2>快捷键</h2>
              </div>
            </header>

            <div className="settings-content">
              <ShortcutPanel
                shortcuts={shortcuts}
                onShortcutsChange={setShortcuts}
              />
            </div>
          </>
        ) : (
          <>
            <header className="workspace-header">
              <div>
                <p>{activeTool.category}</p>
                <h2>{activeTool.name}</h2>
              </div>
              <span className="shortcut">Alt/Option + Space</span>
            </header>

            <ActiveComponent />
          </>
        )}
      </section>
    </main>
  );
}
