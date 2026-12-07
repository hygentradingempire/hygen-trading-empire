(() => {
  // Set the project URL and publishable (sb_publishable_) key when activating.
  // In Supabase, allow the deployed login.html URL as an auth redirect.
  const { projectUrl = '', publishableKey = '' } = window.hygenAuth ?? {};
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(projectUrl)
      || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey)) return;

  const form = document.querySelector('#login-form');
  const status = document.querySelector('#login-status');
  const logout = document.querySelector('#logout');
  const buttons = form.querySelectorAll('button');
  const sdk = document.createElement('script');
  sdk.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/dist/umd/supabase.js';
  sdk.integrity = 'sha384-sddcMIX7Ar6auuLM3TihDPYO6uOeMYsjtmZKfi8V83eeqdFWdnpAtk90odEwbXjh';
  sdk.crossOrigin = 'anonymous';
  const setSignedIn = (signedIn) => {
    form.hidden = signedIn;
    logout.hidden = !signedIn;
    status.textContent = signedIn
      ? 'You are signed in. Opening your investor dashboard…'
      : 'Enter the email Hygen invited. Open the sign-in link on this device in the same browser.';
  };
  const unavailable = () => {
    form.hidden = true;
    logout.hidden = true;
    status.textContent = 'Sign-in is temporarily unavailable. Please try again later.';
  };
  sdk.addEventListener('error', unavailable);
  sdk.addEventListener('load', async () => {
    try {
      const client = window.supabase.createClient(projectUrl, publishableKey, { auth: { flowType: 'pkce' } });
      const { data, error } = await client.auth.getUser();
      setSignedIn(!error && Boolean(data?.user));
      if (!error && data?.user) { location.replace(new URL('investor-account.html', location.href)); return; }
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const shouldCreateUser = false;
        for (const button of buttons) button.disabled = true;
        status.textContent = 'Requesting an email link…';
        try {
          await client.auth.signInWithOtp({
            email: form.elements.email.value.trim(),
            options: { shouldCreateUser, emailRedirectTo: new URL('login.html', location.href).href }
          });
          status.textContent = 'If a link can be sent to this address, it will arrive shortly. Check your inbox and spam folder.';
        } catch {
          status.textContent = 'Could not contact the sign-in service. Please try again.';
        } finally {
          for (const button of buttons) button.disabled = false;
        }
      });
      logout.addEventListener('click', async () => {
        logout.disabled = true;
        try {
          const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
          if (signOutError) throw signOutError;
          setSignedIn(false);
        } catch {
          status.textContent = 'Sign-out failed. Please try again.';
        } finally { logout.disabled = false; }
      });
    } catch { unavailable(); }
  });
  document.head.append(sdk);
})();
