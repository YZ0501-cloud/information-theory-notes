const $ = (id) => document.getElementById(id);

export function polyRemainder(dividend, divisor) {
  if (typeof dividend !== "string" || !/^[01]+$/.test(dividend)) {
    throw new Error("被除数必须是仅含 0/1 的非空比特串。");
  }
  if (typeof divisor !== "string" || !/^[01]+$/.test(divisor)) {
    throw new Error("生成多项式必须是仅含 0/1 的比特串。");
  }
  if (divisor.length < 2 || divisor[0] !== "1" ||
      divisor[divisor.length - 1] !== "1") {
    throw new Error("生成多项式需以 1 开头、以 1 结尾，且至少 2 位。");
  }
  if (dividend.length > 200) {
    throw new Error("比特串过长（最多 200 位）。");
  }
  const r = divisor.length - 1;
  const a = [...dividend].map(Number);
  const g = [...divisor].map(Number);
  for (let i = 0; i + r < a.length; i++) {
    if (a[i]) {
      for (let j = 0; j <= r; j++) a[i + j] ^= g[j];
    }
  }
  return a.slice(-r).join("").padStart(r, "0");
}

export function encodeCyclic(message, generator) {
  if (typeof message !== "string" || !/^[01]+$/.test(message)) {
    throw new Error("信息位必须是仅含 0/1 的非空比特串。");
  }
  if (message.length > 128) {
    throw new Error("信息位过长（最多 128 位）。");
  }
  if (typeof generator !== "string" || !/^[01]+$/.test(generator)) {
    throw new Error("生成多项式必须是仅含 0/1 的比特串。");
  }
  if (generator.length < 2 || generator[0] !== "1" ||
      generator[generator.length - 1] !== "1") {
    throw new Error("生成多项式需以 1 开头、以 1 结尾，且至少 2 位。");
  }
  if (generator.length > 65) {
    throw new Error("生成多项式过长（最多 65 位）。");
  }
  const r = generator.length - 1;
  if (message.length + r > 200) {
    throw new Error("码字总长度超过 200 位。");
  }
  const remainder = polyRemainder(message + "0".repeat(r), generator);
  return { codeword: message + remainder, remainder, r };
}

function showBits(container, bits) {
  container.replaceChildren();
  bits.forEach((bit, i) => {
    const span = document.createElement("span");
    span.className = "bit" + (bit ? " on" : "");
    span.textContent = bit;
    span.title = `第 ${i + 1} 位`;
    container.appendChild(span);
  });
}

if (typeof document !== "undefined") {
  let activeGenerator = "";
  let codeword = "";
  let received = [];

  const render = () => {
    showBits($("codeword"), codeword.split("").map(Number));
    const receivedEl = $("received");
    receivedEl.replaceChildren();
    received.forEach((bit, i) => {
      const cell = document.createElement("div");
      cell.className = "bit-cell";
      const label = document.createElement("span");
      label.textContent = i + 1;
      const button = document.createElement("button");
      button.type = "button";
      const flipped = bit !== Number(codeword[i]);
      button.className = "bit" + (bit ? " on" : "") +
        (flipped ? " error" : "");
      button.textContent = bit;
      button.title = `第 ${i + 1} 位：点击翻转`;
      button.setAttribute("aria-label", `第 ${i + 1} 位接收值 ${bit}，点击翻转`);
      button.addEventListener("click", () => {
        received[i] ^= 1;
        render();
      });
      cell.appendChild(label);
      cell.appendChild(button);
      receivedEl.appendChild(cell);
    });
    const remainder = polyRemainder(received.join(""), activeGenerator);
    $("remainder").textContent = remainder;
    const clean = /^0+$/.test(remainder);
    $("verdict").textContent = clean
      ? "余式为 0：未检测到错误。"
      : "余式不为 0：检测到错误。";
  };

  const run = () => {
    try {
      const message = $("message").value.trim();
      const generator = $("generator").value.trim();
      const result = encodeCyclic(message, generator);
      activeGenerator = generator;
      codeword = result.codeword;
      received = codeword.split("").map(Number);
      $("error").textContent = "";
      $("k").textContent = String(message.length);
      $("r").textContent = String(result.r);
      $("n").textContent = String(codeword.length);
      render();
    } catch (error) {
      $("error").textContent = error.message;
    }
  };

  $("controls").addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  document.querySelectorAll("[data-message]").forEach((button) => {
    button.addEventListener("click", () => {
      $("message").value = button.dataset.message;
      $("generator").value = button.dataset.generator;
      run();
    });
  });
  run();
}
