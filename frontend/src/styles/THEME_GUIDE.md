# KROG VAMS Production Theme System

A versatile, enterprise-grade theme system designed for multi-role dashboards and interfaces.

## Theme Colors

- **Primary**: Purple (#7c3aed) - Main brand color
- **Secondary**: Blue (#3b82f6) - Accent color
- **Background**: Dark Navy (#0f172a) - Main background
- **Error**: Red (#ef4444) - Alert/danger states
- **Success**: Green (#22c55e) - Success states
- **Warning**: Amber (#f59e0b) - Warning states

## Button Variants

### Primary (Default)
- Gradient purple-to-blue
- Full width, large text
- Hover: lift effect + shadow
- Use: Main actions, submissions

### Secondary
- Dark background, light border
- Full width
- Use: Alternative actions

### Alert/Danger
- Red background
- Glow effect on hover
- Use: Destructive actions (lockdown, delete, etc.)

### Success
- Green background
- Use: Confirmation, completion actions

### Outline
- Transparent with purple border
- Use: Secondary options

### Sizes
- `.btn-sm` - Small (padding & font size reduced)
- `.btn-lg` - Large (padding & font size increased)

## Badges

Color variants with full opacity indicators:
- `.badge-primary` - Purple badge
- `.badge-success` - Green badge
- `.badge-error` - Red badge
- `.badge-warning` - Yellow badge
- `.badge-secondary` - Blue badge

Use in role indicators, status labels, etc.

## Status Indicators

Small blinking dots for active/inactive status:
- `.status-indicator.active` - Green (blinking)
- `.status-indicator.inactive` - Gray
- `.status-indicator.alert` - Red (blinking)
- `.status-indicator.warning` - Yellow (blinking)

## Card Variants

### Default Card
Basic bordered card with hover effects:
```html
<div class="card">Content</div>
```

### Action Card
Interactive card for clickable actions:
```html
<div class="card-action">
  <div class="card-action-icon">🚪</div>
  <h3>Gate Check-In</h3>
  <p>Register visitor entry</p>
</div>
```

### Alert Card
Red-tinted card for warnings/errors:
```html
<div class="card-alert">
  <h3>Alert</h3>
  <p>Action required</p>
</div>
```

### Success Card
Green-tinted card for success states:
```html
<div class="card-success">
  <h3>Success</h3>
  <p>Action completed</p>
</div>
```

## Components

### Role Header
Header for role-specific dashboards:
```html
<div class="role-header">
  <div class="role-header-left">
    <div class="role-header-icon">🛡️</div>
    <div class="role-header-content">
      <h2>Gate Checkpoint Officer</h2>
      <p>Main Perimeter Security • Station: Gate 1</p>
    </div>
  </div>
  <div class="role-header-right">
    <button class="btn-alert">TRIGGER LOCKDOWN ALERT</button>
  </div>
</div>
```

### Tab Navigation
For switching between sections:
```html
<div class="tabs-container">
  <button class="tab-button active">Gate Check-In</button>
  <button class="tab-button">Walk-in Register</button>
  <button class="tab-button">Gate Check-Out</button>
  <button class="tab-button">Active Logs (2)</button>
</div>
```

### Section Header
Organize dashboard sections:
```html
<div class="section-header">
  <span class="section-header-icon">📋</span>
  <h2>Scan Pre-Registered Visitor / Contractor QR</h2>
  <p>Use tablet camera or enter passkey</p>
</div>
```

### Info Display
Show key information:
```html
<div class="info-display">
  <div class="info-display-label">Status</div>
  <div class="info-display-value">Active</div>
</div>
```

## Grid Layouts

Responsive grid systems:
- `.grid-2` - 2 columns on desktop, 1 on mobile
- `.grid-3` - 3 columns on desktop, 2 on tablet, 1 on mobile
- `.grid-4` - 4 columns on desktop, 2 on tablet, 1 on mobile

```html
<div class="grid-3">
  <div class="card-action">Gate Check-In</div>
  <div class="card-action">Walk-in Register</div>
  <div class="card-action">Gate Check-Out</div>
</div>
```

## Messages

### Error Message
```html
<div class="error-message">Invalid credentials</div>
```

### Success Message
```html
<div class="success-message">Visitor checked in successfully</div>
```

### Warning Message
```html
<div class="warning-message">This action cannot be undone</div>
```

## Flex Utilities

- `.flex-between` - justify-content: space-between
- `.flex-center` - center both axes
- `.flex-gap` - gap: var(--spacing-lg)
- `.flex-gap-sm` - gap: var(--spacing-md)

## Text Utilities

- `.text-center` - text-align: center
- `.text-muted` - Muted gray text
- `.text-secondary` - Secondary text color
- `.text-primary` - Primary purple color
- `.text-success` - Success green
- `.text-error` - Error red
- `.text-warning` - Warning yellow

## Spacing Utilities

### Padding
- `.p-sm`, `.p-md`, `.p-lg`

### Margin
- `.m-sm`, `.m-md`, `.m-lg`
- `.mb-sm`, `.mb-md`, `.mb-lg` (bottom margin only)

## Responsive Breakpoints

- **Desktop**: 1024px+
- **Tablet**: 640px - 1023px
- **Mobile**: Below 640px

All grid, card, and layout components automatically adjust at these breakpoints.

## Usage Examples

### Guard Dashboard Header
```html
<div class="role-header">
  <div class="role-header-left">
    <div class="role-header-icon">🚨</div>
    <div class="role-header-content">
      <h2>Gate Checkpoint Officer</h2>
      <p>Main Perimeter Security • Sergeant Thomas Reyes • Station: Gate 1</p>
    </div>
  </div>
  <div class="role-header-right">
    <button class="btn-alert btn-lg">⚠️ TRIGGER LOCKDOWN ALERT</button>
  </div>
</div>
```

### Quick Action Grid
```html
<div class="grid-4">
  <div class="card-action">
    <div class="card-action-icon">📱</div>
    <h3>Gate Check-In</h3>
    <p>Register visitor entry</p>
  </div>
  <div class="card-action">
    <div class="card-action-icon">👤</div>
    <h3>Walk-in Register</h3>
    <p>Manual visitor entry</p>
  </div>
  <div class="card-action">
    <div class="card-action-icon">📤</div>
    <h3>Gate Check-Out</h3>
    <p>Register visitor exit</p>
  </div>
  <div class="card-action">
    <div class="card-action-icon">📊</div>
    <h3>Active Logs (2)</h3>
    <span class="badge badge-success">Live</span>
  </div>
</div>
```

## Color Scheme for Different Roles

The theme supports all roles with consistent visual hierarchy:
- **System Admin**: Purple gradient theme (default)
- **School Admin**: Purple gradient theme
- **Guards**: Dark with red alert capabilities
- **Teachers**: Purple gradient theme
- **Finance/Support**: Consistent theme

All components work seamlessly across roles using CSS classes.

## Animations

- **Pulse**: Logo/icons (.animate-pulse)
- **Blink**: Status indicators (2s cycle)
- **Float**: Dashboard cards
- **Lift**: Button hover effects
- **Fade**: Message transitions

## Dark Mode Native

The entire system is built for dark mode:
- High contrast text on dark backgrounds
- Reduced glare with carefully chosen colors
- Anti-fatigue design for long shifts
- Perfect for security/operations centers

---

**Theme Version**: 1.0  
**Last Updated**: 2026-09-14  
**Status**: Production Ready
