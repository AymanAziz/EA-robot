(() => {
  function initialize(prefix, highlightMethods) {
    const find = role => document.getElementById(`${prefix}-${role}`);
    const chart = find("chart");
    const play = find("play");
    const scrub = find("scrub");
    const status = find("status");
    const list = find("events");
    const exposure = find("exposure");
    if (!chart || !play || !scrub || !status || !list) return;

    const colorTokens = new Map([["207", "--green"], ["036", "--chart-two"], ["203", "--chart-three"]]);
    const events = Array.from(list.children, item => ({
      item,
      ea: item.dataset.ea,
      action: item.dataset.event,
      side: item.dataset.side,
      label: item.dataset.label,
      price: Number(item.dataset.price),
      time: Date.parse(item.querySelector("time")?.dateTime)
    }));
    const valid = events.length === 6 && events.every((event, index) =>
      colorTokens.has(event.ea) && event.label && Number.isFinite(event.price)
      && event.price > 0 && Number.isFinite(event.time)
      && (index === 0 || event.time >= events[index - 1].time)
    ) && Array.from(colorTokens.keys()).every(ea => {
      const pair = events.filter(event => event.ea === ea);
      return pair.length === 2 && pair[0].action === "entry" && pair[1].action === "exit";
    });
    const ctx = valid && chart.getContext("2d");
    if (!ctx) return;

    const methods = highlightMethods ? document.querySelectorAll("[data-combined-method]") : [];
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const priceLabel = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 3, maximumFractionDigits: 3
    });
    const dateLabel = new Intl.DateTimeFormat("ms-MY", {
      timeZone: "UTC", day: "numeric", month: "short"
    });
    const timeLabel = new Intl.DateTimeFormat("ms-MY", {
      timeZone: "UTC", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    });
    const first = events[0].time;
    const last = events.at(-1).time;
    const minimum = Math.min(...events.map(event => event.price));
    const maximum = Math.max(...events.map(event => event.price));
    const priceStep = Math.max(0.001, Number(((maximum - minimum) / 4).toPrecision(1)));
    const low = Math.floor((minimum - priceStep * 0.35) / priceStep) * priceStep;
    const high = Math.ceil((maximum + priceStep * 0.35) / priceStep) * priceStep;
    const tickCount = Math.round((high - low) / priceStep);
    const eventInterval = 850;
    let active = 0;
    let timer = null;

    function draw() {
      const width = chart.clientWidth;
      const height = chart.clientHeight;
      if (width < 128 || height < 96) return;
      const scale = window.devicePixelRatio || 1;
      const pixelsWide = Math.round(width * scale);
      const pixelsHigh = Math.round(height * scale);
      if (chart.width !== pixelsWide) chart.width = pixelsWide;
      if (chart.height !== pixelsHigh) chart.height = pixelsHigh;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      const theme = getComputedStyle(chart);
      const color = token => theme.getPropertyValue(token).trim();
      const series = Object.fromEntries(Array.from(colorTokens, ([ea, token]) => [ea, color(token)]));
      const paper = color("--paper");
      const muted = color("--muted");
      const top = 32;
      const left = 68;
      const right = width - 16;
      const bottom = height - 40;
      const x = event => last === first ? (left + right) / 2 : left + (event.time - first) / (last - first) * (right - left);
      const y = price => bottom - (price - low) / (high - low) * (bottom - top);

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      ctx.font = "11px " + color("--number-font");
      ctx.textBaseline = "middle";
      ctx.textAlign = "right";
      ctx.lineWidth = 1;
      ctx.strokeStyle = color("--line");
      ctx.fillStyle = muted;
      for (let tick = 0; tick <= tickCount; tick += 1) {
        const price = low + tick * priceStep;
        const py = y(price);
        ctx.beginPath();
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
        ctx.stroke();
        ctx.fillText(priceLabel.format(price), left - 8, py);
      }

      ctx.font = "11px " + color("--body-font");
      ctx.textAlign = "left";
      ctx.fillText("XAUUSD", 8, 14);
      if (width >= 280) {
        Array.from(colorTokens.keys()).forEach((ea, index) => {
          ctx.fillStyle = series[ea];
          ctx.fillText("EA " + ea, left + index * 56, 14);
        });
      }
      ctx.fillStyle = muted;
      ctx.textAlign = "left";
      ctx.fillText(dateLabel.format(first), left, bottom + 15);
      ctx.fillText(timeLabel.format(first) + " UTC", left, bottom + 28);
      if (last !== first && right - left >= 88) {
        ctx.textAlign = "right";
        ctx.fillText(dateLabel.format(last), right, bottom + 15);
        ctx.fillText(timeLabel.format(last) + " UTC", right, bottom + 28);
      }

      const visible = events.slice(0, active + 1);
      const entries = new Map();
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      for (const event of visible) {
        if (event.action === "entry") {
          entries.set(event.ea, event);
          continue;
        }
        const entry = entries.get(event.ea);
        ctx.strokeStyle = series[event.ea];
        ctx.beginPath();
        ctx.moveTo(x(entry), y(entry.price));
        ctx.lineTo(x(event), y(event.price));
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (const event of visible) {
        const px = x(event);
        const py = y(event.price);
        ctx.lineWidth = 2;
        ctx.strokeStyle = series[event.ea];
        ctx.fillStyle = event.action === "entry" ? series[event.ea] : paper;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (event === events[active]) {
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    function updateControls() {
      const atEnd = active === events.length - 1;
      play.textContent = timer !== null ? "Jeda entry" : reducedMotion.matches
        ? (atEnd ? "Ulang dari awal" : "Seterusnya")
        : (atEnd ? "Ulang entry" : "Main entry");
      for (const card of methods) {
        const selected = card.dataset.combinedMethod === events[active].ea;
        card.classList.toggle("is-active", selected);
        card.toggleAttribute("data-playing", selected && timer !== null);
      }
    }

    function seek(index) {
      active = index;
      const event = events[active];
      const step = String(active + 1);
      scrub.value = step;
      status.value = step + "/" + events.length + " · " + event.label + " · " + priceLabel.format(event.price);
      if (exposure) {
        const positions = new Map();
        for (const { ea, action, side } of events.slice(0, index + 1)) {
          if (action === "entry") positions.set(ea, side);
          else positions.delete(ea);
        }
        const sides = [...positions.values()];
        const sells = sides.filter(side => side === "sell").length;
        const buys = sides.filter(side => side === "buy").length;
        exposure.value = `${sells} SELL · ${buys} BUY masih terbuka dalam contoh ini`;
      }
      scrub.setAttribute("aria-valuetext", status.value + " · " + dateLabel.format(event.time)
        + " " + timeLabel.format(event.time) + " UTC");
      events.forEach(({ item }, position) => {
        item.classList.toggle("is-active", position === active);
        if (position === active) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      });
      updateControls();
      draw();
    }

    function pause() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      updateControls();
    }

    play.addEventListener("click", () => {
      if (timer !== null) {
        pause();
        return;
      }
      const next = active + 1;
      if (reducedMotion.matches) {
        seek(next % events.length);
        return;
      }
      if (next === events.length) seek(0);
      timer = setInterval(() => {
        seek(active + 1);
        if (active === events.length - 1) pause();
      }, eventInterval);
      updateControls();
    });
    scrub.addEventListener("input", () => {
      pause();
      seek(Number(scrub.value) - 1);
    });
    reducedMotion.addEventListener("change", pause);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(chart);
    else window.addEventListener("resize", draw);
    scrub.min = "1";
    scrub.max = String(events.length);
    scrub.step = "1";
    chart.hidden = false;
    play.hidden = false;
    play.disabled = false;
    scrub.hidden = false;
    scrub.disabled = false;
    seek(0);
  }

  function start() {
    initialize("combined-entry", true);
    initialize("mixed-entry", false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
