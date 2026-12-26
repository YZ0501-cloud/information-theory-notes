const $ = (id) => document.getElementById(id);

let worker, timer, chart, last;

function finish() {
  clearTimeout(timer);
  $("run").disabled = false;
  $("stop").disabled = true;
}

function abort(message) {
  worker?.terminate();
  worker = undefined;
  finish();
  $("status").textContent = message;
}

function draw(result) {
  if (!globalThis.Chart) {
    $("status").textContent = "计算成功；图表库未加载，可下载 CSV。";
    return;
  }
  chart?.destroy();
  chart = new Chart($("chart"), {
    type: "scatter",
    data: { datasets: [
      { label: "h2(p)", data: result.curve, showLine: true,
        pointRadius: 0, borderColor: "#007c70" },
      { label: "Selected p", pointRadius: 6,
        backgroundColor: "#bd3150",
        data: [{ x: result.p, y: result.entropy }] }
    ] },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: false,
      scales: {
        x: { min: 0, max: 1,
          title: { display: true, text: "p" } },
        y: { min: 0, max: 1,
          title: { display: true, text: "h2(p) (bits)" } }
      }
    }
  });
}

function createWorker() {
  worker = new Worker(new URL("worker.mjs", import.meta.url),
    { type: "module" });
  worker.onmessage = ({ data }) => {
    finish();
    if (data.error) { abort("运行失败：" + data.error); return; }
    last = data.result;
    $("result").textContent =
      `p = ${last.p.toFixed(3)}, h2(p) = ${last.entropy.toFixed(6)} bits`;
    $("status").textContent = "计算完成（Python / Pyodide）";
    $("csv").disabled = false;
    draw(last);
  };
  worker.onerror = (event) => {
    event.preventDefault();
    abort("加载失败，请检查网络、资源路径或浏览器控制台。");
  };
}

$("controls").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!$("controls").reportValidity()) return;
  const p = Number($("p").value);
  if (!Number.isFinite(p) || p < 0 || p > 1) return;
  $("run").disabled = true;
  $("stop").disabled = false;
  $("csv").disabled = true;
  $("result").textContent = "";
  $("status").textContent = "正在加载 Python 并计算，首次运行可能较慢……";
  try {
    if (!worker) createWorker();
    timer = setTimeout(() => abort("等待超时，可重试或查看预计算结果图。"),
      90000);
    worker.postMessage({ p });
  } catch (error) { abort("启动失败：" + error.message); }
});

$("stop").addEventListener("click", () => abort("已停止，可再次运行。"));

window.addEventListener("pagehide", () => worker?.terminate());

$("csv").addEventListener("click", () => {
  if (!last) return;
  const text = "p,binary_entropy_bits\n" +
    last.curve.map(({ x, y }) => `${x},${y}`).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = "binary-entropy.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
