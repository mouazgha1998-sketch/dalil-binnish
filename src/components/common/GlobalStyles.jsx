export default function GlobalStyles() {
  return <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap');
    * { box-sizing: border-box; }
    body { margin: 0; }
    :root[data-theme="light"] {
      color-scheme: light;
      --text: #1f2937;
      --text-h: #1f2937;
      --bg: #f9fafb;
      --border: #e5e7eb;
      --code-bg: #f3f4f6;
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --text: #e2e8f0;
      --text-h: #f1f5f9;
      --bg: #111827;
      --border: #334155;
      --code-bg: #1e293b;
    }
    [data-theme="light"] { color-scheme: light; }
    [data-theme="dark"] { color-scheme: dark; }
    [data-theme="dark"] input,
    [data-theme="dark"] textarea,
    [data-theme="dark"] select {
      background-color: #202a44 !important;
      border-color: #3a4968 !important;
      color: #f1f5f9 !important;
    }
    [data-theme="dark"] input::placeholder,
    [data-theme="dark"] textarea::placeholder {
      color: #aab6ca;
    }
    [data-theme="dark"] [style*="background: rgb(255, 255, 255)"],
    [data-theme="dark"] [style*="background: rgb(250, 250, 250)"],
    [data-theme="dark"] [style*="background: rgb(248, 248, 248)"],
    [data-theme="dark"] [style*="background: rgb(248, 249, 250)"],
    [data-theme="dark"] [style*="background: rgb(245, 246, 250)"],
    [data-theme="dark"] [style*="background: rgb(245, 245, 245)"],
    [data-theme="dark"] [style*="background: rgb(243, 244, 246)"],
    [data-theme="dark"] [style*="background: rgb(236, 240, 241)"],
    [data-theme="dark"] [style*="background: rgb(240, 240, 240)"],
    [data-theme="dark"] [style*="background-color: rgb(255, 255, 255)"],
    [data-theme="dark"] [style*="background-color: rgb(250, 250, 250)"],
    [data-theme="dark"] [style*="background-color: rgb(248, 249, 250)"],
    [data-theme="dark"] [style*="background-color: rgb(240, 240, 240)"] {
      background: #16213e !important;
      border-color: #2a3a59 !important;
      color: #e2e8f0 !important;
    }
    [data-theme="dark"] :is(
      [style*="background: rgb(255, 255, 255)"],
      [style*="background: rgb(250, 250, 250)"],
      [style*="background: rgb(248, 248, 248)"],
      [style*="background: rgb(248, 249, 250)"],
      [style*="background: rgb(245, 246, 250)"],
      [style*="background: rgb(245, 245, 245)"],
      [style*="background: rgb(243, 244, 246)"],
      [style*="background: rgb(236, 240, 241)"],
      [style*="background: rgb(240, 240, 240)"],
      [style*="background-color: rgb(255, 255, 255)"],
      [style*="background-color: rgb(250, 250, 250)"],
      [style*="background-color: rgb(248, 249, 250)"],
      [style*="background-color: rgb(240, 240, 240)"]
    ) [style*="color: rgb(44, 62, 80)"],
    [data-theme="dark"] :is(
      [style*="background: rgb(255, 255, 255)"],
      [style*="background: rgb(250, 250, 250)"],
      [style*="background: rgb(248, 248, 248)"],
      [style*="background: rgb(248, 249, 250)"],
      [style*="background: rgb(245, 246, 250)"],
      [style*="background: rgb(245, 245, 245)"],
      [style*="background: rgb(243, 244, 246)"],
      [style*="background: rgb(236, 240, 241)"],
      [style*="background: rgb(240, 240, 240)"],
      [style*="background-color: rgb(255, 255, 255)"],
      [style*="background-color: rgb(250, 250, 250)"],
      [style*="background-color: rgb(248, 249, 250)"],
      [style*="background-color: rgb(240, 240, 240)"]
    ) :is(
      [style*="color: rgb(52, 73, 94)"],
      [style*="color: rgb(0, 0, 0)"],
      [style*="color: rgb(102, 102, 102)"],
      [style*="color: rgb(136, 136, 136)"],
      [style*="color: rgb(153, 153, 153)"],
      [style*="color: rgb(127, 140, 141)"]
    ) {
      color: #e2e8f0 !important;
    }
    [data-theme="dark"] [style*="border: 1px solid rgb(240, 240, 240)"],
    [data-theme="dark"] [style*="border: 1.5px solid rgb(240, 240, 240)"] {
      border-color: #2a3a59 !important;
    }
    @keyframes fadeInUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
    @keyframes homeCardRipple { to { transform: translate(-50%, -50%) scale(1); opacity: 0; } }
    .home-card-ripple {
      position: absolute;
      z-index: 0;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.45);
      pointer-events: none;
      transform: translate(-50%, -50%) scale(0);
      animation: homeCardRipple 450ms ease-out forwards;
    }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes flipToAd { 0% { transform: rotateY(0deg); } 100% { transform: rotateY(180deg); } }
    @keyframes flipToElec { 0% { transform: rotateY(180deg); } 100% { transform: rotateY(0deg); } }
    .flip-card { perspective: 1000px; height: auto; min-height: 88px; margin: 12px 16px; }
    .flip-card-inner { position: relative; width: 100%; height: 88px; transform-style: preserve-3d; transition: transform 0.7s cubic-bezier(.4,0,.2,1); }
    .flip-card-inner.flipped { transform: rotateY(180deg); }
    .flip-card-front, .flip-card-back { position: absolute; top: 0; left: 0; width: 100%; height: 100%; backface-visibility: hidden; border-radius: 14px; overflow: hidden; }
    .flip-card-back { transform: rotateY(180deg); }
  `}</style>;
}
