const $ = (id) => document.getElementById(id);

export function shannon(bandwidthKHz, snrDb) {
  if (!Number.isFinite(bandwidthKHz) || bandwidthKHz <= 0) {
    throw new Error("带宽 B 必须是大于 0 的数。");
  }
  if (!Number.isFinite(snrDb)) {
    throw new Error("信噪比必须是有效数字。");
  }
  const snr = Math.pow(10, snrDb / 10);
  const spectralEfficiency = Math.log2(1 + snr);
  const capacityBps = bandwidthKHz * 1000 * spectralEfficiency;
  return {
    bandwidthKHz, snrDb, snr, spectralEfficiency,
    capacityBps, capacityMbps: capacityBps / 1e6
  };
}

function snrFromDb(snrDb) {
  return Math.pow(10, snrDb / 10);
}

let chart;

function createChart() {
  chart = new Chart($("chart"), {
    type: "scatter",
    data: { datasets: [
      { label: "η = log₂(1 + S/N)", data: [], showLine: true,
        pointRadius: 0, borderColor: "#007c70", borderWidth: 2 },
      { label: "当前取值", data: [], pointRadius: 5,
        backgroundColor: "#bd3150" }
    ] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      scales: {
        x: { min: 0, max: 40,
          title: { display: true, text: "信噪比 SNR (dB)" } },
        y: { min: 0,
          title: { display: true, text: "频谱效率 η (bit/s/Hz)" } }
      }
    }
  });
}

function draw(stats) {
  if (!globalThis.Chart) return;
  const curve = [];
  for (let db = 0; db <= 40.001; db += 0.5) {
    curve.push({ x: db, y: Math.log2(1 + snrFromDb(db)) });
  }
  if (!chart) createChart();
  chart.data.datasets[0].data = curve;
  chart.data.datasets[1].data = [{
    x: stats.snrDb, y: stats.spectralEfficiency
  }];
  chart.update("none");
}

function run() {
  try {
    const bw = $("bw").valueAsNumber;
    const snrDb = $("snr").valueAsNumber;
    const s = shannon(bw, snrDb);
    $("error").textContent = "";
    const bwText = s.bandwidthKHz >= 1000
      ? (s.bandwidthKHz / 1000).toFixed(3).replace(/\.?0+$/, "") + " MHz"
      : s.bandwidthKHz + " kHz";
    $("bw-out").textContent = bwText;
    $("snr-out").textContent = s.snr.toPrecision(4);
    $("capacity").textContent = s.capacityMbps.toPrecision(4) + " Mbit/s";
    $("efficiency").textContent = s.spectralEfficiency.toFixed(3) + " bit/s/Hz";
    $("summary").textContent =
      `当 B = ${bwText}、SNR = ${s.snrDb} dB（线性 ${s.snr.toPrecision(4)}）时，C = ${s.capacityMbps.toPrecision(4)} Mbit/s。`;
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
  $("bw").addEventListener("input", run);
  $("snr").addEventListener("input", run);
  run();
}
