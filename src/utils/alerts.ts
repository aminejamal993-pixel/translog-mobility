import { Alert, Platform, Share } from 'react-native';

export async function shareText(title: string, message: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        await navigator.clipboard.writeText(`${title}\n\n${message}`);
        showAlert('Copié dans le presse-papiers', message);
        return;
      }
    } catch {
      // fallback to alert
    }
    showAlert(title, message);
    return;
  }

  try {
    await Share.share({ title, message });
  } catch {
    showAlert(title, message);
  }
}

export function showAlert(title: string, message?: string, onOk?: () => void): void {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(text);
    }
    onOk?.();
    return;
  }

  Alert.alert(
    title,
    message,
    onOk ? [{ text: 'OK', onPress: onOk }] : [{ text: 'OK' }]
  );
}

export function showConfirm(params: {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
}): void {
  const {
    title,
    message,
    confirmText = 'Confirmer',
    cancelText = 'Annuler',
    destructive = false,
    onConfirm,
  } = params;

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm(`${title}\n\n${message}`)) {
        onConfirm();
      }
    } else {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    {
      text: confirmText,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}
