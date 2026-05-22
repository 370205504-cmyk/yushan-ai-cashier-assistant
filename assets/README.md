# 🎨 应用图标

本目录包含雨姗AI收银助手的应用图标文件。

---

## 📁 文件列表

| 文件名 | 说明 | 尺寸 | 格式 |
|--------|------|------|------|
| `icon.png` | 应用主图标 | 1832x1832 | PNG |
| `icon-original.png` | 原始图标备份 | 1832x1832 | PNG |
| `preview.html` | 图标预览页面 | - | HTML |
| `README.md` | 本说明文件 | - | Markdown |

---

## 🎯 图标预览

打开 `preview.html` 文件可以预览图标在不同尺寸下的显示效果。

或者直接查看 `icon.png` 文件。

---

## 🔄 转换格式

### PNG 转 ICO (Windows)

由于网络问题，ICO文件无法自动生成。您可以选择以下方式：

#### 方式一：在线工具（推荐）⭐

1. 访问: https://convertio.co/png-ico/
2. 上传 `icon.png` 文件
3. 点击转换并下载
4. 将下载的文件重命名为 `icon.ico`
5. 替换本目录下的文件

#### 方式二：桌面软件

**免费工具：**
- **GIMP** (https://www.gimp.org/)
  - 打开图标 → 另存为 → 选择 .ico 格式
- **IcoFX** (Windows专用)
- **ImageMagick** (命令行工具)

**付费工具：**
- Adobe Photoshop
- CorelDRAW

#### 方式三：命令行工具

```bash
# 使用 ImageMagick (需要安装)
convert icon.png -define icon:auto-resize="256,128,96,64,48,32,16" icon.ico

# 使用 png2ico (Node.js工具)
npm install -g png2ico
png2ico icon.png -o icon.ico
```

---

## 📐 尺寸要求

### Windows ICO
- 主图标: 256x256 或 512x512
- 包含多种尺寸: 16, 32, 48, 64, 128, 256
- 文件格式: .ico

### macOS ICNS
- 主图标: 1024x1024 或 512x512
- 包含多种尺寸: 16, 32, 64, 128, 256, 512, 1024
- 文件格式: .icns

### Linux
- 主图标: 512x512 或 256x256
- 包含多种尺寸: 16, 32, 48, 64, 128, 256, 512
- 文件格式: .png

### Electron Builder

Electron Builder 支持直接使用 PNG 图标，会自动生成所需的所有尺寸。

---

## 💡 图标设计说明

### 设计理念
- **主题**: AI智能收银系统
- **风格**: 现代科技感、简洁专业
- **配色**: 蓝色渐变 + 紫色 + 霓虹光效
- **元素**: 
  - 智能收银终端
  - AI神经网络元素
  - 数字化界面

### 设计原则
✅ 简洁清晰，易于识别
✅ 专业可信的商业形象
✅ 适合多种尺寸和背景
✅ 符合现代化软件图标标准

---

## 🎨 图标更新

如果需要更新图标：

1. **准备新图标**
   - 推荐尺寸: 1024x1024 或更大
   - 格式: PNG (支持透明背景)
   - 确保清晰度高

2. **替换文件**
   - 将新图标保存为 `icon.png`
   - 保留原文件备份为 `icon-original.png`

3. **重新预览**
   - 打开 `preview.html` 查看效果

4. **转换格式**（如需要）
   - 按上述方法转换为 ICO/ICNS

---

## 📦 使用图标

### 在 Electron 项目中

项目已配置好图标，Electron Builder 会自动使用 `assets/icon.png`。

### 在 HTML 中

```html
<img src="assets/icon.png" alt="图标">
```

### 在 Electron 代码中

```javascript
const icon = path.join(__dirname, 'assets', 'icon.png');
new BrowserWindow({
  width: 1280,
  height: 800,
  icon: icon
});
```

---

## ⚠️ 注意事项

1. **文件路径**: 图标文件必须放在 `assets/` 目录下
2. **文件名**: 必须命名为 `icon.png` 或 `icon.ico`
3. **尺寸**: 推荐使用 256x256 或更大的图标
4. **透明背景**: PNG图标支持透明背景，效果更好
5. **测试**: 打包前先测试图标在不同尺寸下的显示效果

---

## 🆘 遇到问题？

### 图标不显示？
- 检查文件路径是否正确
- 确认文件格式是否支持
- 尝试清理缓存重新打包

### 打包失败？
- 确保图标文件存在
- 检查文件权限
- 查看 electron-builder 文档

---

**更新时间**: 2026-05-22
**图标版本**: v5.2.0
