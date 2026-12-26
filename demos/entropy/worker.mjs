// Pin the loader and all runtime files to the same release.
const BASE = new URL("../../vendor/pyodide/314.0.7/", import.meta.url).href;

let ready;

async function initialize() {
  const { loadPyodide } = await import(BASE + "pyodide.mjs");
  const py = await loadPyodide({ indexURL: BASE });
  const response = await fetch(new URL("entropy.py", import.meta.url));
  if (!response.ok) throw new Error("entropy.py HTTP " + response.status);
  const source = await response.text();
  // Avoid invoking the command-line example at the end of entropy.py.
  py.globals.set("__name__", "entropy_demo");
  await py.runPythonAsync(source);
  return py;
}

self.onmessage = async ({ data }) => {
  try {
    if (!Number.isFinite(data.p) || data.p < 0 || data.p > 1) {
      throw new Error("p must be between 0 and 1");
    }
    ready ??= initialize();
    const py = await ready;
    py.globals.set("p_value", data.p);
    // JSON keeps Python proxy objects out of postMessage.
    const json = await py.runPythonAsync(
      "import json\njson.dumps(calculate(p_value), allow_nan=False)"
    );
    self.postMessage({ result: JSON.parse(json) });
  } catch (error) {
    ready = undefined;
    self.postMessage({ error: String(error.message || error) });
  }
};
