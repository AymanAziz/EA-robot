(() => {
  'use strict';

  const element = name => document.getElementById(`combined-forecast-${name}`);
  const canvas = element('chart');
  const play = element('play');
  const range = element('range');
  const monthOutput = element('month');
  const valueOutputs = ['low', 'mid', 'high'].map(element);
  if (!play || !range) return;
  play.disabled = range.disabled = true;
  const ctx = canvas?.getContext('2d');
  const source = element('data');
  if (!ctx || !source || !monthOutput || valueOutputs.some(output => !output)) return;

  let data;
  try {
    data = JSON.parse(source.textContent);
  } catch {
    return;
  }
  const { start, months, low, mid, high } = data || {};
  if (!Number.isFinite(start) || !Array.isArray(months) || months.length !== 12
      || ![low, mid, high].every(values => Array.isArray(values) && values.length === months.length && values.every(Number.isFinite))
      || !months.every((month, index) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
        && (!index || month > months[index - 1]) && low[index] <= mid[index] && mid[index] <= high[index])) return;

  const finalMonth = months.length;
  const monthDuration = 550;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const style = getComputedStyle(canvas);
  const css = name => style.getPropertyValue(name).trim();
  const longDate = new Intl.DateTimeFormat('ms-MY', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const shortMonth = new Intl.DateTimeFormat('ms-MY', { month: 'short', timeZone: 'UTC' });
  const axisNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const moneyNumber = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dates = months.map(month => new Date(`${month}-01T00:00:00Z`));
  const origin = new Date(dates[0]);
  origin.setUTCMonth(origin.getUTCMonth() - 1);
  dates.unshift(origin);
  const monthLabels = dates.map(date => longDate.format(date));
  const axisMonths = dates.map((date, index) => {
    const month = shortMonth.format(date);
    return index === 0 || index === finalMonth ? `${month} ${String(date.getUTCFullYear()).slice(-2)}` : month;
  });
  const money = value => `${value < 0 ? '−' : ''}US$${moneyNumber.format(Math.abs(value))}`;
  const lower = [start, ...low];
  const median = [start, ...mid];
  const upper = [start, ...high];
  const minimum = Math.min(...lower);
  const maximum = Math.max(...upper);
  const span = Math.max(1, maximum - minimum);
  const targetStep = span / 4;
  const magnitude = 10 ** Math.floor(Math.log10(targetStep));
  const step = [1, 2, 2.5, 5, 10].map(factor => factor * magnitude).find(value => value >= targetStep);
  const minTick = Math.floor((minimum - span * 0.08) / step);
  const maxTick = Math.ceil((maximum + span * 0.08) / step);
  let month = finalMonth;
  let frame = null;
  let plot;

  function strokeValues(values, x, y, color, width, dash) {
    ctx.beginPath();
    ctx.moveTo(x(0), y(values[0]));
    for (let i = 1; i <= finalMonth; i += 1) ctx.lineTo(x(i), y(values[i]));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function band(x, y, current) {
    ctx.save();
    if (current) {
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, x(month) - plot.left, plot.bottom - plot.top);
      ctx.clip();
    }
    ctx.beginPath();
    ctx.moveTo(x(0), y(start));
    for (let i = 1; i <= finalMonth; i += 1) ctx.lineTo(x(i), y(upper[i]));
    for (let i = finalMonth; i >= 0; i -= 1) ctx.lineTo(x(i), y(lower[i]));
    ctx.closePath();
    const bandColor = css('--chart-three');
    ctx.fillStyle = bandColor;
    ctx.globalAlpha = current ? 0.23 : 0.08;
    ctx.fill();
    ctx.globalAlpha = current ? 0.8 : 0.28;
    strokeValues(lower, x, y, bandColor, 1, [4, 3]);
    strokeValues(upper, x, y, bandColor, 1, [4, 3]);
    ctx.globalAlpha = current ? 1 : 0.28;
    strokeValues(median, x, y, css('--forest'), 2.6, []);
    ctx.restore();
  }

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 120 || height < 90) return;
    const ratio = window.devicePixelRatio || 1;
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.font = `${width < 450 ? 10 : 11}px ${css('--number-font')}`;
    const widestLabel = Math.max(...['US$', axisNumber.format(minTick * step), axisNumber.format(maxTick * step)]
      .map(label => ctx.measureText(label).width));
    const left = Math.ceil(widestLabel) + 14;
    const right = width - 12;
    const top = 22;
    const bottom = height - 28;
    plot = { left, right, top, bottom };
    const x = index => left + (right - left) * index / finalMonth;
    const y = value => bottom - (bottom - top) * (value / step - minTick) / (maxTick - minTick);
    const grid = css('--line');
    const drawGuide = (column, color) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(column, top);
      ctx.lineTo(column, bottom);
      ctx.stroke();
    };
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = css('--muted');
    ctx.fillText('US$', left - 8, 11);
    ctx.lineWidth = 1;
    for (let tick = minTick; tick <= maxTick; tick += 1) {
      const row = y(tick * step);
      ctx.strokeStyle = tick === minTick ? css('--strong-line') : grid;
      ctx.beginPath();
      ctx.moveTo(left, row);
      ctx.lineTo(right, row);
      ctx.stroke();
      ctx.fillText(axisNumber.format(tick * step), left - 8, row);
    }
    const labelStep = width < 520 ? 3 : 2;
    for (let index = 0; index <= finalMonth; index += labelStep) {
      ctx.textAlign = index === 0 ? 'left' : index === finalMonth ? 'right' : 'center';
      ctx.fillText(axisMonths[index], x(index), bottom + 15);
      if (index !== finalMonth) drawGuide(x(index), grid);
    }

    const chosen = x(month);
    drawGuide(chosen, css('--strong-line'));
    ctx.lineJoin = ctx.lineCap = 'round';
    if (month < finalMonth) band(x, y, false);
    band(x, y, true);
    for (const [index, value] of [[0, start], [month, median[month]]]) {
      ctx.beginPath();
      ctx.arc(x(index), y(value), 4, 0, Math.PI * 2);
      ctx.fillStyle = css('--forest');
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css('--paper');
      ctx.stroke();
    }
  }

  function updateButton() {
    play.textContent = motion.matches ? (month === finalMonth ? 'Lihat bulan pertama' : 'Lihat tempoh penuh')
      : frame === null ? 'Main unjuran' : 'Jeda unjuran';
  }

  function setMonth(index) {
    month = index;
    range.value = String(index);
    monthOutput.value = monthLabels[index];
    const values = [money(lower[index]), money(median[index]), money(upper[index])];
    valueOutputs.forEach((output, i) => { output.value = values[i]; });
    range.setAttribute('aria-valuetext', `${monthOutput.value}, P10 ${values[0]}, P50 ${values[1]}, P90 ${values[2]}`);
    draw();
  }

  function stop() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    updateButton();
  }

  function seek(index) {
    setMonth(index);
    stop();
  }

  range.min = '1';
  range.max = String(finalMonth);
  range.step = '1';
  range.addEventListener('input', () => seek(range.valueAsNumber));
  play.addEventListener('click', () => {
    if (motion.matches) {
      seek(month === finalMonth ? 1 : finalMonth);
      return;
    }
    if (frame !== null) {
      stop();
      return;
    }
    if (month === finalMonth) setMonth(1);
    const first = month;
    let startTime;
    function advance(time) {
      startTime ??= time;
      const next = Math.min(finalMonth, first + Math.floor((time - startTime) / monthDuration));
      if (next !== month) setMonth(next);
      if (next === finalMonth) stop();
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
    seek(Math.max(1, Math.round((x - plot.left) * finalMonth / (plot.right - plot.left))));
  });
  motion.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  for (const output of [monthOutput, ...valueOutputs]) output.setAttribute('aria-live', 'off');
  play.disabled = range.disabled = false;
  setMonth(finalMonth);
  updateButton();
  if (window.ResizeObserver) new ResizeObserver(draw).observe(canvas);
  window.addEventListener('resize', draw);
})();
