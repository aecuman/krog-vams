/**
 * Safe JSON fetch utility with robust error handling
 */
export async function apiFetch<T = any>(input: RequestInfo | URL, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const res = await fetch(input, init);
    const contentType = res.headers.get('content-type') || '';
    
    let data: any = null;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: text || `HTTP ${res.status}: ${res.statusText}` };
      }
    }
    
    return { ok: res.ok, status: res.status, data };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: { error: err.message || 'Network request failed' } as unknown as T,
    };
  }
}
