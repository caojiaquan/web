# Logo 组件

一个用于显示Base64编码图片的Logo组件，支持自定义宽高和其他属性。

## 功能特性

- 🖼️ **Base64图片支持**：内置Base64编码的图片数据
- 📏 **灵活尺寸**：支持数字或字符串形式的宽高设置
- 🎨 **样式定制**：支持自定义样式和CSS类名
- 📱 **响应式**：自动适应容器大小
- 🔄 **事件回调**：支持图片加载成功/失败回调

## 使用方法

### 基础用法

```tsx
import Logo from '@/components/Logo'

// 默认大小
<Logo />

// 指定像素大小
<Logo width={200} height={60} />

// 使用百分比或其他CSS单位
<Logo width="100%" height="auto" />
```

### 高级用法

```tsx
// 带样式定制
<Logo 
  width={150} 
  height={50}
  className="my-logo"
  style={{ margin: '20px' }}
  alt="公司Logo"
/>

// 带事件回调
<Logo 
  width={200} 
  height={80}
  onLoad={() => console.log('Logo加载完成')}
  onError={() => console.log('Logo加载失败')}
/>
```

## API 接口

### LogoProps

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| width | `number \| string` | `'auto'` | 图片宽度，可以是像素值或CSS单位 |
| height | `number \| string` | `'auto'` | 图片高度，可以是像素值或CSS单位 |
| alt | `string` | `'Logo'` | 图片的替代文本 |
| className | `string` | - | 额外的CSS类名 |
| style | `React.CSSProperties` | - | 额外的内联样式 |
| onError | `(event) => void` | - | 图片加载错误时的回调函数 |
| onLoad | `(event) => void` | - | 图片加载成功时的回调函数 |

## 使用场景

### 1. 页面头部Logo
```tsx
// 在Header组件中使用
<header>
  <Logo width={120} height={40} />
  <nav>...</nav>
</header>
```

### 2. 登录页面Logo
```tsx
// 大尺寸显示
<div className="login-header">
  <Logo width={300} height={100} />
</div>
```

### 3. 侧边栏Logo
```tsx
// 紧凑尺寸
<aside>
  <Logo width={80} height={30} />
  <nav>...</nav>
</aside>
```

### 4. 响应式Logo
```tsx
// 使用CSS媒体查询
<Logo 
  width="100%" 
  height="auto"
  style={{ maxWidth: '200px' }}
/>
```

## 自定义Base64图片

要更换Logo图片，请修改 `Logo.tsx` 文件中的 `base64Image` 变量：

```tsx
const base64Image = `data:image/svg+xml;base64,YOUR_BASE64_STRING_HERE`
```

### 生成Base64图片的方法

1. **在线工具**：使用在线Base64编码工具
2. **命令行**：
   ```bash
   # 将图片转换为Base64
   base64 -i your-logo.png
   ```
3. **JavaScript**：
   ```javascript
   // 在浏览器中转换
   const canvas = document.createElement('canvas')
   const ctx = canvas.getContext('2d')
   const img = new Image()
   img.onload = () => {
     canvas.width = img.width
     canvas.height = img.height
     ctx.drawImage(img, 0, 0)
     const base64 = canvas.toDataURL()
     console.log(base64)
   }
   img.src = 'path/to/your/logo.png'
   ```

## 样式定制示例

### CSS类名方式
```css
.my-logo {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s ease;
}

.my-logo:hover {
  transform: scale(1.05);
}
```

### 内联样式方式
```tsx
<Logo 
  width={200}
  height={60}
  style={{
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    cursor: 'pointer'
  }}
/>
```

## 性能优化

- ✅ **内置图片**：Base64图片内置在组件中，减少网络请求
- ✅ **缓存友好**：图片随组件一起缓存
- ✅ **懒加载**：如果需要，可以配合React.lazy使用
- ✅ **体积优化**：建议使用SVG格式，体积更小且可缩放

## 注意事项

1. **Base64大小**：Base64编码会增加约33%的文件大小
2. **图片格式**：推荐使用SVG格式，支持矢量缩放
3. **响应式**：使用百分比宽度时注意容器的约束
4. **可访问性**：确保提供有意义的alt文本
