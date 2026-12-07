(async () => {
  const { projectUrl = '', publishableKey = '' } = window.hygenAuth ?? {};
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(projectUrl)
      || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey)) return;
  const status = document.querySelector('#account-status');
  const out = document.querySelector('#account-logout');
  const signIn = document.querySelector('#account-login');
  const preview = document.querySelector('#account-preview');
  const records = document.querySelector('#account-records');
  const linkForm = document.querySelector('#link-account');
  const linkList = document.querySelector('#link-list');
  const linkHistory = document.querySelector('#link-history');
  const linkStatus = document.querySelector('#link-status');
  let signingOut = false;
  const clearPrivateView = () => {
    signingOut = true;
    records.replaceChildren();
    linkForm.hidden = true;
    linkForm.reset();
    linkHistory.hidden = true;
    linkList.replaceChildren();
    linkStatus.textContent = '';
  };
  addEventListener('pagehide', clearPrivateView);
  addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
  const item = (tag, text) => Object.assign(document.createElement(tag), { textContent: text ?? '' });
  const sdk = document.createElement('script');
  sdk.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/dist/umd/supabase.js';
  sdk.integrity = 'sha384-sddcMIX7Ar6auuLM3TihDPYO6uOeMYsjtmZKfi8V83eeqdFWdnpAtk90odEwbXjh';
  sdk.crossOrigin = 'anonymous';
  const fmtDate = (v) => v ? new Date(v).toLocaleString() : 'Not yet updated';
  function displayAccount(account, rows, historyFailed) {
    const box = item('section');
    box.className = 'preview-view';
    box.append(item('h2', account.title), item('p', account.platform + ' · Last updated: ' + fmtDate(account.synced_at)));
    const format = (value) => value == null ? 'Not available' : Number(value).toLocaleString(undefined, { style: 'currency', currency: account.currency });
    const stats = item('dl');
    stats.className = 'preview-stats';
    const inputs = [account.balance, account.opening_balance, account.cash_deposited, account.cash_withdrawn];
    const net = account.period_start && inputs.every(n => n != null && Number.isFinite(Number(n)))
      ? inputs.map(Number).reduce((balance, n, index) => balance + (index === 3 ? n : -n))
      : null;
    for (const [label, value] of [
      ['Balance', account.balance], ['Equity', account.equity], ['Deposited in period', account.cash_deposited],
      ['Withdrawn in period', account.cash_withdrawn], ['Net balance change after cash movements', net]
    ]) {
      const div = item('div');
      div.append(item('dt', label), item('dd', format(value)));
      stats.append(div);
    }
    box.append(stats);
    if (account.period_start) box.append(item('p', 'Reporting period begins: '+fmtDate(account.period_start)));
    box.append(item('h3', 'Recent withdrawals'));
    if (historyFailed) box.append(item('p', 'Withdrawal history could not be loaded.'));
    else if (!rows.length) box.append(item('p', 'No withdrawals have been reported for this account.'));
    else {
      const table = item('table');
      table.className = 'preview-history';
      table.createCaption().textContent = 'Up to 20 recent records';
      const head = table.createTHead().insertRow();
      for (const label of ['Date','Amount','Status']) {
        const th = item('th', label);
        th.scope = 'col';
        head.append(th);
      }
      const body = table.createTBody();
      for (const row of rows) {
        const tr = body.insertRow();
        for (const field of [fmtDate(row.recorded_at),format(row.amount),row.status]) tr.insertCell().textContent = field;
      }
      box.append(table);
    }
    records.append(box);
  }

  function setupLinkForm(client) {
    const submit = linkForm.querySelector('button');
    const state = { pending: 'Pending review', linked: 'Linked', declined: 'Declined' };
    async function refreshRequests() {
      const { data, error } = await client.from('investor_link_requests')
        .select('platform,broker_name,status').order('requested_at', { ascending: false }).limit(10);
      if (signingOut) return;
      if (error) throw error;
      linkList.replaceChildren(...data.map(row => item('li',
        row.platform + ' · ' + row.broker_name + ' · ' + (state[row.status] ?? 'Unknown status')
      )));
      linkHistory.hidden = !data.length;
    }
    linkForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (signingOut || submit.disabled) return;
      const request = Object.fromEntries([...new FormData(linkForm)].map(([key, value]) => [key, value.trim()]));
      if (request.broker_name.length < 2 || request.server_name.length < 2) {
        linkStatus.textContent = 'Enter your broker and server name.';
        return;
      }
      submit.disabled = true;
      linkStatus.textContent = 'Sending your request…';
      try {
        const { error } = await client.from('investor_link_requests').insert(request);
        if (signingOut) return;
        if (error?.code === '23505') {
          linkStatus.textContent = 'A request already exists for that account.';
          return;
        }
        if (error) throw error;
        linkForm.reset();
        linkStatus.textContent = 'Request sent. Hygen will verify the account before linking it.';
        refreshRequests().catch(() => {});
      } catch {
        if (!signingOut) linkStatus.textContent = 'Could not send the request. Please try again.';
      } finally {
        submit.disabled = false;
      }
    });
    linkForm.hidden = false;
    linkStatus.textContent = 'Enter the details shown in your MetaTrader app.';
    refreshRequests().catch(() => {});
  }

  try {
    await new Promise((resolve, reject) => {
      sdk.onload = resolve;
      sdk.onerror = reject;
      document.head.append(sdk);
    });
    const client = window.supabase.createClient(projectUrl, publishableKey, { auth: { flowType: 'pkce' } });
    const user = await client.auth.getUser();
    if (user.error || !user.data?.user) {
      status.textContent = 'Sign in with your invited email to see your account.';
      linkStatus.textContent = 'Sign in to request an account link.';
      return;
    }
    signIn.hidden = true;
    preview.hidden = true;
    out.hidden = false;
    setupLinkForm(client);
    out.addEventListener('click', async () => {
      out.disabled = true;
      clearPrivateView();
      try {
        const { error } = await client.auth.signOut({scope:'local'});
        if (error) throw error;
        location.replace(new URL('login.html', location.href));
      } catch {
        status.textContent = 'Could not sign out. Please try again, or reload the page to resume.';
        out.disabled = false;
      }
    });
    status.textContent = 'Loading your linked accounts…';
    const { data, error } = await client.from('investor_accounts')
      .select('id,title,platform,currency,balance,equity,cash_deposited,cash_withdrawn,opening_balance,period_start,synced_at')
      .order('title');
    if (error) throw error;
    if (!data.length) {
      status.textContent = 'No trading account has been linked to your login yet.';
      return;
    }
    const history = await Promise.all(data.map(account => client.from('investor_withdrawals')
      .select('recorded_at,amount,status').eq('account_id',account.id).order('recorded_at',{ascending:false}).limit(20)));
    if (signingOut) return;
    for (const [index, account] of data.entries()) displayAccount(account, history[index].data ?? [], Boolean(history[index].error));
    status.textContent = 'When you want to withdraw funds, use your broker’s secure withdrawal process.';
  } catch {
    status.textContent = 'Account information is temporarily unavailable.';
  }
})();
