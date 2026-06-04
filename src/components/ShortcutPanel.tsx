import { useState, useCallback, useEffect } from "react";

export interface ShortcutConfig {
  globalToggle: string;
}

interface ShortcutPanelProps {
  shortcuts: ShortcutConfig;
  onShortcutsChange: (shortcuts: ShortcutConfig) => void;
}

export function ShortcutPanel({ shortcuts, onShortcutsChange }: ShortcutPanelProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [localShortcuts, setLocalShortcuts] = useState(shortcuts);
  const [currentKeyParts, setCurrentKeyParts] = useState<string[]>([]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!editingKey) return;

      event.preventDefault();

      const keyParts: string[] = [];
      if (event.metaKey || event.ctrlKey) {
        keyParts.push("Ctrl");
      }
      if (event.altKey) {
        keyParts.push("Alt");
      }
      if (event.shiftKey) {
        keyParts.push("Shift");
      }

      const keyName = event.key === " " ? "Space" : event.key;
      if (!["Control", "Alt", "Shift", "Meta"].includes(keyName)) {
        keyParts.push(keyName);
      }

      setCurrentKeyParts(keyParts);
    },
    [editingKey]
  );

  const handleKeyUp = useCallback(
    (event: KeyboardEvent) => {
      if (!editingKey) return;

      event.preventDefault();

      if (currentKeyParts.length > 0) {
        const newShortcuts = {
          ...localShortcuts,
          [editingKey]: currentKeyParts.join(" + "),
        };
        setLocalShortcuts(newShortcuts);
        onShortcutsChange(newShortcuts);
      }

      setEditingKey(null);
      setCurrentKeyParts([]);
    },
    [editingKey, currentKeyParts, localShortcuts, onShortcutsChange]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const resetShortcuts = () => {
    const defaults: ShortcutConfig = {
      globalToggle: "Alt + Space",
    };
    setLocalShortcuts(defaults);
    onShortcutsChange(defaults);
  };

  const shortcutItems = [
    { key: "globalToggle", label: "全局切换", description: "打开/关闭应用窗口" },
  ];

  return (
    <>
      <div className="shortcut-list">
        {shortcutItems.map((item) => (
          <div key={item.key} className="shortcut-item">
            <div className="shortcut-info">
              <span className="shortcut-label">{item.label}</span>
              <span className="shortcut-desc">{item.description}</span>
            </div>
            <div className="shortcut-input-wrapper">
              <input
                type="text"
                className={`shortcut-input ${editingKey === item.key ? "editing" : ""}`}
                value={localShortcuts[item.key as keyof ShortcutConfig]}
                readOnly
                onClick={() => setEditingKey(item.key)}
                placeholder="按任意键..."
              />
              {editingKey === item.key && (
                <span className="editing-hint">正在录制...</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="settings-actions">
        <button className="reset-button" onClick={resetShortcuts}>
          恢复默认
        </button>
      </div>
    </>
  );
}