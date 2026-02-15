// DataForge - Keyboard Shortcuts Overlay
import React, { useEffect, useState, useCallback } from 'react';
import { useStore } from '../../stores/useStore';
import { Keyboard, X } from 'lucide-react';

interface Shortcut {
    keys: string[];
    label: string;
    action: () => void;
}

export const KeyboardShortcuts: React.FC = () => {
    const [showOverlay, setShowOverlay] = useState(false);
    const { setActiveView, openModal, theme, setTheme } = useStore();

    const shortcuts: Shortcut[] = [
        { keys: ['?'], label: 'Show keyboard shortcuts', action: () => setShowOverlay(true) },
        { keys: ['G', 'D'], label: 'Go to Dashboard', action: () => setActiveView('dashboard') },
        { keys: ['G', 'S'], label: 'Go to Schemas', action: () => setActiveView('schemas') },
        { keys: ['G', 'E'], label: 'Go to Entities', action: () => setActiveView('entities') },
        { keys: ['G', 'R'], label: 'Go to Relationships', action: () => setActiveView('relationships') },
        { keys: ['G', 'V'], label: 'Go to Visualize', action: () => setActiveView('visualize') },
        { keys: ['N', 'S'], label: 'New Schema', action: () => openModal('new-schema') },
        { keys: ['N', 'E'], label: 'New Entity', action: () => openModal('new-entity') },
        { keys: ['N', 'R'], label: 'New Relationship', action: () => openModal('new-relationship') },
        { keys: ['T'], label: 'Toggle theme', action: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
    ];

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        // Don't trigger shortcuts in input fields
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        if (target.isContentEditable) return;

        // Check for ? key to toggle overlay
        if (e.key === '?') {
            e.preventDefault();
            setShowOverlay(v => !v);
            return;
        }

        // Escape to close overlay
        if (e.key === 'Escape' && showOverlay) {
            setShowOverlay(false);
            return;
        }
    }, [showOverlay]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    // Two-key chord handling
    useEffect(() => {
        let firstKey = '';
        let timer: ReturnType<typeof setTimeout>;

        const handleChord = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
            if (target.isContentEditable) return;

            const key = e.key.toUpperCase();

            if (firstKey) {
                const combo = [firstKey, key];
                const shortcut = shortcuts.find(
                    s => s.keys.length === 2 && s.keys[0] === combo[0] && s.keys[1] === combo[1]
                );
                if (shortcut) {
                    e.preventDefault();
                    shortcut.action();
                    setShowOverlay(false);
                }
                firstKey = '';
                clearTimeout(timer);
            } else if (['G', 'N'].includes(key)) {
                firstKey = key;
                timer = setTimeout(() => { firstKey = ''; }, 800);
            } else if (key === 'T' && !e.ctrlKey && !e.metaKey) {
                const shortcut = shortcuts.find(s => s.keys.length === 1 && s.keys[0] === 'T');
                if (shortcut) shortcut.action();
            }
        };

        window.addEventListener('keydown', handleChord);
        return () => {
            window.removeEventListener('keydown', handleChord);
            clearTimeout(timer);
        };
    }, [shortcuts]);

    if (!showOverlay) {
        return (
            <button
                onClick={() => setShowOverlay(true)}
                className="fixed bottom-4 right-4 z-40 p-2 bg-card border border-border rounded-lg shadow-seb-m text-muted-foreground hover:text-foreground transition-all hover:scale-105"
                title="Keyboard shortcuts (?)"
            >
                <Keyboard className="w-4 h-4" />
            </button>
        );
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowOverlay(false)}
        >
            <div
                className="bg-card border border-border rounded-lg shadow-2xl p-6 max-w-md w-full mx-4 animate-scale-in"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                        <Keyboard className="w-5 h-5 text-brand-secondary" />
                        <h3 className="font-semibold text-foreground">Keyboard Shortcuts</h3>
                    </div>
                    <button
                        onClick={() => setShowOverlay(false)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="space-y-4">
                    {/* Navigation */}
                    <div>
                        <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Navigation</h4>
                        <div className="space-y-1.5">
                            {shortcuts.filter(s => s.keys[0] === 'G').map(s => (
                                <ShortcutRow key={s.label} keys={s.keys} label={s.label} />
                            ))}
                        </div>
                    </div>

                    {/* Create */}
                    <div>
                        <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Create</h4>
                        <div className="space-y-1.5">
                            {shortcuts.filter(s => s.keys[0] === 'N').map(s => (
                                <ShortcutRow key={s.label} keys={s.keys} label={s.label} />
                            ))}
                        </div>
                    </div>

                    {/* General */}
                    <div>
                        <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">General</h4>
                        <div className="space-y-1.5">
                            <ShortcutRow keys={['?']} label="Toggle this overlay" />
                            <ShortcutRow keys={['T']} label="Toggle theme" />
                            <ShortcutRow keys={['Esc']} label="Close modal / overlay" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ShortcutRow: React.FC<{ keys: string[]; label: string }> = ({ keys, label }) => (
    <div className="flex items-center justify-between">
        <span className="text-sm text-foreground/80">{label}</span>
        <div className="flex items-center gap-1">
            {keys.map((key, i) => (
                <React.Fragment key={i}>
                    {i > 0 && <span className="text-[10px] text-muted-foreground">then</span>}
                    <kbd className="px-1.5 py-0.5 text-xs font-mono bg-muted border border-border rounded text-foreground min-w-[24px] text-center">
                        {key}
                    </kbd>
                </React.Fragment>
            ))}
        </div>
    </div>
);
