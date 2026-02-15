import React, { useState, useRef, useEffect } from 'react';

interface EditableLabelProps {
    initialValue: string;
    onSave: (value: string) => void;
    className?: string;
    inputClassName?: string;
}

export const EditableLabel: React.FC<EditableLabelProps> = ({
    initialValue,
    onSave,
    className = '',
    inputClassName = '',
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [value, setValue] = useState(initialValue);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue]);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            finishEditing();
        } else if (e.key === 'Escape') {
            setValue(initialValue);
            setIsEditing(false);
        }
    };

    const finishEditing = () => {
        if (value.trim() && value !== initialValue) {
            onSave(value.trim());
        } else {
            setValue(initialValue); // Revert if empty
        }
        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onBlur={finishEditing}
                onKeyDown={handleKeyDown}
                className={`bg-background text-foreground border border-brand-primary rounded px-1 py-0.5 outline-none min-w-[100px] ${inputClassName}`}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
            />
        );
    }

    return (
        <span
            onDoubleClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
            }}
            className={`cursor-text hover:bg-muted/50 rounded px-1 -ml-1 transition-colors border border-transparent hover:border-border/50 ${className}`}
            title="Double-click to rename"
        >
            {value}
        </span>
    );
};
