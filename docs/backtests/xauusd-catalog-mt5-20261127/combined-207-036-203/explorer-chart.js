(() => {
  'use strict';

  const chart = document.getElementById('combined-balance-chart');
  const canvas = chart instanceof HTMLCanvasElement ? chart : chart?.querySelector('canvas');
  const play = document.getElementById('combined-chart-play');
  const scrub = document.getElementById('combined-chart-scrub');
  const period = document.getElementById('combined-chart-period');
  const baselineOutput = document.getElementById('combined-chart-baseline');
  const targetedOutput = document.getElementById('combined-chart-targeted');
  if (!play || !scrub) return;
  play.disabled = scrub.disabled = true;
  const ctx = canvas?.getContext('2d');
  const source = document.getElementById('combined-chart-data');
  if (!ctx || !source || !period || !baselineOutput || !targetedOutput) return;

  let data;
  try {
    data = JSON.parse(source.textContent);
  } catch {
    return;
  }
  const { months, baseline, targeted } = data || {};
  if (!Array.isArray(months) || !months.length || !Array.isArray(baseline) || !Array.isArray(targeted)
      || baseline.length !== months.length || targeted.length !== months.length
      || !months.every((month, i) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && (!i || month > months[i - 1]))
      || !baseline.every(Number.isFinite) || !targeted.every(Number.isFinite)) return;

  const deposit = 20;
  const duration = 10000;
  const last = months.length - 1;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const theme = getComputedStyle(canvas);
  const css = name => theme.getPropertyValue(name).trim();
  const monthFormat = new Intl.DateTimeFormat('ms-MY', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const valueFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const axisFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const monthLabels = months.map(month => monthFormat.format(new Date(`${month}-01T00:00:00Z`)));
  const money = value => `${value < 0 ? '−' : ''}US$${valueFormat.format(Math.abs(value))}`;
  const series = [
    { values: [deposit, ...baseline], color: css('--forest'), dash: [] },
    { values: [deposit, ...targeted], color: css('--chart-three'), dash: [7, 4] },
  ];
  const low = Math.min(0, ...baseline, ...targeted);
  const high = Math.max(deposit, ...baseline, ...targeted);
  const magnitude = 10 ** Math.floor(Math.log10((high - low) / 5));
  const step = [1, 2, 2.5, 5, 10].map(factor => factor * magnitude).find(value => value >= (high - low) / 5);
  const ymin = Math.floor(low / step) * step;
  const ymax = Math.ceil(high / step) * step;
  let selected = last;
  let frame = null;
  let plot;

  function trace(values, end, x, y) {
    ctx.beginPath();
    ctx.moveTo(x(0), y(values[0]));
    for (let i = 1; i <= end; i += 1) ctx.lineTo(x(i), y(values[i]));
    ctx.stroke();
  }

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 120 || height < 90) return;
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const numberSize = width < 450 ? 10 : 11;
    ctx.font = `${numberSize}px ${css('--number-font')}`;
    const left = 14 + Math.max(ctx.measureText(axisFormat.format(ymin)).width, ctx.measureText(axisFormat.format(ymax)).width);
    const right = width - 11;
    const top = 24;
    const bottom = height - 27;
    const x = i => left + i / months.length * (right - left);
    const y = value => bottom - (value - ymin) / (ymax - ymin) * (bottom - top);
    plot = { left, right, top, bottom };
    ctx.fillStyle = css('--muted');
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('US$', left - 8, 12);
    ctx.lineWidth = 1;
    for (let i = Math.round(ymin / step); i <= Math.round(ymax / step); i += 1) {
      const value = i * step;
      ctx.strokeStyle = css(i === 0 ? '--strong-line' : '--line');
      ctx.beginPath();
      ctx.moveTo(left, y(value));
      ctx.lineTo(right, y(value));
      ctx.stroke();
      ctx.fillText(axisFormat.format(value), left - 8, y(value));
    }

    ctx.strokeStyle = css('--line');
    ctx.textAlign = 'left';
    ctx.fillText(months[0].slice(0, 4), left, bottom + 15);
    let previousLabel = left;
    const labelDistance = width < 500 ? 62 : 78;
    for (let i = 1; i < last; i += 1) {
      const labelX = x(i + 1);
      if (!months[i].endsWith('-01') || labelX - previousLabel < labelDistance || right - labelX < 50) continue;
      ctx.beginPath();
      ctx.moveTo(labelX, top);
      ctx.lineTo(labelX, bottom);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(months[i].slice(0, 4), labelX, bottom + 15);
      previousLabel = labelX;
    }
    if (months[last].slice(0, 4) !== months[0].slice(0, 4)) {
      ctx.textAlign = 'right';
      ctx.fillText(months[last].slice(0, 4), right, bottom + 15);
    }

    const cursor = x(selected + 1);
    ctx.strokeStyle = css('--strong-line');
    ctx.beginPath();
    ctx.moveTo(cursor, top);
    ctx.lineTo(cursor, bottom);
    ctx.stroke();
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const { values, color, dash } of series) {
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      if (selected < last) {
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.5;
        trace(values, months.length, x, y);
        ctx.globalAlpha = 1;
      }
      ctx.lineWidth = width < 450 ? 2.2 : 2.7;
      trace(values, selected + 1, x, y);
    }
    ctx.setLineDash([]);
    for (const { values, color, dash } of series) {
      ctx.beginPath();
      ctx.arc(cursor, y(values[selected + 1]), dash.length ? 3 : 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css('--paper');
      ctx.stroke();
    }
  }

  function updateButton() {
    play.textContent = motion.matches ? (selected === last ? 'Lihat bulan pertama' : 'Lihat tempoh penuh')
      : frame === null ? 'Main graf' : 'Jeda graf';
  }

  function selectMonth(index) {
    selected = index;
    scrub.value = String(index);
    period.value = monthLabels[index];
    baselineOutput.value = money(baseline[index]);
    targetedOutput.value = money(targeted[index]);
    scrub.setAttribute('aria-valuetext', `${period.value}, Asal ${baselineOutput.value}, Baharu ${targetedOutput.value}`);
    draw();
  }

  function stop() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    updateButton();
  }

  function seek(index) {
    selectMonth(index);
    stop();
  }

  scrub.min = '0';
  scrub.max = String(last);
  scrub.step = '1';
  scrub.addEventListener('input', () => seek(scrub.valueAsNumber));
  play.addEventListener('click', () => {
    if (motion.matches) {
      seek(selected === last ? 0 : last);
      return;
    }
    if (frame !== null) {
      stop();
      return;
    }
    if (selected === last) selectMonth(0);
    const first = selected;
    let start;
    function advance(time) {
      start ??= time;
      const index = Math.min(last, first + Math.floor((time - start) * last / duration));
      if (index !== selected) selectMonth(index);
      if (index === last) stop();
      else frame = window.requestAnimationFrame(advance);
    }
    frame = window.requestAnimationFrame(advance);
    updateButton();
  });
  canvas.addEventListener('click', event => {
    if (!plot) return;
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    if (x < plot.left || x > plot.right || y < plot.top || y > plot.bottom) return;
    const month = Math.round((x - plot.left) / (plot.right - plot.left) * months.length) - 1;
    seek(Math.max(0, Math.min(last, month)));
  });
  motion.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  for (const output of [period, baselineOutput, targetedOutput]) output.setAttribute('aria-live', 'off');
  play.disabled = scrub.disabled = months.length < 2;
  selectMonth(last);
  updateButton();
  if (window.ResizeObserver) new ResizeObserver(draw).observe(canvas);
  window.addEventListener('resize', draw);
})();
