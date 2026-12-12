import { useContext } from 'react';
import { ToastContext } from '../context/ToastContext';

/**
 * Returns toast notification triggers and active toast state.
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
