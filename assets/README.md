# 图标文件说明

请在此目录下放置应用图标文件，命名为：
- `icon.png` - PNG格式，建议尺寸：256x256 或 512x512
- `icon.ico` - Windows图标格式，包含多种尺寸
- `icon.icns` - Mac图标格式（仅Mac打包需要）

## 图标制作工具

### 在线工具
- https://convertico.com/ - PNG转ICO
- https://cloudconvert.com/ - 格式转换
- https://icon.kitchen/ - 图标生成器

### 桌面工具
- GIMP - 免费开源图像编辑
- Adobe Photoshop - 专业图像编辑
- IcoFX - Windows图标编辑器
- Iconographer - Mac图标编辑器

## 图标规格

### Windows (icon.ico)
- 包含多种尺寸：16x16, 32x32, 48x48, 64x64, 128x128, 256x256
- 建议使用256x256作为主图标
- 格式：.ico

### Mac (icon.icns)
- 包含多种尺寸：16x16, 32x32, 64x64, 128x128, 256x256, 512x512, 1024x1024
- 格式：.icns

### Linux (icon.png)
- 建议尺寸：512x512 或 256x256
- 格式：.png

## 临时图标

在正式图标准备好之前，可以使用以下方式：

1. 使用网站 favicon
2. 使用在线图标生成器
3. 使用项目logo转换
4. 暂时使用空白占位图（electron会使用默认图标）
