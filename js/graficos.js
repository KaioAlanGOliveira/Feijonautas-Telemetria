/* =========================================================
   FEIJONAUTAS — Gráficos com escala automática
   ========================================================= */

const CORES = {
  bme: "#3b9eff", ms: "#7aafd4", ur: "#5ec8c8",
  ax: "#ef5350", ay: "#f0b429", az: "#2ecc71",
  gx: "#ff8a65", gy: "#ba68c8", gz: "#4fc3f7",
  lux: "#ffd54f", uv: "#ce93d8", alt: "#5b9bd5",
  grid: "rgba(122, 175, 212, 0.08)", text: "#9bb4cc"
};

const charts = {};

function defaultsChart() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "top",
        labels: { color: CORES.text, boxWidth: 12, padding: 12, font: { size: 11 } }
      },
      tooltip: {
        backgroundColor: "rgba(11, 18, 32, 0.92)",
        titleColor: "#e8f1fa",
        bodyColor: "#b6d4ea",
        borderColor: "rgba(122, 175, 212, 0.25)",
        borderWidth: 1,
        padding: 10
      }
    },
    scales: {
      x: {
        ticks: { color: CORES.text, maxTicksLimit: 8, font: { size: 10 } },
        grid: { color: CORES.grid }
      },
      y: {
        ticks: { color: CORES.text, font: { size: 10 } },
        grid: { color: CORES.grid }
      }
    }
  };
}

function escalaInteligente(valores, margemPct = 0.12) {
  const nums = valores.filter(v => v != null && Number.isFinite(v));
  if (!nums.length) return { min: 0, max: 1 };
  let min = Math.min(...nums);
  let max = Math.max(...nums);
  if (min === max) {
    const pad = Math.abs(min) * 0.05 || 1;
    return { min: min - pad, max: max + pad };
  }
  const range = max - min;
  const margem = range * margemPct;
  return { min: min - margem, max: max + margem };
}

function labelsTempo(dados) {
  return dados.map(d => {
    const s = Math.floor(d.tempoMs / 1000);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}h${String(m % 60).padStart(2, "0")}m`;
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  });
}

function criarOuAtualizar(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  if (charts[id]) {
    charts[id].data = config.data;
    charts[id].options = config.options;
    charts[id].update("none");
  } else {
    charts[id] = new Chart(canvas, config);
  }
}

function atualizarGraficos(dados) {
  if (!dados?.length) return;
  const labels = labelsTempo(dados);
  const base = defaultsChart();

  // Temperatura
  const temps = [...dados.map(d => d.tBme), ...dados.map(d => d.tMs)];
  const escT = escalaInteligente(temps, 0.15);
  criarOuAtualizar("temperatureChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "BME280", data: dados.map(d => d.tBme), borderColor: CORES.bme, backgroundColor: "rgba(59,158,255,0.08)", tension: 0.25, pointRadius: 0, borderWidth: 2, fill: true },
        { label: "MS5611", data: dados.map(d => d.tMs), borderColor: CORES.ms, tension: 0.25, pointRadius: 0, borderWidth: 1.5, borderDash: [4, 3] }
      ]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: escT.min, max: escT.max, title: { display: true, text: "°C", color: CORES.text } } } }
  });

  // Pressão
  const press = [...dados.map(d => d.pBme), ...dados.map(d => d.pMs)];
  const escP = escalaInteligente(press, 0.08);
  criarOuAtualizar("pressureChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "BME280", data: dados.map(d => d.pBme), borderColor: CORES.bme, backgroundColor: "rgba(59,158,255,0.07)", tension: 0.2, pointRadius: 0, borderWidth: 2, fill: true },
        { label: "MS5611", data: dados.map(d => d.pMs), borderColor: CORES.ms, tension: 0.2, pointRadius: 0, borderWidth: 1.5, borderDash: [4, 3] }
      ]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: escP.min, max: escP.max, title: { display: true, text: "hPa", color: CORES.text } } } }
  });

  // Umidade
  const urs = dados.map(d => d.ur);
  const escU = escalaInteligente(urs, 0.1);
  criarOuAtualizar("humidityChart", {
    type: "line",
    data: {
      labels,
      datasets: [{ label: "Umidade", data: dados.map(d => d.ur), borderColor: CORES.ur, backgroundColor: "rgba(94,200,200,0.1)", tension: 0.3, pointRadius: 0, borderWidth: 2, fill: true }]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: Math.max(0, escU.min), max: Math.min(100, escU.max), title: { display: true, text: "%", color: CORES.text } } } }
  });

  // Aceleração
  const accels = [...dados.map(d => d.ax), ...dados.map(d => d.ay), ...dados.map(d => d.az)];
  const escA = escalaInteligente(accels, 0.15);
  criarOuAtualizar("accelerationChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "X", data: dados.map(d => d.ax), borderColor: CORES.ax, tension: 0.2, pointRadius: 0, borderWidth: 1.5 },
        { label: "Y", data: dados.map(d => d.ay), borderColor: CORES.ay, tension: 0.2, pointRadius: 0, borderWidth: 1.5 },
        { label: "Z", data: dados.map(d => d.az), borderColor: CORES.az, tension: 0.2, pointRadius: 0, borderWidth: 1.5 }
      ]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: escA.min, max: escA.max, title: { display: true, text: "m/s²", color: CORES.text } } } }
  });

  // Giroscópio (°/s)
  const toDeg = v => v == null ? null : v * (180 / Math.PI);
  const giros = [...dados.map(d => toDeg(d.gx)), ...dados.map(d => toDeg(d.gy)), ...dados.map(d => toDeg(d.gz))];
  const escG = escalaInteligente(giros, 0.2);
  criarOuAtualizar("gyroscopeChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "X", data: dados.map(d => toDeg(d.gx)), borderColor: CORES.gx, tension: 0.2, pointRadius: 0, borderWidth: 1.5 },
        { label: "Y", data: dados.map(d => toDeg(d.gy)), borderColor: CORES.gy, tension: 0.2, pointRadius: 0, borderWidth: 1.5 },
        { label: "Z", data: dados.map(d => toDeg(d.gz)), borderColor: CORES.gz, tension: 0.2, pointRadius: 0, borderWidth: 1.5 }
      ]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: escG.min, max: escG.max, title: { display: true, text: "°/s", color: CORES.text } } } }
  });

  // Lux
  const luxes = dados.map(d => d.lux);
  const escL = escalaInteligente(luxes, 0.1);
  criarOuAtualizar("luxChart", {
    type: "line",
    data: {
      labels,
      datasets: [{ label: "Lux", data: dados.map(d => d.lux), borderColor: CORES.lux, backgroundColor: "rgba(255,213,79,0.08)", tension: 0.25, pointRadius: 0, borderWidth: 2, fill: true }]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: Math.max(0, escL.min), max: escL.max, title: { display: true, text: "lux", color: CORES.text } } } }
  });

  // UV
  const uvs = dados.map(d => d.uvMv);
  const escUv = escalaInteligente(uvs, 0.12);
  criarOuAtualizar("uvChart", {
    type: "line",
    data: {
      labels,
      datasets: [{ label: "GUVA (mV)", data: dados.map(d => d.uvMv), borderColor: CORES.uv, backgroundColor: "rgba(206,147,216,0.1)", tension: 0.25, pointRadius: 0, borderWidth: 2, fill: true }]
    },
    options: { ...base, scales: { ...base.scales, y: { ...base.scales.y, min: Math.max(0, escUv.min), max: escUv.max, title: { display: true, text: "mV", color: CORES.text } } } }
  });
}

window.FeijoGraficos = { atualizarGraficos, charts };