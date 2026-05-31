# liquid-glass

Apple Liquid Glass 스타일을 **CSS `backdrop-filter` + JavaScript 굴절 맵**으로 구현한 데모입니다.

[GeekNews #21762](https://news.hada.io/topic?id=21762)의 CSS/SVG 접근에, Snell 법칙 기반 displacement map 생성을 더해 굴절 품질을 높였습니다.

## 실행

`index.html`을 브라우저에서 열면 됩니다 (빌드 도구·Node.js 불필요).

```
c:\Users\신 재원\Projects\liquid-glass-site\index.html
```

**Chrome** 권장 — SVG `backdrop-filter` 굴절 지원.

## 구조

| 파일 | 역할 |
|------|------|
| `index.html` | 데모 페이지 |
| `css/styles.css` | 글래스 스타일 (블러 10px) |
| `js/refraction.js` | 돔 높이장 + Snell 법칙 → displacement map |
| `js/glass.js` | 패널별 SVG 필터 생성·리사이즈 연동 |

## data 속성

- `data-refract` — JS 굴절 활성화
- `data-ior` — 굴절률 (기본 `1.48`)
- `data-bezel` — 가장자리 곡률 영역 비율 (기본 `0.42`)
- `data-strength` — 굴절 강도 (기본 `1`)
- `data-radius` — border-radius px (미지정 시 CSS 값 사용)

## 라이선스

MIT
