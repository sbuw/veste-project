export async function apiFetch(url: string, options?: RequestInit) {
  const mergedOptions = {
    ...options,
    credentials: 'include' as RequestCredentials,
    cache: 'no-store' as RequestCache,
    headers: {
      ...options?.headers,
      'Cache-Control': 'no-cache',
    }
  };
  const res = await fetch(url, mergedOptions);
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || 'Something went wrong');
  }
  return res.json();
}
