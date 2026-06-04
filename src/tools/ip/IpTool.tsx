import { invoke } from "@tauri-apps/api/core";
import { RefreshCw, Copy, Check } from "lucide-react";
import { useEffect, useState } from "react";

interface NetworkAddress {
  name: string;
  address: string;
  family: "IPv4" | "IPv6";
  is_loopback: boolean;
}

interface IpInfo {
  ip: string;
  country?: string;
  region?: string;
  city?: string;
  isp?: string;
  org?: string;
  timezone?: string;
}

export function IpTool() {
  const [addresses, setAddresses] = useState<NetworkAddress[]>([]);
  const [publicIpInfo, setPublicIpInfo] = useState<IpInfo | null>(null);
  const [publicIpLoading, setPublicIpLoading] = useState(false);
  const [publicIpError, setPublicIpError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(address);
      setTimeout(() => setCopiedAddress(null), 2000);
    } catch {
      console.error("Failed to copy");
    }
  }

  async function loadAddresses() {
    setLoading(true);
    setError("");

    try {
      const result = await invoke<NetworkAddress[]>("get_local_ip_addresses");
      setAddresses(result);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : String(nextError));
      setAddresses([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadPublicIp() {
    setPublicIpLoading(true);
    setPublicIpError("");

    try {
      const result = await invoke<IpInfo>("get_public_ip_info");
      setPublicIpInfo(result);
    } catch (nextError) {
      setPublicIpError(nextError instanceof Error ? nextError.message : String(nextError));
      setPublicIpInfo(null);
    } finally {
      setPublicIpLoading(false);
    }
  }

  useEffect(() => {
    void loadAddresses();
    void loadPublicIp();
  }, []);

  return (
    <div className="tool-panel">
      <div className="toolbar">
        <button className="primary-button" onClick={loadAddresses} type="button">
          <RefreshCw size={16} aria-hidden="true" />
          {loading ? "刷新中" : "刷新"}
        </button>
      </div>

      {error ? (
        <div className="error-box">
          当前运行环境无法调用 Tauri 命令。请使用 <code>npm run tauri:dev</code> 启动桌面应用。
        </div>
      ) : null}

      <div className="table">
        <div className="table-row table-head">
          <span>网卡</span>
          <span>类型</span>
          <span>地址</span>
          <span>操作</span>
        </div>
        {addresses.map((item) => (
          <div className="table-row" key={`${item.name}-${item.address}`}>
            <span>{item.name}</span>
            <span>{item.family}</span>
            <code>{item.address}</code>
            <button
              className="copy-button"
              onClick={() => copyAddress(item.address)}
              type="button"
              title="复制IP地址"
            >
              {copiedAddress === item.address ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
            </button>
          </div>
        ))}
        {!addresses.length && !error ? <div className="empty-state">暂无网络地址</div> : null}
      </div>

      {/* 公网 IP 展示区域 */}
      <div className="public-ip-section">
        <div className="public-ip-header">
          <h3>公网 IP 信息</h3>
          <button
            className="refresh-button"
            onClick={loadPublicIp}
            type="button"
            title="刷新公网 IP 信息"
          >
            <RefreshCw size={14} aria-hidden="true" className={publicIpLoading ? "spinning" : ""} />
          </button>
        </div>
        {publicIpLoading ? (
          <div className="loading-state">获取中...</div>
        ) : publicIpError ? (
          <div className="error-box">{publicIpError}</div>
        ) : publicIpInfo ? (
          <div className="ip-info-container">
            <div className="public-ip-display">
              <code>{publicIpInfo.ip}</code>
              <button
                className="copy-button"
                onClick={() => copyAddress(publicIpInfo.ip)}
                type="button"
                title="复制公网 IP"
              >
                {copiedAddress === publicIpInfo.ip ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="ip-details">
              {(publicIpInfo.country || publicIpInfo.region || publicIpInfo.city) && (
                <div className="ip-detail-item">
                  <span className="detail-label">📍 地理位置</span>
                  <span className="detail-value">
                    {[publicIpInfo.country, publicIpInfo.region, publicIpInfo.city].filter(Boolean).join(" · ")}
                  </span>
                </div>
              )}
              {publicIpInfo.isp && (
                <div className="ip-detail-item">
                  <span className="detail-label">🏢 网络运营商</span>
                  <span className="detail-value">{publicIpInfo.isp}</span>
                </div>
              )}
              {publicIpInfo.org && publicIpInfo.org !== publicIpInfo.isp && (
                <div className="ip-detail-item">
                  <span className="detail-label">🏛️ 组织</span>
                  <span className="detail-value">{publicIpInfo.org}</span>
                </div>
              )}
              {publicIpInfo.timezone && (
                <div className="ip-detail-item">
                  <span className="detail-label">🕐 时区</span>
                  <span className="detail-value">{publicIpInfo.timezone}</span>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
