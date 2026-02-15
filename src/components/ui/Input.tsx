// DataForge - Input Component
import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s/g, '-');

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-neutral-L3-03 mb-1.5 uppercase tracking-wide"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          className={`
            flex h-11 w-full rounded-seb border border-neutral-L3-02/40 bg-card px-4 py-2.5 text-detail
            ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium
            placeholder:text-neutral-L3-03 focus-visible:outline-none focus-visible:ring-1
            focus-visible:ring-brand-primary focus-visible:border-brand-primary disabled:cursor-not-allowed disabled:opacity-50
            transition-all duration-200 shadow-seb-xs
            ${icon ? 'pl-10' : ''}
            ${error ? 'border-status-critical focus-visible:ring-status-critical' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1 text-xs text-red-400">{error}</p>
      )}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s/g, '-');

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-neutral-L3-03 mb-1.5 uppercase tracking-wide"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`
          w-full bg-card border border-neutral-L3-02/40 rounded-seb px-4 py-2.5
          text-neutral-L3-01 placeholder-neutral-L3-03/50 text-detail
          focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary
          transition-all duration-200 resize-none shadow-seb-xs
          disabled:opacity-50 disabled:cursor-not-allowed
          ${error ? 'border-status-critical focus:border-status-critical focus:ring-status-critical' : ''}
          ${className}
        `}
        {...props}
      />
      {error && (
        <p className="mt-1 text-xs text-red-400">{error}</p>
      )}
    </div>
  );
};
