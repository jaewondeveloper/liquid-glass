/**
 * Physics-based SVG displacement map for liquid glass refraction.
 * Encodes (dx, dy) in R/G channels; neutral = 128.
 */
const LiquidRefraction = (() => {
  const NEUTRAL = 128;

  function sdRoundRect(px, py, hw, hh, r) {
    const qx = Math.abs(px) - hw + r;
    const qy = Math.abs(py) - hh + r;
    return (
      Math.min(Math.max(qx, qy), 0) +
      Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) -
      r
    );
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function domeHeight(distInside, bezelPx) {
    if (distInside <= 0) return 0;
    const t = Math.min(1, distInside / bezelPx);
    return smoothstep(0, 1, t);
  }

  function refractOffset(nx, ny, nz, ior, gain) {
    const len = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / len, ny / len, nz / len];
    const eta = 1 / ior;
    const cosI = Math.max(-1, Math.min(1, n[2]));
    const k = 1 - eta * eta * (1 - cosI * cosI);
    if (k < 0) return [0, 0];

    const cosT = Math.sqrt(k);
    const rx = -(eta * cosI + cosT) * n[0];
    const ry = -(eta * cosI + cosT) * n[1];
    return [rx * gain, ry * gain];
  }

  /**
   * @returns {{ dataUrl: string, scale: number }}
   */
  function generateMap(opts) {
    const {
      width,
      height,
      borderRadius = 20,
      ior = 1.48,
      bezel = 0.42,
      strength = 1,
      supersample = 2,
    } = opts;

    const w = Math.max(32, Math.round(width * supersample));
    const h = Math.max(32, Math.round(height * supersample));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const imageData = ctx.createImageData(w, h);
    const data = imageData.data;

    const hw = w / 2;
    const hh = h / 2;
    const r = Math.min(borderRadius * supersample, hw, hh);
    const minSide = Math.min(w, h);
    const bezelPx = minSide * bezel;
    const maxDisp = minSide * 0.12 * strength;

    function heightAt(px, py) {
      const dist = sdRoundRect(px - hw, py - hh, hw, hh, r);
      return domeHeight(dist, bezelPx);
    }

    const sample = 1;

    for (let y = 0; y < h; y++) {
      const py = y + 0.5;
      for (let x = 0; x < w; x++) {
        const px = x + 0.5;
        const hx =
          heightAt(px + sample, py) - heightAt(px - sample, py);
        const hy =
          heightAt(px, py + sample) - heightAt(px, py - sample);
        const nx = -hx * 0.5;
        const ny = -hy * 0.5;
        const nz = 1;
        const [dx, dy] = refractOffset(nx, ny, nz, ior, maxDisp);
        const i = (y * w + x) * 4;
        data[i] = Math.round((dx / maxDisp) * 0.5 * 255 + NEUTRAL);
        data[i + 1] = Math.round((dy / maxDisp) * 0.5 * 255 + NEUTRAL);
        data[i + 2] = NEUTRAL;
        data[i + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);
    const scale = Math.round(maxDisp * 1.35 * (1 / supersample));

    return {
      dataUrl: canvas.toDataURL("image/png"),
      scale: Math.max(8, Math.min(80, scale)),
    };
  }

  return { generateMap };
})();
