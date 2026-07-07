async function test() {
  const loginRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@veste.app', password: 'password' })
  });
  const cookie = loginRes.headers.get('set-cookie');
  console.log('Login status:', loginRes.status);

  const exchangesRes = await fetch('http://localhost:3000/api/exchanges', {
    headers: { cookie: cookie || '' }
  });
  const data = await exchangesRes.json();
  console.log('Exchanges data length:', data.length);

  const ideasRes = await fetch('http://localhost:3000/api/ideas', {
    headers: { cookie: cookie || '' }
  });
  const ideasData = await ideasRes.json();
  console.log('Ideas data length:', ideasData.length);
}

test().catch(console.error);
