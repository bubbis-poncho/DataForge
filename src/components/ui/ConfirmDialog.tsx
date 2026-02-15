// DataForge - Confirmation Dialog Component
import React from 'react';
import { Modal, ModalFooter } from './Modal';
import { Button } from './Button';
import { AlertTriangle, Trash2, Info } from 'lucide-react';

interface ConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
}) => {
    const icons = {
        danger: <Trash2 className="w-6 h-6 text-status-critical" />,
        warning: <AlertTriangle className="w-6 h-6 text-status-warning" />,
        info: <Info className="w-6 h-6 text-status-info" />,
    };

    const bgColors = {
        danger: 'bg-status-critical/10',
        warning: 'bg-status-warning/10',
        info: 'bg-status-info/10',
    };

    const confirmVariants: Record<string, 'danger' | 'primary' | 'success'> = {
        danger: 'danger',
        warning: 'danger',
        info: 'primary',
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="sm" showCloseButton={false}>
            <div className="flex flex-col items-center text-center py-2">
                <div className={`p-3 rounded-full ${bgColors[variant]} mb-4`}>
                    {icons[variant]}
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-xs">{message}</p>
            </div>
            <ModalFooter className="justify-center">
                <Button variant="secondary" onClick={onClose}>{cancelLabel}</Button>
                <Button
                    variant={confirmVariants[variant]}
                    onClick={() => {
                        onConfirm();
                        onClose();
                    }}
                >
                    {confirmLabel}
                </Button>
            </ModalFooter>
        </Modal>
    );
};
