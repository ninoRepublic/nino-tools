import { useState } from "react";

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

interface JsonNodeProps {
  data: unknown;
  name?: string;
  depth?: number;
}

function JsonNode({ data, name, depth = 0 }: JsonNodeProps) {
  const [expanded, setExpanded] = useState(true);

  const indent = depth * 16;

  // 渲染基本类型值
  const renderPrimitive = () => {
    if (data === null) {
      return <span className="json-null">null</span>;
    }
    if (typeof data === "boolean") {
      return <span className="json-boolean">{data.toString()}</span>;
    }
    if (typeof data === "number") {
      return <span className="json-number">{data}</span>;
    }
    if (typeof data === "string") {
      return <span className="json-string">"{data}"</span>;
    }
    return null;
  };

  // 基本类型
  if (data === null || typeof data !== "object") {
    return (
      <div className="json-row" style={{ paddingLeft: indent }}>
        <span className="json-toggle-placeholder" />
        {name && (
          <>
            <span className="json-key">"{name}"</span>
            <span className="json-punctuation">: </span>
          </>
        )}
        {renderPrimitive()}
      </div>
    );
  }

  // 数组
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return (
        <div className="json-row" style={{ paddingLeft: indent }}>
          <span className="json-toggle-placeholder" />
          {name && (
            <>
              <span className="json-key">"{name}"</span>
              <span className="json-punctuation">: </span>
            </>
          )}
          <span className="json-punctuation">[]</span>
        </div>
      );
    }

    return (
      <>
        <div className="json-row" style={{ paddingLeft: indent }}>
          <span className="json-toggle" onClick={() => setExpanded(!expanded)}>
            {expanded ? "▼" : "▶"}
          </span>
          {name && (
            <>
              <span className="json-key">"{name}"</span>
              <span className="json-punctuation">: </span>
            </>
          )}
          <span className="json-punctuation">{expanded ? "[" : `Array(${data.length})`}</span>
          {!expanded && (
            <span className="json-punctuation" onClick={() => setExpanded(true)} style={{ cursor: "pointer" }}>
              ]
            </span>
          )}
        </div>
        {expanded && (
          <>
            {data.map((item, index) => (
              <JsonNode key={index} data={item} depth={depth + 1} />
            ))}
            <div className="json-row" style={{ paddingLeft: indent }}>
              <span className="json-toggle-placeholder" />
              <span className="json-punctuation">]</span>
            </div>
          </>
        )}
      </>
    );
  }

  // 对象
  const keys = Object.keys(data);
  if (keys.length === 0) {
    return (
      <div className="json-row" style={{ paddingLeft: indent }}>
        <span className="json-toggle-placeholder" />
        {name && (
          <>
            <span className="json-key">"{name}"</span>
            <span className="json-punctuation">: </span>
          </>
        )}
        <span className="json-punctuation">{"{}"}</span>
      </div>
    );
  }

  return (
    <>
      <div className="json-row" style={{ paddingLeft: indent }}>
        <span className="json-toggle" onClick={() => setExpanded(!expanded)}>
          {expanded ? "▼" : "▶"}
        </span>
        {name && (
          <>
            <span className="json-key">"{name}"</span>
            <span className="json-punctuation">: </span>
          </>
        )}
        <span className="json-punctuation">{expanded ? "{" : `{${keys.length}}`}</span>
        {!expanded && (
          <span className="json-punctuation" onClick={() => setExpanded(true)} style={{ cursor: "pointer" }}>
            {"}"}
          </span>
        )}
      </div>
      {expanded && (
        <>
          {keys.map((key) => (
            <JsonNode key={key} name={key} data={(data as Record<string, unknown>)[key]} depth={depth + 1} />
          ))}
          <div className="json-row" style={{ paddingLeft: indent }}>
            <span className="json-toggle-placeholder" />
            <span className="json-punctuation">{"}"}</span>
          </div>
        </>
      )}
    </>
  );
}

interface JsonTreeProps {
  data: unknown;
}

export function JsonTree({ data }: JsonTreeProps) {
  return (
    <div className="json-tree">
      <JsonNode data={data} />
    </div>
  );
}
