import { describe, expect, it } from 'vitest';
import { extrairMensagemErroUpload } from './imageCompressUtils';

describe('extrairMensagemErroUpload', () => {
    it('retorna mensagem específica do backend quando disponível', () => {
        const msg = extrairMensagemErroUpload({
            response: { status: 400, data: { error: 'Limite de 30 imagens por veículo atingido.' } },
        });
        expect(msg).toBe('Limite de 30 imagens por veículo atingido.');
    });

    it('retorna mensagem clara para HTTP 413 (arquivo muito grande)', () => {
        const msg = extrairMensagemErroUpload({ response: { status: 413, data: {} } });
        expect(msg).toContain('10 MB');
    });

    it('retorna mensagem clara para HTTP 401 e 403', () => {
        expect(extrairMensagemErroUpload({ response: { status: 401 } })).toContain('sessão expirou');
        expect(extrairMensagemErroUpload({ response: { status: 403 } })).toContain('permissão');
    });

    it('retorna mensagem de rede quando não há resposta do servidor', () => {
        expect(extrairMensagemErroUpload({ code: 'ECONNABORTED' })).toContain('4G');
        expect(extrairMensagemErroUpload({})).toContain('Sem conexão');
    });
});
