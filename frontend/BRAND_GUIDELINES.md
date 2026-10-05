# KROG Security LTD - Brand Guidelines

## Brand Identity

**Company Name:** KROG Security LTD  
**Tagline:** Your Safety Partner  
**Industry:** Visitor & Access Management System (VAMS)

---

## Color Palette

### Primary Colors

| Color Name | Hex Code | RGB | Usage |
|-----------|----------|-----|-------|
| Navy Blue (Primary) | #001F4D | 0, 31, 77 | Main backgrounds, headers, primary elements |
| Navy Dark | #000E24 | 0, 14, 36 | Darker backgrounds, shadows |
| Navy Light | #003A7A | 0, 58, 122 | Hover states, secondary backgrounds |
| White (Secondary) | #FFFFFF | 255, 255, 255 | Text, contrast elements |
| White Light | #F5F5F5 | 245, 245, 245 | Subtle backgrounds |
| Yellow/Gold (Accent) | #FDB913 | 253, 185, 19 | Highlights, accents, interactive elements |
| Yellow Dark | #E6A900 | 230, 169, 0 | Hover states, darker accents |

### Supporting Colors

| Color Name | Hex Code | Usage |
|-----------|----------|-------|
| Success | #10B981 | Success states, confirmations |
| Error | #DC2626 | Error states, alerts, danger actions |
| Warning | #F59E0B | Warning states, caution elements |

### Text Colors

| Usage | Color | Hex Code |
|-------|-------|----------|
| Primary Text | White | #FFFFFF |
| Secondary Text | Light Gray | #E8E8E8 |
| Muted Text | Gray | #B0B0B0 |

---

## Typography

### Font Family
Primary: System UI fonts (Segoe UI, Roboto, etc.)

### Font Sizes

| Level | Size | Weight | Usage |
|-------|------|--------|-------|
| H1 | 2.25rem (36px) | 700 | Page titles |
| H2 | 1.875rem (30px) | 700 | Section headers |
| H3 | 1.5rem (24px) | 700 | Subsection headers |
| H4 | 1.25rem (20px) | 700 | Card titles |
| Base | 1rem (16px) | 400 | Body text |
| Small | 0.875rem (14px) | 400 | Secondary text |
| XSmall | 0.75rem (12px) | 600 | Labels, badges |

---

## Component Styling

### Buttons

#### Primary Button
- **Background:** Linear gradient from Navy Blue to Navy Light
- **Text Color:** White
- **Border:** None
- **Hover:** Transform up 2px, shadow effect

#### Secondary Button
- **Background:** Transparent or Navy Light with opacity
- **Text Color:** White
- **Border:** 1px solid Yellow/Gold
- **Hover:** Yellow/Gold background

#### Action Button
- **Background:** Yellow/Gold gradient
- **Text Color:** Navy Blue
- **Border:** None
- **Hover:** Transform up, shadow with Yellow glow

### Cards

- **Background:** Linear gradient (Navy Blue to Navy Light with opacity)
- **Border:** 2px solid Yellow/Gold or rgba(253, 185, 19, 0.3)
- **Border Radius:** 12px
- **Shadow:** Box shadow with navy opacity
- **Hover:** Border becomes more opaque, shadow increases, slight lift

### Input Fields

- **Background:** rgba(255, 255, 255, 0.08)
- **Border:** 1px solid Yellow/Gold
- **Text Color:** White
- **Placeholder Color:** rgba(255, 255, 255, 0.6)
- **Focus:** Enhanced background opacity, shadow with Yellow glow

### Badges & Status Indicators

#### Primary Badge
- **Background:** rgba(253, 185, 19, 0.2)
- **Text Color:** #FDB913
- **Border:** 1px solid #FDB913

#### Success Badge
- **Background:** rgba(34, 197, 94, 0.2)
- **Text Color:** #86efac
- **Border:** 1px solid #10B981

#### Error Badge
- **Background:** rgba(239, 68, 68, 0.2)
- **Text Color:** #FCA5A5
- **Border:** 1px solid #DC2626

---

## Logo

### Logo Variants

1. **Full Logo** - Complete KROG Security LTD shield with text
2. **Icon Logo** - Shield only (square format)
3. **Horizontal Logo** - Icon + text side-by-side

### Logo Usage

- **Minimum Size:** 24px × 24px (icon variant)
- **Placement:** Top-left of navbar, login page header
- **Clear Space:** Minimum of 1/4 the logo width on all sides
- **Color Requirements:** Navy blue shield with white border and white text

### Files

- Full Logo: `/public/assets/logos/krog-logo-full.svg`
- Icon Logo: `/public/assets/logos/krog-logo-icon.svg`

---

## Layout Standards

### Page Backgrounds
- **Default:** Linear gradient from #001F4D to #003A7A
- **Content Areas:** Navy Blue with 0.85-0.95 opacity overlays

### Spacing System

| Scale | Value |
|-------|-------|
| XS | 0.25rem (4px) |
| Small | 0.5rem (8px) |
| Medium | 1rem (16px) |
| Large | 1.5rem (24px) |
| XLarge | 2rem (32px) |
| 2XLarge | 3rem (48px) |

### Border Radius

| Size | Value |
|------|-------|
| Small | 4px |
| Medium | 8px |
| Large | 12px |
| XLarge | 16px |

---

## Navigation & Header

### Navbar Style
- **Background:** Linear gradient from Navy Blue to Navy Light
- **Border Bottom:** 3px solid Yellow/Gold
- **Height:** ~64px
- **Text Color:** White
- **Logo:** Icon + "KROG SECURITY" + "VISITOR MANAGEMENT SYSTEM"

### Active Tab/Button State
- **Background:** Yellow/Gold gradient
- **Text Color:** Navy Blue
- **Border:** 2px solid Yellow/Gold
- **Shadow:** Glow effect with Yellow

---

## Accessibility

### Contrast Requirements
- All text meets WCAG AA contrast ratios
- Navy Blue (#001F4D) on White (#FFFFFF) - Contrast ratio: 14.5:1
- Yellow/Gold (#FDB913) on Navy Blue - Contrast ratio: 7.2:1

### Focus States
- All interactive elements have visible focus indicators
- Focus outline: 2px solid Yellow/Gold with shadow

---

## Implementation Files

### CSS Custom Properties (theme.css)
```css
--color-primary: #001F4D
--color-accent: #FDB913
--color-text: #FFFFFF
--color-background: #001F4D
/* ... and more */
```

### Component Files
- `Navbar.tsx` - Navigation with brand logo
- `Logo.tsx` - Logo component with variants
- `ProtectedLayout.tsx` - Main layout wrapper

### Style Files
- `theme.css` - Brand colors and typography
- `navbar.css` - Navigation styling
- `login.css` - Login page styling
- `dashboard.css` - Dashboard page styling
- `guard-dashboard.css` - Guard dashboard styling
- `mfa.css` - MFA page styling

---

## Version Control

**Version:** 1.0  
**Last Updated:** 2026-09-14  
**Created By:** UI Design Team
