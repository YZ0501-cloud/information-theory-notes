const $ = (id) => document.getElementById(id);

export function parseProbabilities(text) {
  const tokens = String(text).trim().split(/[\s,，;；]+/).filter(Boolean);
  if (tokens.length < 2) {
    throw new Error("请至少输入 2 个概率，用逗号或空格分隔。");
  }
  if (tokens.length > 64) {
    throw new Error("最多支持 64 个符号。");
  }
  const probs = tokens.map((token) => Number(token));
  for (const p of probs) {
    if (!Number.isFinite(p) || p <= 0 || p > 1) {
      throw new Error("每个概率必须是大于 0 且不超过 1 的数。");
    }
  }
  const sum = probs.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > 1e-3) {
    throw new Error(`概率之和必须为 1（当前为 ${sum.toFixed(6)}）。`);
  }
  return probs;
}

export function entropy(probs) {
  return probs.reduce((sum, p) => sum - p * Math.log2(p), 0);
}

export function huffman(probs) {
  if (!Array.isArray(probs) || probs.length < 2) {
    throw new Error("至少需要 2 个符号。");
  }
  let nodes = probs.map((p, index) => ({
    weight: p, min: index, index, left: null, right: null
  }));
  while (nodes.length > 1) {
    nodes.sort((a, b) => (a.weight - b.weight) || (a.min - b.min));
    const a = nodes.shift();
    const b = nodes.shift();
    nodes.push({
      weight: a.weight + b.weight,
      min: Math.min(a.min, b.min),
      index: -1, left: a, right: b
    });
  }
  const codes = new Array(probs.length).fill("");
  const stack = [[nodes[0], ""]];
  while (stack.length) {
    const [node, prefix] = stack.pop();
    if (node.index >= 0) {
      codes[node.index] = prefix;
    } else {
      if (node.left) stack.push([node.left, prefix + "0"]);
      if (node.right) stack.push([node.right, prefix + "1"]);
    }
  }
  const lengths = codes.map((code) => code.length);
  const H = entropy(probs);
  const averageLength = probs.reduce(
    (sum, p, i) => sum + p * lengths[i], 0);
  const efficiency = averageLength > 0 ? H / averageLength : 0;
  return {
    codes, lengths, entropy: H, averageLength,
    efficiency, redundancy: 1 - efficiency
  };
}

function render(probs, result) {
  $("entropy").textContent = result.entropy.toFixed(4) + " bit/符号";
  $("avg-length").textContent = result.averageLength.toFixed(4) + " bit/符号";
  $("efficiency").textContent = (result.efficiency * 100).toFixed(2) + "%";
  $("redundancy").textContent = (result.redundancy * 100).toFixed(2) + "%";
  const tbody = $("codes");
  tbody.replaceChildren();
  probs.forEach((p, i) => {
    const tr = document.createElement("tr");
    const cells = [String(i + 1), String(p), result.codes[i], String(result.lengths[i])];
    for (const text of cells) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  });
}

function run() {
  try {
    const probs = parseProbabilities($("probs").value);
    const result = huffman(probs);
    $("error").textContent = "";
    render(probs, result);
  } catch (error) {
    $("error").textContent = error.message;
  }
}

if (typeof document !== "undefined") {
  $("controls").addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  document.querySelectorAll("[data-probs]").forEach((button) => {
    button.addEventListener("click", () => {
      $("probs").value = button.dataset.probs;
      run();
    });
  });
  run();
}
