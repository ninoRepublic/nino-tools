import { Base64Tool } from "./base64/Base64Tool";
import { ColorPickerTool } from "./colorpicker/ColorPickerTool";
import { HashTool } from "./hash/HashTool";
import { IpTool } from "./ip/IpTool";
import { JsonTool } from "./json/JsonTool";
import { JwtTool } from "./jwt/JwtTool";
import { ScreenshotTool } from "./screenshot/ScreenshotTool";
import type { ToolDefinition } from "./types";

export const tools: ToolDefinition[] = [
  {
    id: "ip",
    name: "本机 IP",
    description: "查看本机网络地址",
    keywords: ["ip", "network", "ipv4", "ipv6", "网卡", "网络"],
    category: "网络工具",
    icon: "network",
    component: IpTool,
  },
  {
    id: "base64",
    name: "Base64",
    description: "编码与解码文本",
    keywords: ["base64", "encode", "decode", "编码", "解码"],
    category: "编码工具",
    icon: "codec",
    component: Base64Tool,
  },
  {
    id: "hash",
    name: "Hash",
    description: "MD5 / SHA 摘要计算",
    keywords: ["md5", "sha", "hash", "digest", "加密"],
    category: "哈希工具",
    icon: "hash",
    component: HashTool,
  },
  {
    id: "jwt",
    name: "JWT 解析",
    description: "解析 Header 与 Payload",
    keywords: ["jwt", "token", "payload", "header"],
    category: "Token 工具",
    icon: "token",
    component: JwtTool,
  },
  {
    id: "json",
    name: "JSON",
    description: "格式化、压缩与校验",
    keywords: ["json", "format", "minify", "格式化", "压缩"],
    category: "开发工具",
    icon: "codec",
    component: JsonTool,
  },
  {
    id: "screenshot",
    name: "截图",
    description: "屏幕截图工具",
    keywords: ["screenshot", "截图", "screen", "capture"],
    category: "屏幕工具",
    icon: "screen",
    component: ScreenshotTool,
  },
  {
    id: "colorpicker",
    name: "屏幕取色",
    description: "拾取屏幕颜色",
    keywords: ["color", "picker", "取色", "颜色"],
    category: "屏幕工具",
    icon: "screen",
    component: ColorPickerTool,
  },
];
