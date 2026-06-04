import { Pipette, ScanLine } from "lucide-react";

export function PlaceholderTool() {
  return (
    <div className="tool-panel">
      <div className="coming-soon">
        <div className="coming-soon-item">
          <ScanLine size={22} aria-hidden="true" />
          <strong>截图</strong>
          <span>后续通过 Rust 平台适配实现全屏、指定屏幕和区域截图。</span>
        </div>
        <div className="coming-soon-item">
          <Pipette size={22} aria-hidden="true" />
          <strong>屏幕取色</strong>
          <span>后续支持拾取屏幕任意位置颜色并输出 HEX、RGB、HSL、HSV。</span>
        </div>
      </div>
    </div>
  );
}
