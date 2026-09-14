import React from 'react';

interface LogoProps {
  variant?: 'full' | 'icon' | 'horizontal';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ variant = 'full', size = 'md', className = '' }) => {
  const sizeMap = {
    sm: { icon: 24, text: 14 },
    md: { icon: 32, text: 18 },
    lg: { icon: 48, text: 24 },
  };

  const currentSize = sizeMap[size];

  if (variant === 'icon') {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div
          style={{
            width: currentSize.icon,
            height: currentSize.icon,
            background: 'linear-gradient(135deg, #001F4D 0%, #003A7A 100%)',
            borderRadius: '8px',
            border: '2px solid #FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FDB913',
            fontWeight: 'bold',
            fontSize: `${currentSize.icon * 0.6}px`,
          }}
        >
          KV
        </div>
      </div>
    );
  }

  if (variant === 'horizontal') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div
          style={{
            width: currentSize.icon,
            height: currentSize.icon,
            background: 'linear-gradient(135deg, #001F4D 0%, #003A7A 100%)',
            borderRadius: '6px',
            border: '2px solid #FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FDB913',
            fontWeight: 'bold',
            fontSize: `${currentSize.icon * 0.5}px`,
          }}
        >
          KV
        </div>
        <div>
          <div style={{ fontSize: `${currentSize.text}px`, fontWeight: 'bold', color: '#001F4D' }}>
            KROG
          </div>
          <div style={{ fontSize: `${currentSize.text * 0.6}px`, color: '#FDB913', letterSpacing: '2px' }}>
            SECURITY LTD
          </div>
        </div>
      </div>
    );
  }

  // Full logo with shield
  return (
    <div className={`flex flex-col items-center justify-center gap-2 ${className}`}>
      <div
        style={{
          width: currentSize.icon * 1.5,
          height: currentSize.icon * 1.5,
          background: 'linear-gradient(135deg, #001F4D 0%, #003A7A 100%)',
          borderRadius: '12px',
          border: '3px solid #FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FDB913',
          fontWeight: 'bold',
          fontSize: `${currentSize.icon}px`,
          position: 'relative',
        }}
      >
        🛡️
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: `${currentSize.text}px`, fontWeight: 'bold', color: '#001F4D' }}>
          KROG SECURITY
        </div>
        <div style={{ fontSize: `${currentSize.text * 0.5}px`, color: '#FDB913', letterSpacing: '1px' }}>
          Your Safety Partner
        </div>
      </div>
    </div>
  );
};
