import { useMemo, useState } from "react";
import { CopyButton } from "../../components/CopyButton";
import { TextAreaField } from "../../components/TextAreaField";
import { decodeBase64, encodeBase64 } from "../../lib/base64";

type Mode = "encode" | "decode";

export function Base64Tool() {
  const [mode, setMode] = useState<Mode>("encode");
  const [input, setInput] = useState("");

  const result = useMemo(() => {
    try {
      return mode === "encode" ? encodeBase64(input) : decodeBase64(input);
    } catch (error) {
      return error instanceof Error ? error.message : "Base64 处理失败";
    }
  }, [input, mode]);

  return (
    <div className="tool-panel">
      <div className="segmented">
        <button className={mode === "encode" ? "selected" : ""} onClick={() => setMode("encode")} type="button">
          编码
        </button>
        <button className={mode === "decode" ? "selected" : ""} onClick={() => setMode("decode")} type="button">
          解码
        </button>
      </div>

      <div className="input-section">
        <TextAreaField label="输入" value={input} onChange={setInput} />
      </div>
      <div className="output-block">
        <div className="output-header">
          <span>输出</span>
          <CopyButton value={result} />
        </div>
        <pre>{result}</pre>
      </div>
    </div>
  );
}
