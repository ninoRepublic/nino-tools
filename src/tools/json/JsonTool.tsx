import { useMemo, useState } from "react";
import { CopyButton } from "../../components/CopyButton";
import { TextAreaField } from "../../components/TextAreaField";
import { JsonTree } from "../../components/JsonTree";

type Mode = "format" | "minify";

export function JsonTool() {
  const [mode, setMode] = useState<Mode>("format");
  const [input, setInput] = useState("");

  const { parsed, error } = useMemo(() => {
    if (!input) {
      return { parsed: null, error: null };
    }
    try {
      const parsed = JSON.parse(input);
      return { parsed, error: null };
    } catch (error) {
      return { parsed: null, error: error instanceof Error ? error.message : "JSON 处理失败" };
    }
  }, [input]);

  const result = useMemo(() => {
    if (!parsed) return "";
    return mode === "format" ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed);
  }, [parsed, mode]);

  return (
    <div className="tool-panel">
      <div className="segmented">
        <button className={mode === "format" ? "selected" : ""} onClick={() => setMode("format")} type="button">
          格式化
        </button>
        <button className={mode === "minify" ? "selected" : ""} onClick={() => setMode("minify")} type="button">
          压缩
        </button>
      </div>

      <div className="vertical-layout">
        <TextAreaField label="输入" value={input} onChange={setInput} className="small-input" />
        <div className="output-block auto-height">
          <div className="output-header">
            <span>输出</span>
            <CopyButton value={result} />
          </div>
          <div className="json-output">
            {error ? (
              <pre className="content-height error-text">{error}</pre>
            ) : parsed !== null ? (
              mode === "format" ? (
                <JsonTree data={parsed} />
              ) : (
                <pre className="content-height">{result}</pre>
              )
            ) : (
              <pre className="content-height">输入 JSON 数据查看结果</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
