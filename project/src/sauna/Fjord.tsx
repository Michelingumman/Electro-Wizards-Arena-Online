import { useEffect, useRef } from 'react';

// Original pixel scenery drawn on a low resolution grid.
export function Fjord({ warm = 20 }: { warm?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const ink = '#100f26';
    function paint(t: number) {
      let seed = 127;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const rect = (x: number, y: number, w: number, h: number, color: string) => {
        c.fillStyle = color;
        c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
      };
      const sky = [
        '#161838',
        '#1a2045',
        '#1f2c56',
        '#243763',
        '#344773',
        '#51517b',
        '#845c80',
        '#e77e78',
        '#ffa872',
      ];
      sky.forEach((v, i) => rect(0, i * 9, 240, 9, v));
      for (let x = 0; x < 240; x += 2) {
        const scale = Math.sin(x * 0.042 + t * 0.12) * 7;
        for (let band = 0; band < 2; band++) {
          const y = 21 + scale + Math.sin(x * 0.081 + t * 0.23) * 4 + band * 6;
          for (let k = 0; k < 8; k++) {
            c.globalAlpha = (8 - k) * 0.063;
            rect(x, y - k * 2, 2, 2, band ? '#5ea2db' : '#49efb5');
          }
        }
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 80; i++) {
        const x = rand() * 240,
          y = rand() * 49;
        const lit = Math.sin(i + t) > 0.88;
        rect(x, y, 1, 1, lit ? '#fffbd9' : '#8995ca');
        if (lit && i % 3 === 0) {
          rect(x - 1, y, 3, 1, '#e1fff8');
          rect(x, y - 1, 1, 3, '#e1fff8');
        }
      }
      for (let y = -9; y <= 9; y++) {
        const dx = Math.round(Math.sqrt(84 - y * y));
        rect(192 - dx, y + 20, 2 * dx + 1, 1, '#ffe7a4');
      }
      for (let x = 0; x < 240; x++) {
        const h =
          31 + Math.sin(x * 0.07) * 6 + Math.sin(x * 0.18) * 2 - Math.abs(18 - (x % 36)) * 0.8 + rand() * 2;
        rect(x, 77 - h, 1, h, '#35375f');
        if (h > 26) rect(x, 77 - h, 1, 1 + (h - 26) * 0.46, '#b3b0ce');
      }
      function pine(x: number, y: number, h: number, fill: string, shade: string) {
        rect(x - 1, y - h, 2, h, fill);
        for (let k = 0; k < 4; k++) {
          for (let d = 0; d < h * 0.38; d += 2) {
            const r = Math.floor(d * 0.38 + k * 0.028 * h);
            rect(x - r, y - h + k * h * 0.165 + d, 2 * r + 1, 2, fill);
            if (r > 2) rect(x + r - 2, y - h + k * h * 0.165 + d, 2, 1, shade);
          }
        }
      }
      for (let x = 0; x < 240; x += 4) pine(x, 78, 8 + rand() * 14, '#201e44', '#464370');
      rect(0, 77, 240, 35, '#253962');
      for (let y = 77; y < 112; y++) {
        const w = Math.sin(0.91 * y + t) * 7;
        rect(190 + w - 4, y, 8 + rand() * 5, 1, y % 3 ? '#da8681' : '#615478');
        for (let i = 0; i < 6; i++)
          rect(rand() * 240 + Math.sin(y + t), y, 2 + rand() * 13, 1, i % 2 ? '#4b5481' : '#1c2a51');
      }
      const trees = [
        [2, 92, 68],
        [19, 87, 54],
        [40, 85, 40],
        [55, 84, 53],
        [178, 82, 41],
        [232, 88, 68],
        [213, 86, 42],
      ];
      for (const [x, y, h] of trees) pine(x, y, h, '#171938', '#3b3e66');
      for (let x = 0; x < 186; x++) {
        const h = 6 + Math.sin(x * 0.07) * 2 + Math.floor(rand() * 1.5);
        rect(x, 82, 1, h, ink);
        rect(x, 81, 1, 2, '#9b93b5');
      }
      // Reflections of the cabin's windows.
      for (let i = 0; i < 58; i++)
        rect(
          76 + rand() * 77 + Math.sin(t + i) * 2,
          89 + rand() * 22,
          2 + rand() * 6,
          1,
          i % 2 ? '#975076' : '#f59855',
        );
      rect(73, 45, 91, 40, ink);
      for (let j = 0; j < 9; j++) {
        rect(75, 49 + j * 4, 87, 3, '#90432e');
        rect(75, 49 + j * 4, 87, 1, '#c56134');
        rect(122, 49 + j * 4, 40, 3, '#693037');
      }
      rect(141, 22, 10, 19, ink);
      rect(143, 23, 6, 13, '#883d37');
      rect(140, 21, 12, 3, '#c7c0d8');
      for (let i = 0; i < 11; i++) {
        const s = (t * 4 + i * 2) % 23;
        c.globalAlpha = (23 - s) / 40;
        rect(144 + s * 0.36 + Math.sin(s * 0.42 + t) * 2, 19 - s, 4 + s * 0.15, 3, '#fce9ff');
      }
      c.globalAlpha = 1;
      for (let j = 0; j < 30; j++) {
        const x = 98 - j;
        rect(x, 23 + j, j * 2 + 46, 3, ink);
        rect(
          x,
          23 + j,
          j * 2 + 44,
          2,
          j < 3 ? '#fbf2df' : j < 6 ? '#ada9cb' : j % 4 === 0 ? '#523149' : '#34243c',
        );
        rect(x + 1, 23 + j, j * 2, 2, '#9e462b');
        rect(x + 2, 23 + j, j * 2 - 2, 1, '#ca6933');
        rect(x, 23 + j, 3, 2, '#f6eadb');
        rect(x + j * 2 - 1, 23 + j, 3, 2, '#b9b8de');
      }
      rect(93, 39, 11, 10, ink);
      rect(95, 41, 7, 6, '#ffb34e');
      rect(98, 41, 1, 7, ink);
      for (const x of [78, 132]) {
        rect(x, 57, 24, 20, ink);
        rect(x + 2, 59, 20, 15, '#fe8835');
        rect(x + 2, 61, 20, 9, '#ffcf53');
        rect(x + 3, 62, 18, 4, Math.floor(t * 4) % 3 ? '#fff294' : '#ffc657');
        rect(x + 11, 58, 2, 18, '#642f34');
        rect(x + 1, 66, 21, 2, '#6c2f35');
        rect(x - 1, 77, 26, 2, '#ffc471');
        const glow = c.createRadialGradient(x + 12, 65, 2, x + 12, 65, 29);
        glow.addColorStop(0, '#ff8e203f');
        glow.addColorStop(1, '#ff772200');
        c.fillStyle = glow;
        c.fillRect(x - 19, 32, 63, 64);
      }
      rect(105, 55, 15, 30, ink);
      rect(107, 57, 11, 27, '#ed8037');
      rect(109, 59, 7, 22, '#aa4125');
      rect(109, 59, 7, 11, '#ffd64b');
      rect(114, 73, 2, 2, '#fff2bb');
      for (let x = 123; x < 169; x += 6) {
        const y = 52 + Math.sin(((x - 123) / 44) * Math.PI) * 4;
        rect(x, y, 2, 3, (x + Math.round(t * 2)) % 4 ? '#ffe564' : '#f76b4f');
      }
      for (let y = 0; y < 8; y++) {
        const w = 17 + y * 3;
        rect(111 - w, 84 + y * 4, w * 2, 4, ink);
        rect(112 - w, 84 + y * 4, w * 2 - 2, 3, y % 2 ? '#874847' : '#ab6049');
        rect(104, 84 + y * 4, 14, 1, '#ea9055');
      }
      pine(8, 117, 84, ink, '#293157');
      pine(220, 121, 63, ink, '#30365e');
      rect(142, 91, 41, 2, ink);
      rect(145, 90, 35, 3, '#6e3c36');
      for (let i = 0; i < 15; i++) {
        const x = i - 7;
        const h = 5 + Math.round(((8 - Math.abs(x)) * (1.3 + Math.sin(t * 7 + x * 3) * 0.65) * warm) / 100);
        rect(162 + x, 90 - h, 1, h, '#ff592c');
        rect(162 + x, 92 - h * 0.8, 1, h * 0.7, '#ffbb36');
        if (Math.abs(x) < 4) rect(162 + x, 89 - h * 0.35, 1, h * 0.38, '#fff8b6');
      }
      for (let i = 0; i < 13; i++) {
        const p = (t * 9 + i * 5) % 24;
        rect(158 + i * 0.67 + Math.sin(p + i) * 3, 85 - p, 1, 1, '#ffa942');
      }
    }
    function frame() {
      paint(reduced.matches ? 0 : Math.floor(performance.now() / 125) / 8);
    }
    frame();
    const id = setInterval(() => {
      if (!document.hidden && !reduced.matches) frame();
    }, 125);
    return () => clearInterval(id);
  }, [warm]);
  return (
    <canvas
      ref={ref}
      className="fjord"
      width={240}
      height={112}
      role="img"
      aria-label="Bastu under norrsken vid en fjord"
    />
  );
}
