const $ = (id) => document.getElementById(id);

export function encodeHamming(data) {
  if (!Array.isArray(data) || data.length !== 4 ||
      data.some((b) => b !== 0 && b !== 1)) {
    throw new Error("信息位必须是 4 个 0/1。");
  }
  const [d1, d2, d3, d4] = data;
  const p1 = d1 ^ d2 ^ d4;
  const p2 = d1 ^ d3 ^ d4;
  const p4 = d2 ^ d3 ^ d4;
  return [p1, p2, d1, p4, d2, d3, d4];
}

export function hammingSyndrome(received) {
  if (!Array.isArray(received) || received.length !== 7 ||
      received.some((b) => b !== 0 && b !== 1)) {
    throw new Error("接收码字必须是 7 个 0/1。");
  }
  const s1 = received[0] ^ received[2] ^ received[4] ^ received[6];
  const s2 = received[1] ^ received[2] ^ received[5] ^ received[6];
  const s4 = received[3] ^ received[4] ^ received[5] ^ received[6];
  return { s1, s2, s4, position: s1 + 2 * s2 + 4 * s4 };
}

export function correctHamming(received) {
  const { position } = hammingSyndrome(received);
  const corrected = received.slice();
  if (position !== 0) corrected[position - 1] ^= 1;
  const decoded = [corrected[2], corrected[4], corrected[5], corrected[6]];
  return { position, corrected, decoded };
}

function staticBits(container, bits) {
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
  let data = [0, 0, 0, 0];
  let errorPos = 0;

  const render = () => {
    const dataBits = $("data-bits");
    dataBits.replaceChildren();
    data.forEach((bit, i) => {
      const cell = document.createElement("div");
      cell.className = "bit-cell";
      const label = document.createElement("span");
      label.textContent = "d" + (i + 1);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bit" + (bit ? " on" : "");
      button.textContent = bit;
      button.setAttribute("aria-label", `d${i + 1} 当前为 ${bit}，点击切换`);
      button.addEventListener("click", () => {
        data[i] ^= 1;
        errorPos = 0;
        render();
      });
      cell.appendChild(label);
      cell.appendChild(button);
      dataBits.appendChild(cell);
    });

    const codeword = encodeHamming(data);
    const received = codeword.slice();
    if (errorPos) received[errorPos - 1] ^= 1;
    const syndrome = hammingSyndrome(received);
    const { position, corrected, decoded } = correctHamming(received);

    staticBits($("codeword"), codeword);
    const receivedEl = $("received");
    receivedEl.replaceChildren();
    received.forEach((bit, i) => {
      const cell = document.createElement("div");
      cell.className = "bit-cell";
      const label = document.createElement("span");
      label.textContent = i + 1;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bit" + (bit ? " on" : "") +
        (errorPos === i + 1 ? " error" : "");
      button.textContent = bit;
      button.title = `第 ${i + 1} 位：点击切换是否翻转`;
      button.setAttribute("aria-label", `第 ${i + 1} 位接收值 ${bit}，点击翻转`);
      button.setAttribute("aria-pressed", String(errorPos === i + 1));
      button.addEventListener("click", () => {
        errorPos = errorPos === i + 1 ? 0 : i + 1;
        render();
      });
      cell.appendChild(label);
      cell.appendChild(button);
      receivedEl.appendChild(cell);
    });
    staticBits($("corrected"), corrected);
    $("syndrome").textContent =
      `${syndrome.s4}${syndrome.s2}${syndrome.s1}（十进制 ${syndrome.position}）`;
    $("error-pos").textContent = position === 0 ? "无" : `第 ${position} 位`;
    $("decoded").textContent = decoded.join("");
    $("verdict").textContent = position === 0
      ? "接收码字没有错误，可以直接取信息位。"
      : `按一位错纠正：翻转第 ${position} 位，信息位恢复为 ${decoded.join("")}。`;
  };

  $("random-error").addEventListener("click", () => {
    errorPos = 1 + Math.floor(Math.random() * 7);
    render();
  });
  $("clear-error").addEventListener("click", () => {
    errorPos = 0;
    render();
  });
  render();
}
