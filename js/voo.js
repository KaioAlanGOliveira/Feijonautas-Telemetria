/* =========================================================
   FEIJONAUTAS — Perfil de voo / ascensão
   ========================================================= */

let altitudeChart = null;

function atualizarPerfilVoo(dados) {
  const elMax = document.getElementById("maxAlt");
  const elDelta = document.getElementById("deltaAlt");
  const elMinP = document.getElementById("minPress");
  const elDur = document.getElementById("flightDuration");
  const canvas = document.getElementById("altitudeChart");

  if (!dados?.length || !canvas) {
    if (elMax) elMax.textContent = "— m";
    if (elDelta) elDelta.textContent = "— m";
    if (elMinP) elMinP.textContent = "— hPa";
    if (elDur) elDur.textContent = "—";
    return;
  }

  const alts = dados.map(d => d.altitude).filter(v => v != null);
  const press = dados.map(d => d.pBme ?? d.pMs).filter(v => v != null);

  const maxAlt = alts.length ? Math.max(...alts) : null;
  const minAlt = alts.length ? Math.min(...alts) : null;
  const minPress = press.length ? Math.min(...press) : null;

  const t0 = dados[0].tempoMs;
  const t1 = dados[dados.length - 1].tempoMs;
  const durMs = t1 - t0;
  const durMin = Math.floor(durMs / 60000);
  const durSeg = Math.floor((durMs % 60000) / 1000);

  if (elMax) elMax.textContent = maxAlt != null ? `${maxAlt.toFixed(0)} m` : "— m";
  if (elDelta) elDelta.textContent = (maxAlt != null && minAlt != null) ? `${(maxAlt - minAlt).toFixed(0)} m` : "— m";
  if (elMinP) elMinP.textContent = minPress != null ? `${minPress.toFixed(1)} hPa` : "— hPa";
  if (elDur) elDur.textContent = `${durMin} min ${durSeg} s`;

  const labels = dados.map(d => {
    const s = Math.floor(d.tempoMs / 1000);
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  });

  const esc = (function () {
    if (!alts.length) return { min: 0, max: 100 };
    const min = Math.min(...alts);
    const max = Math.max(...alts);
    const margem = (max - min) * 0.12 || 50;
    return { min: Math.max(0, min - margem), max: max + margem };
  })();

  const config = {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Altitude estimada (m)",
        data: dados.map(d => d.altitude),
        borderColor: "#3b9eff",
        backgroundColor: "rgba(59, 158, 255, 0.12)",
        fill: true,
        tension: 0.3,
        pointRadius: 0,
        borderWidth: 2.5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(11, 18, 32, 0.92)",
          titleColor: "#e8f1fa",
          bodyColor: "#b6d4ea",
          borderColor: "rgba(122, 175, 212, 0.25)",
          borderWidth: 1
        }
      },
      scales: {
        x: {
          ticks: { color: "#9bb4cc", maxTicksLimit: 10, font: { size: 10 } },
          grid: { color: "rgba(122, 175, 212, 0.08)" }
        },
        y: {
          min: esc.min,
          max: esc.max,
          ticks: { color: "#9bb4cc", font: { size: 10 } },
          grid: { color: "rgba(122, 175, 212, 0.08)" },
          title: { display: true, text: "metros", color: "#9bb4cc" }
        }
      }
    }
  };

  if (altitudeChart) {
    altitudeChart.data = config.data;
    altitudeChart.options = config.options;
    altitudeChart.update("none");
  } else {
    altitudeChart = new Chart(canvas, config);
  }
}

window.FeijoVoo = { atualizarPerfilVoo };