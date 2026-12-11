import { describe, expect, it } from 'vitest';
import { extrairOrigemApi, obterUrlFallbackProxy, resolverUrlImagem } from './imagemUrlUtils';

describe('imagemUrlUtils', () => {
    const apiBase = 'https://api.martelinhodigital.com/api/v1';

    it('extrai a origem da URL base da API', () => {
        expect(extrairOrigemApi(apiBase)).toBe('https://api.martelinhodigital.com');
        expect(extrairOrigemApi('http://localhost:8080/api/v1/')).toBe('http://localhost:8080');
    });

    it('mantém URLs absolutas, blob e data intactas', () => {
        expect(resolverUrlImagem('https://pub-123.r2.dev/veiculos/emp-1/1.jpg', apiBase)).toBe(
            'https://pub-123.r2.dev/veiculos/emp-1/1.jpg'
        );
        expect(resolverUrlImagem('blob:http://localhost:5173/abc', apiBase)).toBe('blob:http://localhost:5173/abc');
    });

    it('resolve caminhos relativos /api/v1/files/ contra a origem do backend', () => {
        expect(resolverUrlImagem('/api/v1/files/veiculos/emp-2/vei-10/123.jpg', apiBase)).toBe(
            'https://api.martelinhodigital.com/api/v1/files/veiculos/emp-2/vei-10/123.jpg'
        );
    });

    it('resolve keys cruas de storage para o endpoint proxy /api/v1/files/', () => {
        expect(resolverUrlImagem('veiculos/emp-2/vei-10/123.jpg', apiBase)).toBe(
            'https://api.martelinhodigital.com/api/v1/files/veiculos/emp-2/vei-10/123.jpg'
        );
    });

    it('gera URL de fallback via proxy /api/v1/files/ quando URL externa R2 falha', () => {
        expect(obterUrlFallbackProxy('https://pub-123.r2.dev/veiculos/emp-2/vei-10/123.jpg', apiBase)).toBe(
            'https://api.martelinhodigital.com/api/v1/files/veiculos/emp-2/vei-10/123.jpg'
        );
        expect(obterUrlFallbackProxy('/api/v1/files/veiculos/emp-2/vei-10/123.jpg', apiBase)).toBeNull();
    });
});
