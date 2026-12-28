import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import type { ThemePalette } from '@/src/theme/tokens';
import {
  drawStaticBackdrop,
  renderDynamicSceneToCanvas,
  STAGE_VIEW_H,
  STAGE_VIEW_W,
} from './canvas2dRenderer';
import type { SceneFrame } from './lessons';

export interface PuppyCanvasWebHandle {
  drawFrame: (frame: SceneFrame) => void;
}

interface PuppyCanvasWebProps {
  initialFrame: SceneFrame;
  palette: ThemePalette;
  isDark: boolean;
}

export const PuppyCanvasWeb = forwardRef<
  PuppyCanvasWebHandle,
  PuppyCanvasWebProps
>(function PuppyCanvasWeb({ initialFrame, palette, isDark }, ref) {
  const containerRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const backdropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropKeyRef = useRef<string>('');
  const latestFrameRef = useRef<SceneFrame>(initialFrame);
  const paletteRef = useRef<ThemePalette>(palette);
  const isDarkRef = useRef<boolean>(isDark);
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({
    w: 680,
    h: 410,
    dpr: 2,
  });

  paletteRef.current = palette;
  isDarkRef.current = isDark;

  const paint = (frame: SceneFrame) => {
    latestFrameRef.current = frame;
    const canvas = canvasElRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) return;

    const scaleX = w / STAGE_VIEW_W;
    const scaleY = h / STAGE_VIEW_H;
    const bKey = `${w}x${h}_${isDarkRef.current ? 'd' : 'l'}_${frame.prop}_${frame.trainerX ?? 'n'}`;

    if (!backdropCanvasRef.current || backdropKeyRef.current !== bKey) {
      const off =
        backdropCanvasRef.current ?? document.createElement('canvas');
      off.width = w;
      off.height = h;
      const bCtx = off.getContext('2d');
      if (bCtx) {
        bCtx.save();
        bCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        bCtx.clearRect(0, 0, STAGE_VIEW_W, STAGE_VIEW_H);
        drawStaticBackdrop(
          bCtx,
          frame.prop,
          frame.trainerX,
          paletteRef.current,
          isDarkRef.current
        );
        bCtx.restore();
      }
      backdropCanvasRef.current = off;
      backdropKeyRef.current = bKey;
    }

    renderDynamicSceneToCanvas(
      ctx,
      backdropCanvasRef.current,
      w,
      h,
      frame,
      paletteRef.current,
      isDarkRef.current,
      scaleX,
      scaleY
    );
  };

  useImperativeHandle(ref, () => ({
    drawFrame(frame: SceneFrame) {
      paint(frame);
    },
  }));

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const hostNode = containerRef.current as unknown as HTMLElement | null;
    if (!hostNode || typeof document === 'undefined') return;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    hostNode.innerHTML = '';
    hostNode.appendChild(canvas);
    canvasElRef.current = canvas;

    const syncCanvasResolution = () => {
      const rect = hostNode.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssW = rect.width > 10 ? rect.width : STAGE_VIEW_W;
      const cssH = rect.height > 10 ? rect.height : STAGE_VIEW_H;
      const pxW = Math.round(cssW * dpr);
      const pxH = Math.round(cssH * dpr);
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
        sizeRef.current = { w: pxW, h: pxH, dpr };
        backdropKeyRef.current = '';
      }
      paint(latestFrameRef.current);
    };

    syncCanvasResolution();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncCanvasResolution());
      ro.observe(hostNode);
    }

    return () => {
      if (ro) ro.disconnect();
      canvasElRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    backdropKeyRef.current = '';
    paint(latestFrameRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, isDark, initialFrame]);

  return <View ref={containerRef} style={styles.fill} />;
});

const styles = StyleSheet.create({
  fill: {
    width: '100%',
    height: '100%',
  },
});
