(() => {
  const quotes = new Map();
  for (const row of document.querySelectorAll('[data-quote]')) {
    const digits = Number(row.dataset.decimals);
    quotes.set(row.dataset.quote, {
      price: row.querySelector('strong'),
      status: row.querySelector('small'),
      format: new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }),
      epoch: null, error: false
    });
  }
  if (!quotes.size) return;

  let socket, retry, connectionTimeout, lastMessage;
  let delay = 1000;
  const updateStatus = () => {
    for (const quote of quotes.values()) {
      let label = 'Connecting…';
      if (quote.epoch !== null) {
        const now = Date.now();
        const timestamp = new Date(quote.epoch * 1000);
        const iso = timestamp.toISOString();
        if (socket?.readyState === WebSocket.OPEN && now - timestamp.getTime() < 90000) {
          label = `${iso.slice(11, 19)} UTC`;
        } else {
          label = `Last: ${iso.slice(5, 10)} ${iso.slice(11, 16)} UTC`;
        }
      } else if (quote.error || socket?.readyState === WebSocket.CLOSED) {
        label = 'Quote unavailable';
      }
      quote.status.textContent = label;
    }
  };
  const connect = () => {
    socket = new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');
    const current = socket;
    connectionTimeout = setTimeout(() => current.close(), 12000);
    current.addEventListener('open', () => {
      clearTimeout(connectionTimeout);
      lastMessage = Date.now();
      for (const [symbol, quote] of quotes) {
        quote.error = false;
        current.send(JSON.stringify({ ticks: symbol, subscribe: 1 }));
      }
      updateStatus();
    });
    current.addEventListener('message', ({ data }) => {
      let message;
      try { message = JSON.parse(data); } catch { return; }
      lastMessage = Date.now();
      const { tick } = message;
      const quote = quotes.get(tick?.symbol ?? message.echo_req?.ticks);
      if (!quote) return;
      if (message.error) {
        quote.error = true;
      } else if (Number.isFinite(tick?.quote) && Number.isFinite(tick?.epoch) && tick.epoch > 0 && tick.epoch < 4102444800 && tick.epoch >= (quote.epoch ?? 0)) {
        delay = 1000;
        quote.epoch = tick.epoch;
        quote.price.textContent = quote.format.format(tick.quote);
      }
      updateStatus();
    });
    current.addEventListener('error', () => current.close());
    current.addEventListener('close', () => {
      if (socket !== current) return;
      clearTimeout(connectionTimeout);
      updateStatus();
      retry = setTimeout(connect, delay);
      delay = Math.min(delay * 2, 30000);
    });
  };
  addEventListener('pagehide', () => {
    const active = socket;
    socket = null;
    clearTimeout(connectionTimeout);
    clearTimeout(retry);
    active?.close();
  });
  addEventListener('pageshow', () => { if (!socket) connect(); });
  setInterval(() => {
    if (socket?.readyState === WebSocket.OPEN && Date.now() - lastMessage > 45000) socket.close();
    updateStatus();
  }, 5000);
  connect();
})();
