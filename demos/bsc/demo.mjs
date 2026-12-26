const $ = (id) => document.getElementById(id);

export function h2(p) {
  if (!(p > 0 && p < 1)) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}

export function bscStats(p, q) {
  if (!Number.isFinite(p) || p < 0 || p > 1) {
    throw new Error("交叉概率 p 必须在 0 到 1 之间。");
  }
  if (!Number.isFinite(q) || q < 0 || q > 1) {
    throw new Error("输入分布 q 必须在 0 到 1 之间。");
  }
  const hx = h2(q);
  const cond = h2(p);
  const py1 = q * p + (1 - q) * (1 - p);
  const hy = h2(py1);
  let mutual = hy - cond;
  if (mutual < 0 && mutual > -1e-12) mutual = 0;
  return { p, q, hx, cond, hy, mutual, capacity: 1 - h2(p) };
}

let chart;

function createChart() {
  chart = new Chart($("chart"), {
    type: "scatter",
    data: { datasets: [
      { label: "I(X;Y)（当前 q）", data: [], showLine: true,
        pointRadius: 0, borderColor: "#007c70", borderWidth: 2 },
      { label: "容量 C = 1 − h₂(p)", data: [], showLine: true,
        pointRadius: 0, borderColor: "#c77700", borderWidth: 2,
        borderDash: [6, 4] },
      { label: "当前取值", data: [], pointRadius: 5,
        backgroundColor: "#bd3150" }
    ] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      scales: {
        x: { min: 0, max: 1,
          title: { display: true, text: "交叉概率 p" } },
        y: { min: 0, max: 1,
          title: { display: true, text: "比特" } }
      }
    }
  });
}

function draw(stats) {
  if (!globalThis.Chart) return;
  const curve = [];
  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    const py1 = stats.q * p + (1 - stats.q) * (1 - p);
    curve.push({ x: p, y: Math.max(0, h2(py1) - h2(p)) });
  }
  const capacity = [];
  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    capacity.push({ x: p, y: 1 - h2(p) });
  }
  if (!chart) createChart();
  chart.data.datasets[0].data = curve;
  chart.data.datasets[1].data = capacity;
  chart.data.datasets[2].data = [{ x: stats.p, y: stats.mutual }];
  chart.update("none");
}

function run() {
  try {
    const p = $("p").valueAsNumber;
    const q = $("q").valueAsNumber;
    const s = bscStats(p, q);
    $("error").textContent = "";
    $("hx").textContent = s.hx.toFixed(4) + " bit";
    $("hyx").textContent = s.cond.toFixed(4) + " bit";
    $("hy").textContent = s.hy.toFixed(4) + " bit";
    $("mutual").textContent = s.mutual.toFixed(4) + " bit";
    $("capacity").textContent = s.capacity.toFixed(4) + " bit";
    const full = Math.abs(s.q - 0.5) < 1e-9;
    $("summary").textContent = full
      ? `q = 0.5 时达到信道容量：I(X;Y) = C = ${s.mutual.toFixed(4)} bit。`
      : `当前 I(X;Y) = ${s.mutual.toFixed(4)} bit，低于容量 C = ${s.capacity.toFixed(4)} bit；q = 0.5 时达到容量。`;
    draw(s);
  } catch (error) {
    $("error").textContent = error.message;
  }
}

if (typeof document !== "undefined") {
  $("controls").addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  $("p").addEventListener("input", run);
  $("q").addEventListener("input", run);
  run();
}
