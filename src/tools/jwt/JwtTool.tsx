import { useMemo, useState } from "react";
import { CopyButton } from "../../components/CopyButton";
import { TextAreaField } from "../../components/TextAreaField";
import { JsonTree } from "../../components/JsonTree";
import { decodeJwt, stringifyJwtPart } from "../../lib/jwt";

export function JwtTool() {
  const [input, setInput] = useState("");

  const result = useMemo(() => {
    try {
      const decoded = decodeJwt(input);
      return {
        error: "",
        header: decoded.header,
        payload: decoded.payload,
        signature: decoded.signature,
        headerStr: stringifyJwtPart(decoded.header),
        payloadStr: stringifyJwtPart(decoded.payload),
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "JWT 解析失败",
        header: null,
        payload: null,
        signature: "",
        headerStr: "",
        payloadStr: "",
      };
    }
  }, [input]);

  return (
    <div className="tool-panel">
      <TextAreaField label="JWT Token" value={input} onChange={setInput} />

      {result.error ? <div className="error-box">{result.error}</div> : null}

      <div className="two-column">
        <div className="output-block auto-height">
          <div className="output-header">
            <span>Header</span>
            <CopyButton value={result.headerStr} />
          </div>
          <div className="json-output">
            {result.header ? <JsonTree data={result.header} /> : <pre>输入 JWT Token 查看结果</pre>}
          </div>
        </div>
        <div className="output-block auto-height">
          <div className="output-header">
            <span>Payload</span>
            <CopyButton value={result.payloadStr} />
          </div>
          <div className="json-output">
            {result.payload ? <JsonTree data={result.payload} /> : <pre>输入 JWT Token 查看结果</pre>}
          </div>
        </div>
      </div>

      <div className="output-block">
        <div className="output-header">
          <span>Signature</span>
          <CopyButton value={result.signature} />
        </div>
        <pre>{result.signature}</pre>
      </div>
    </div>
  );
}
