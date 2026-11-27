import { useEffect, useRef } from "react";

/**
 * 参考 bencho.dev 的克制半调点阵（Halftone Dot-Matrix）：
 * 平时以极低对比度的径向渐隐点阵衬底；鼠标滑过首屏时，周围点阵产生柔和的物理唤醒亮度与微位移。
 * 遵循 prefers-reduced-motion，静态模式下只绘制一帧。
 */
export function HeroDotField({ variant = "hero" }: { variant?: "hero" | "footer" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const readInkRgb = () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      return dark ? [255, 255, 255] : [24, 24, 22];
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const [r, g, b] = readInkRgb();
      const dark = r === 255;
      const gap = variant === "footer" ? 14 : 18;
      const cx = width * 0.5;
      const cy = variant === "footer" ? height * 1.05 : height * 0.46;
      const rx = Math.max(260, width * 0.48);
      const ry = Math.max(140, height * (variant === "footer" ? 0.92 : 0.68));

      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          const nx = (x - cx) / rx;
          const ny = (y - cy) / ry;
          const dist = Math.sqrt(nx * nx + ny * ny);
          if (dist > 1) continue;

          // 边缘自然衰减为 0，避免生硬矩形裁切
          const falloff = Math.pow(1 - dist, variant === "footer" ? 1.55 : 1.85);
          let alpha = falloff * (dark ? 0.13 : 0.105);
          let radius = 1.05;
          let ox = 0;
          let oy = 0;

          if (pointer.active && !reduced) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            const wakeR = 138;
            if (d2 < wakeR * wakeR) {
              const d = Math.sqrt(d2) || 1;
              const pull = Math.pow(1 - d / wakeR, 2);
              alpha += pull * (dark ? 0.34 : 0.24);
              radius += pull * 0.95;
              ox = (dx / d) * pull * 2.2;
              oy = (dy / d) * pull * 2.2;
            }
          }

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = () => {
      raf = 0;
      pointer.x += (pointer.tx - pointer.x) * 0.18;
      pointer.y += (pointer.ty - pointer.y) * 0.18;
      draw();
      if (
        pointer.active &&
        (Math.abs(pointer.tx - pointer.x) > 0.35 || Math.abs(pointer.ty - pointer.y) > 0.35)
      ) {
        raf = requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (!raf && !reduced) raf = requestAnimationFrame(tick);
    };

    const host = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
        pointer.active = true;
      }
      scheduleTick();
    };

    const onLeave = () => {
      pointer.active = false;
      draw();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const mo = new MutationObserver(() => draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    if (host && variant === "hero" && !reduced) {
      host.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerleave", onLeave);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      if (host && variant === "hero") {
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerleave", onLeave);
      }
    };
  }, [variant]);

  return <canvas aria-hidden="true" className={`dot-field is-${variant}`} ref={canvasRef} />;
}
