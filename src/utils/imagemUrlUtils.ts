export function extrairOrigemApi(apiBaseUrl: string): string {
    const trimmed = (apiBaseUrl || '').trim();
    if (!trimmed) return '';
    try {
        const parsed = new URL(trimmed);
        return parsed.origin;
    } catch {
        return trimmed.replace(/\/api(\/v\d+)?\/?$/i, '').replace(/\/+$/, '');
    }
}

export function resolverUrlImagem(url: string | null | undefined, apiBaseUrl: string): string {
    const raw = (url || '').trim();
    if (!raw) return '';

    if (/^(https?:|blob:|data:)/i.test(raw)) {
        return raw;
    }

    const origin = extrairOrigemApi(apiBaseUrl);

    if (raw.startsWith('/')) {
        return origin ? `${origin}${raw}` : raw;
    }

    const normalizedKey = raw.replace(/^\/+/, '');
    if (normalizedKey.startsWith('api/v1/files/')) {
        return origin ? `${origin}/${normalizedKey}` : `/${normalizedKey}`;
    }

    return origin ? `${origin}/api/v1/files/${normalizedKey}` : `/api/v1/files/${normalizedKey}`;
}

export function obterUrlFallbackProxy(url: string | null | undefined, apiBaseUrl: string): string | null {
    const raw = (url || '').trim();
    if (!raw || !/^https?:/i.test(raw)) {
        return null;
    }

    try {
        const parsed = new URL(raw);
        const path = parsed.pathname.replace(/^\/+/, '');
        if (!path || path.startsWith('api/v1/files/')) {
            return null;
        }
        const origin = extrairOrigemApi(apiBaseUrl);
        if (!origin) return null;
        return `${origin}/api/v1/files/${path}`;
    } catch {
        return null;
    }
}
