import { useEffect, useCallback } from 'react';
import type { Resolution, ChartType } from '@/types/fyers';

interface KeyboardShortcutsConfig {
  onSearchFocus: () => void;
  onResolutionChange: (res: Resolution) => void;
  onChartTypeChange: (type: ChartType) => void;
  onPanLeft: () => void;
  onPanRight: () => void;
}

export function useKeyboardShortcuts(config: KeyboardShortcutsConfig): void {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Don't capture if user is typing in an input
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      switch (e.key) {
        case '/':
          e.preventDefault();
          config.onSearchFocus();
          break;
        case '1':
          config.onResolutionChange('1');
          break;
        case '2':
          config.onResolutionChange('5');
          break;
        case '3':
          config.onResolutionChange('15');
          break;
        case '4':
          config.onResolutionChange('60');
          break;
        case '5':
          config.onResolutionChange('D');
          break;
        case '6':
          config.onResolutionChange('W');
          break;
        case 'c':
        case 'C':
          config.onChartTypeChange('candle');
          break;
        case 'l':
        case 'L':
          config.onChartTypeChange('line');
          break;
        case 'h':
        case 'H':
          config.onChartTypeChange('heikin-ashi');
          break;
        case 'ArrowLeft':
          e.preventDefault();
          config.onPanLeft();
          break;
        case 'ArrowRight':
          e.preventDefault();
          config.onPanRight();
          break;
      }
    },
    [config]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}
