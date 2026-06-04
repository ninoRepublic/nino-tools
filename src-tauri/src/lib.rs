use std::path::Path;
use get_if_addrs::{get_if_addrs, IfAddr};
use reqwest;
use serde::Serialize;
use xcap::Monitor;
use xcap::Window;
use xcap::image::RgbaImage;
use xcap::image::GenericImage;
use xcap::image::ImageFormat;
use base64::engine::{general_purpose, Engine as _};
use tauri::{Emitter, Manager, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

#[derive(Debug, Serialize)]
struct NetworkAddress {
    name: String,
    address: String,
    family: String,
    is_loopback: bool,
}

#[derive(Debug, Serialize)]
struct ColorInfo {
    r: u8,
    g: u8,
    b: u8,
    a: u8,
    hex: String,
}

#[tauri::command]
fn get_pixel_color(x: i32, y: i32) -> Result<ColorInfo, String> {
    let monitors = Monitor::all().map_err(|e| format!("获取屏幕列表失败: {}", e))?;
    
    for monitor in monitors {
        let mx = monitor.x().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
        let my = monitor.y().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
        let mw = monitor.width().map_err(|e| format!("获取屏幕信息失败: {}", e))? as i32;
        let mh = monitor.height().map_err(|e| format!("获取屏幕信息失败: {}", e))? as i32;
        
        if x >= mx && x < mx + mw && y >= my && y < my + mh {
            let image: RgbaImage = monitor.capture_image().map_err(|e| format!("截取屏幕失败: {}", e))?;
            
            let img_x = (x - mx) as u32;
            let img_y = (y - my) as u32;
            
            if img_x < image.width() && img_y < image.height() {
                let pixel = image.get_pixel(img_x, img_y);
                let r = pixel.0[0];
                let g = pixel.0[1];
                let b = pixel.0[2];
                let a = pixel.0[3];
                let hex = format!("#{:02X}{:02X}{:02X}", r, g, b);
                
                return Ok(ColorInfo { r, g, b, a, hex });
            }
        }
    }
    
    Err("无法获取指定位置的颜色".to_string())
}

#[derive(Debug, Serialize)]
struct MagnifierData {
    image: String,
    color: ColorInfo,
}

#[tauri::command]
#[cfg(target_os = "macos")]
fn capture_magnifier(x: i32, y: i32) -> Result<MagnifierData, String> {
    const SIZE: u32 = 21;
    const HALF: i32 = (SIZE / 2) as i32;

    let tmp_path = std::env::temp_dir().join(format!("nino_color_picker_{}.png", std::process::id()));
    let tmp_str = tmp_path.to_str().ok_or("路径错误")?.to_string();

    let _ = std::fs::remove_file(&tmp_path);

    let output = std::process::Command::new("screencapture")
        .args(["-x", "-o", &tmp_str])
        .output()
        .map_err(|e| format!("执行截图命令失败: {}", e))?;

    if !output.status.success() {
        return Err("截图命令执行失败".to_string());
    }

    if !Path::new(&tmp_path).exists() {
        return Err("截图文件不存在".to_string());
    }

    let image_data = std::fs::read(&tmp_path)
        .map_err(|e| format!("读取截图文件失败: {}", e))?;

    if image_data.is_empty() {
        let _ = std::fs::remove_file(&tmp_path);
        return Err("截图文件为空".to_string());
    }

    let mut image: RgbaImage = image::load_from_memory(&image_data)
        .map_err(|e| format!("解析图片失败: {}", e))?
        .to_rgba8();

    let _ = std::fs::remove_file(&tmp_path);

    let img_x = x.max(0) as u32;
    let img_y = y.max(0) as u32;

    if img_x >= image.width() || img_y >= image.height() {
        return Err("坐标超出屏幕范围".to_string());
    }

    let crop_x = (x as i32 - HALF).max(0) as u32;
    let crop_y = (y as i32 - HALF).max(0) as u32;
    let cw = SIZE.min(image.width() - crop_x);
    let ch = SIZE.min(image.height() - crop_y);

    let cropped = image.sub_image(crop_x, crop_y, cw, ch).to_image();
    let cropped_data = image_to_base64(cropped)?;

    let pixel = image.get_pixel(img_x, img_y);
    let r = pixel.0[0];
    let g = pixel.0[1];
    let b = pixel.0[2];
    let a = pixel.0[3];
    let hex = format!("#{:02X}{:02X}{:02X}", r, g, b);

    Ok(MagnifierData {
        image: cropped_data,
        color: ColorInfo { r, g, b, a, hex },
    })
}

#[tauri::command]
#[cfg(not(target_os = "macos"))]
fn capture_magnifier(x: i32, y: i32) -> Result<MagnifierData, String> {
    const SIZE: u32 = 21;
    const HALF: i32 = (SIZE / 2) as i32;

    let monitors = Monitor::all().map_err(|e| format!("获取屏幕列表失败: {}", e))?;

    for monitor in monitors {
        let mx = monitor.x().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
        let my = monitor.y().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
        let mw = monitor.width().map_err(|e| format!("获取屏幕宽度失败: {}", e))? as i32;
        let mh = monitor.height().map_err(|e| format!("获取屏幕高度失败: {}", e))? as i32;

        if x >= mx && x < mx + mw && y >= my && y < my + mh {
            let mut full = monitor.capture_image().map_err(|e| format!("截取屏幕失败: {}", e))?;

            let img_x = ((x - mx).max(0) as u32).min(full.width().saturating_sub(1));
            let img_y = ((y - my).max(0) as u32).min(full.height().saturating_sub(1));

            let crop_x = ((x - mx) as i32 - HALF).max(0) as u32;
            let crop_y = ((y - my) as i32 - HALF).max(0) as u32;
            let cw = SIZE.min(full.width() - crop_x);
            let ch = SIZE.min(full.height() - crop_y);

            let cropped = full.sub_image(crop_x, crop_y, cw, ch).to_image();
            let image_data = image_to_base64(cropped)?;

            let pixel = full.get_pixel(img_x, img_y);
            let r = pixel.0[0];
            let g = pixel.0[1];
            let b = pixel.0[2];
            let a = pixel.0[3];
            let hex = format!("#{:02X}{:02X}{:02X}", r, g, b);

            return Ok(MagnifierData {
                image: image_data,
                color: ColorInfo { r, g, b, a, hex },
            });
        }
    }

    Err("无法获取指定位置的颜色".to_string())
}

#[tauri::command]
async fn start_color_picker(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(main_window) = app.get_webview_window("main") {
        main_window.hide().map_err(|e| e.to_string())?;
    }

    let monitors = Monitor::all().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
    let primary = monitors.first().ok_or("未找到屏幕")?;
    
    let width = primary.width().map_err(|e| format!("获取屏幕宽度失败: {}", e))? as f64;
    let height = primary.height().map_err(|e| format!("获取屏幕高度失败: {}", e))? as f64;

    let _ = tauri::WebviewWindowBuilder::new(
        &app,
        "color-picker-overlay",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title("")
    .inner_size(width, height)
    .min_inner_size(width, height)
    .max_inner_size(width, height)
    .position(0.0, 0.0)
    .transparent(true)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .build()
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
async fn stop_color_picker(app: tauri::AppHandle, r: u8, g: u8, b: u8, a: u8, hex: String) -> Result<(), String> {
    if let Some(overlay) = app.get_webview_window("color-picker-overlay") {
        overlay.close().map_err(|e| e.to_string())?;
    }

    if let Some(main_window) = app.get_webview_window("main") {
        main_window.show().map_err(|e| e.to_string())?;
        main_window.set_focus().map_err(|e| e.to_string())?;
    }

    app.emit("color-picked", serde_json::json!({ "r": r, "g": g, "b": b, "a": a, "hex": hex }))
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
async fn cancel_color_picker(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(overlay) = app.get_webview_window("color-picker-overlay") {
        overlay.close().map_err(|e| e.to_string())?;
    }

    if let Some(main_window) = app.get_webview_window("main") {
        main_window.show().map_err(|e| e.to_string())?;
        main_window.set_focus().map_err(|e| e.to_string())?;
    }

    app.emit("color-picker-cancelled", ()).map_err(|e| e.to_string())?;

    Ok(())
}

#[derive(Debug, Serialize)]
struct IpInfo {
  ip: String,
  country: Option<String>,
  region: Option<String>,
  city: Option<String>,
  isp: Option<String>,
  org: Option<String>,
  timezone: Option<String>,
}

#[tauri::command]
fn get_local_ip_addresses() -> Result<Vec<NetworkAddress>, String> {
    let interfaces = get_if_addrs().map_err(|error| error.to_string())?;

    let addresses = interfaces
        .into_iter()
        .filter_map(|interface| match interface.addr {
            IfAddr::V4(address) => Some(NetworkAddress {
                name: interface.name,
                address: address.ip.to_string(),
                family: "IPv4".to_string(),
                is_loopback: address.ip.is_loopback(),
            }),
            IfAddr::V6(address) => Some(NetworkAddress {
                name: interface.name,
                address: address.ip.to_string(),
                family: "IPv6".to_string(),
                is_loopback: address.ip.is_loopback(),
            }),
        })
        .collect();

    Ok(addresses)
}

#[tauri::command]
async fn get_public_ip_info() -> Result<IpInfo, String> {
  let client = reqwest::Client::builder()
    .timeout(std::time::Duration::from_secs(15))
    .build()
    .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

  // 先尝试获取详细信息的 API
  let info_services = [
    "http://ip-api.com/json/",
    "https://ipapi.co/json/",
  ];

  for service in info_services.iter() {
    match client.get(*service).send().await {
      Ok(response) => {
        if response.status().is_success() {
          let text = response.text().await.map_err(|e| format!("读取响应失败: {}", e))?;
          
          // 尝试解析 ip-api.com 格式
          if let Ok(json) = serde_json::from_str::<serde_json::Value>(&text) {
            if let Some(ip) = json.get("query").and_then(|v| v.as_str()).or_else(|| json.get("ip").and_then(|v| v.as_str())) {
              let country = json.get("country").and_then(|v| v.as_str()).map(|s| s.to_string());
              let region = json.get("regionName").and_then(|v| v.as_str()).or_else(|| json.get("region").and_then(|v| v.as_str())).map(|s| s.to_string());
              let city = json.get("city").and_then(|v| v.as_str()).map(|s| s.to_string());
              let isp = json.get("isp").and_then(|v| v.as_str()).or_else(|| json.get("org").and_then(|v| v.as_str())).map(|s| s.to_string());
              let org = json.get("org").and_then(|v| v.as_str()).map(|s| s.to_string());
              let timezone = json.get("timezone").and_then(|v| v.as_str()).map(|s| s.to_string());
              
              return Ok(IpInfo {
                ip: ip.to_string(),
                country,
                region,
                city,
                isp,
                org,
                timezone,
              });
            }
          }
        }
      }
      Err(_) => continue,
    }
  }

  // 如果获取详细信息失败，至少获取 IP
  let simple_services = [
    "https://api.ipify.org",
    "https://ifconfig.me/ip",
    "https://checkip.amazonaws.com",
  ];

  for service in simple_services.iter() {
    match client.get(*service).send().await {
      Ok(response) => {
        if response.status().is_success() {
          let text = response.text().await.map_err(|e| format!("读取响应失败: {}", e))?;
          let ip = text.trim().to_string();
          if !ip.is_empty() {
            return Ok(IpInfo {
              ip,
              country: None,
              region: None,
              city: None,
              isp: None,
              org: None,
              timezone: None,
            });
          }
        }
      }
      Err(_) => continue,
    }
  }

  Err("无法获取公网 IP，请检查网络连接".to_string())
}

fn image_to_base64(image: RgbaImage) -> Result<String, String> {
  let mut buffer = Vec::new();
  image.write_to(&mut std::io::Cursor::new(&mut buffer), ImageFormat::Png)
    .map_err(|e| format!("编码图片失败: {}", e))?;
  let base64_str = general_purpose::STANDARD.encode(&buffer);
  Ok(format!("data:image/png;base64,{}", base64_str))
}

#[derive(Debug, Serialize)]
struct ScreenInfo {
  id: u32,
  name: String,
  width: u32,
  height: u32,
  x: i32,
  y: i32,
  scale_factor: f64,
}

#[derive(Debug, Serialize)]
struct WindowInfo {
  id: u32,
  title: String,
  app_name: String,
  x: i32,
  y: i32,
  width: u32,
  height: u32,
}

#[tauri::command]
fn get_all_screens() -> Result<Vec<ScreenInfo>, String> {
  let monitors = Monitor::all().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
  
  let screen_infos: Result<Vec<_>, String> = monitors.iter().map(|m| {
    Ok(ScreenInfo {
      id: m.id().map_err(|e| format!("获取屏幕ID失败: {}", e))?,
      name: m.name().map_err(|e| format!("获取屏幕名称失败: {}", e))?,
      width: m.width().map_err(|e| format!("获取屏幕宽度失败: {}", e))?,
      height: m.height().map_err(|e| format!("获取屏幕高度失败: {}", e))?,
      x: m.x().map_err(|e| format!("获取屏幕X失败: {}", e))?,
      y: m.y().map_err(|e| format!("获取屏幕Y失败: {}", e))?,
      scale_factor: m.scale_factor().map_err(|e| format!("获取屏幕缩放失败: {}", e))? as f64,
    })
  }).collect();
  
  Ok(screen_infos?)
}

#[tauri::command]
fn get_all_windows() -> Result<Vec<WindowInfo>, String> {
  let windows = Window::all().map_err(|e| format!("获取窗口列表失败: {}", e))?;
  
  let mut window_infos = Vec::new();
  for w in &windows {
    let minimized = w.is_minimized().map_err(|e| format!("获取窗口状态失败: {}", e))?;
    if minimized {
      continue;
    }
    window_infos.push(WindowInfo {
      id: w.id().map_err(|e| format!("获取窗口ID失败: {}", e))? as u32,
      title: w.title().map_err(|e| format!("获取窗口标题失败: {}", e))?,
      app_name: w.app_name().map_err(|e| format!("获取窗口应用名失败: {}", e))?,
      x: w.x().map_err(|e| format!("获取窗口X失败: {}", e))?,
      y: w.y().map_err(|e| format!("获取窗口Y失败: {}", e))?,
      width: w.width().map_err(|e| format!("获取窗口宽度失败: {}", e))?,
      height: w.height().map_err(|e| format!("获取窗口高度失败: {}", e))?,
    });
  }
  
  Ok(window_infos)
}

#[tauri::command]
fn capture_primary_screen() -> Result<String, String> {
  let monitors = Monitor::all().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
  let primary = monitors.first().ok_or("未找到屏幕")?;
  let image = primary.capture_image().map_err(|e| format!("截图失败: {}", e))?;
  image_to_base64(image)
}

#[tauri::command]
fn capture_screen(screen_id: u32) -> Result<String, String> {
  let monitors = Monitor::all().map_err(|e| format!("获取屏幕信息失败: {}", e))?;
  let monitor = monitors.iter()
    .find(|m| {
      m.id().map(|id| id == screen_id).unwrap_or(false)
    })
    .ok_or(format!("屏幕 {} 不存在", screen_id))?;
  let image = monitor.capture_image().map_err(|e| format!("截图失败: {}", e))?;
  image_to_base64(image)
}

#[tauri::command]
fn capture_region(x: i32, y: i32, width: u32, height: u32) -> Result<String, String> {
  if width == 0 || height == 0 {
    return Err("区域尺寸无效".to_string());
  }
  
  let monitors = Monitor::all().map_err(|e| format!("获取屏幕列表失败: {}", e))?;
  
  for monitor in monitors {
    let mx = monitor.x().map_err(|e| format!("获取屏幕X失败: {}", e))?;
    let my = monitor.y().map_err(|e| format!("获取屏幕Y失败: {}", e))?;
    let mw = monitor.width().map_err(|e| format!("获取屏幕宽度失败: {}", e))? as i32;
    let mh = monitor.height().map_err(|e| format!("获取屏幕高度失败: {}", e))? as i32;
    
    if x >= mx && x < mx + mw && y >= my && y < my + mh {
      let mut image = monitor.capture_image().map_err(|e| format!("截图失败: {}", e))?;
      
      let img_x = (x - mx) as u32;
      let img_y = (y - my) as u32;
      
      let end_x = std::cmp::min(img_x + width, image.width());
      let end_y = std::cmp::min(img_y + height, image.height());
      
      if img_x >= image.width() || img_y >= image.height() {
        return Err("区域超出屏幕范围".to_string());
      }
      
      let cropped = image.sub_image(img_x, img_y, end_x - img_x, end_y - img_y).to_image();
      return image_to_base64(cropped);
    }
  }
  
  Err("无法找到指定区域所在的屏幕".to_string())
}

#[tauri::command]
fn capture_window(window_id: u32) -> Result<String, String> {
  let windows = Window::all().map_err(|e| format!("获取窗口列表失败: {}", e))?;
  let window = windows.iter()
    .find(|w| {
      w.id().map(|id| id as u32 == window_id).unwrap_or(false)
    })
    .ok_or(format!("窗口 {} 不存在", window_id))?;
  let image = window.capture_image().map_err(|e| format!("窗口截图失败: {}", e))?;
  image_to_base64(image)
}

#[tauri::command]
fn capture_region_interactive() -> Result<String, String> {
    #[cfg(target_os = "macos")]
    {
        let tmp_path = std::env::temp_dir().join(format!("nino_screenshot_{}.png", std::process::id()));
        let tmp_str = tmp_path.to_str().ok_or("路径错误")?.to_string();

        let _ = std::fs::remove_file(&tmp_path);

        let _ = std::process::Command::new("screencapture")
            .args(["-i", "-o", &tmp_str])
            .status();

        if !Path::new(&tmp_path).exists() {
            return Err("截图已取消".to_string());
        }

        let image_data = std::fs::read(&tmp_path)
            .map_err(|e| format!("读取截图文件失败: {}", e))?;

        if image_data.is_empty() {
            let _ = std::fs::remove_file(&tmp_path);
            return Err("截图已取消".to_string());
        }

        let _ = std::fs::remove_file(&tmp_path);

        let base64_str = general_purpose::STANDARD.encode(&image_data);
        Ok(format!("data:image/png;base64,{}", base64_str))
    }

    #[cfg(not(target_os = "macos"))]
    {
        Err("交互式截图当前仅支持 macOS".to_string())
    }
}

#[tauri::command]
fn save_screenshot(image_data: String, file_path: String) -> Result<(), String> {
  let base64_str = image_data.strip_prefix("data:image/png;base64,")
    .ok_or("无效的图片数据格式")?;
  let bytes = general_purpose::STANDARD.decode(base64_str)
    .map_err(|e| format!("解码图片数据失败: {}", e))?;
  std::fs::write(&file_path, bytes)
    .map_err(|e| format!("保存文件失败: {}", e))?;
  Ok(())
}

fn toggle_window(window: &WebviewWindow) {
    let is_visible = window.is_visible().unwrap_or(false);

    if is_visible {
        let _ = window.hide();
        return;
    }

    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
}

fn focus_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            focus_main_window(app);
        }))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        if let Some(window) = app.get_webview_window("main") {
                            toggle_window(&window);
                        }
                    }
                })
                .build(),
        )
        .setup(|app| {
            let shortcut = Shortcut::new(Some(Modifiers::ALT), Code::Space);
            let _ = app.global_shortcut().register(shortcut);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_local_ip_addresses, get_public_ip_info, get_all_screens, get_all_windows, capture_screen, capture_primary_screen, capture_region, capture_region_interactive, capture_window, save_screenshot, get_pixel_color, capture_magnifier, start_color_picker, stop_color_picker, cancel_color_picker])
        .run(tauri::generate_context!())
        .expect("failed to run nino Tools");
}
