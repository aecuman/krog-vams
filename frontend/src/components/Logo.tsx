import React from 'react';

interface LogoProps {
  variant?: 'full' | 'icon' | 'horizontal';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ variant = 'full', size = 'md', className = '' }) => {
  const sizeMap = {
    sm: { width: 28, height: 28 },
    md: { width: 40, height: 40 },
    lg: { width: 64, height: 64 },
  };

  const currentSize = sizeMap[size];

  if (variant === 'icon') {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <img 
          src="/assets/logos/krog-logo-icon.svg" 
          alt="KROG Security" 
          width={currentSize.width}
          height={currentSize.height}
          style={{ display: 'block' }}
        />
      </div>
    );
  }

  if (variant === 'horizontal') {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <img 
          src="/assets/logos/krog-logo-icon.svg" 
          alt="KROG Security" 
          width={currentSize.width}
          height={currentSize.height}
          style={{ display: 'block' }}
        />
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#FFFFFF', lineHeight: 1.2 }}>
            KROG
          </div>
          <div style={{ fontSize: '0.65rem', color: '#FDB913', letterSpacing: '0.05em', fontWeight: 600 }}>
            SECURITY LTD
          </div>
        </div>
      </div>
    );
  }

  // Full logo with text below
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <img 
        src="/assets/logos/krog-logo-full.svg" 
        alt="KROG Security LTD" 
        width={currentSize.width * 2}
        height={currentSize.height * 2}
        style={{ display: 'block' }}
      />
    </div>
  );
};
