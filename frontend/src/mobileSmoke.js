// Runs only in an explicitly enabled Android test build.
export async function runMobileSmoke(api,json) {
  try {
    const email = 'android-smoke-'+import.meta.env.VITE_ANDROID_SMOKE_ID+'@example.com';
    await api('/register',json('POST',{name:'Android Demo',email,password:'FictionalDemo2026!'}));
    const user = await api('/me');
    if (user.email !== email) throw new Error('Session was not retained');
    await api('/profile',json('PUT',{skills:'Python SQL Excel',education:'BSc Data Science',projects:'Sample dashboard',interests:'Analytics'}));
    const result = await api('/career',json('POST',{role:'Data Analyst'}));
    if (!result.selected) throw new Error('No selected role');
    await api('/interview',json('POST',{role:'Data Analyst',category:'Technical',answer:'Inspect missing values and distribution before imputation.'}));
    await api('/logout',{method:'POST'});
    console.info('Placement Path Android smoke test passed');
  } catch (error) {
    console.error('Placement Path Android smoke test failed: '+error.message);
  }
}
