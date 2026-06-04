import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "../../components/CopyButton";
import { TextAreaField } from "../../components/TextAreaField";
import { md5 } from "../../lib/md5";

async function digest(algorithm: "SHA-1" | "SHA-256" | "SHA-512", input: string): Promise<string> {
  if (!input) {
    return "";
  }
  const bytes = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest(algorithm, bytes);
  const hashArray = Array.from(new Uint8Array(hashBuffer));

  return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function HashTool() {
  const [input, setInput] = useState("");
  const [sha1, setSha1] = useState("");
  const [sha256, setSha256] = useState("");
  const [sha512, setSha512] = useState("");

  const md5Value = useMemo(() => {
    if (!input) {
      return "";
    }
    return md5(input);
  }, [input]);

  useEffect(() => {
    if (!input) {
      setSha1("");
      setSha256("");
      setSha512("");
      return;
    }

    let active = true;

    Promise.all([digest("SHA-1", input), digest("SHA-256", input), digest("SHA-512", input)]).then(
      ([nextSha1, nextSha256, nextSha512]) => {
        if (!active) {
          return;
        }
        setSha1(nextSha1);
        setSha256(nextSha256);
        setSha512(nextSha512);
      },
    );

    return () => {
      active = false;
    };
  }, [input]);

  const rows = [
    ["MD5", md5Value],
    ["SHA-1", sha1],
    ["SHA-256", sha256],
    ["SHA-512", sha512],
  ];

  return (
    <div className="tool-panel">
      <div className="input-section">
        <TextAreaField label="输入" value={input} onChange={setInput} />
      </div>
      <div className="result-list">
        {rows.map(([label, value]) => (
          <div className="result-row" key={label}>
            <strong>{label}</strong>
            <code>{value}</code>
            <CopyButton value={value} />
          </div>
        ))}
      </div>
    </div>
  );
}
