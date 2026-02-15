// DataForge - Button Component
import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-brand-primary text-white hover:bg-brand-secondary focus:ring-brand-primary shadow-seb-s active:scale-95',
    secondary: 'bg-neutral-L1-02 text-neutral-L3-01 border border-neutral-L3-02/30 hover:bg-white hover:border-brand-primary/30 focus:ring-neutral-L3-02 shadow-seb-xs',
    ghost: 'text-neutral-L3-03 hover:text-brand-primary hover:bg-white/60 focus:ring-neutral-L3-02',
    danger: 'bg-status-critical text-white hover:bg-status-critical/90 focus:ring-status-critical shadow-seb-s',
    success: 'bg-status-positive text-white hover:bg-status-positive/90 focus:ring-status-positive shadow-seb-s',
  };

  const sizes = {
    sm: 'h-8 px-3 text-[12px]',
    md: 'h-10 px-6 text-detail font-semibold',
    lg: 'h-12 px-8 text-base font-semibold',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : icon ? (
        <span className="w-4 h-4">{icon}</span>
      ) : null}
      {children}
    </button>
  );
};
