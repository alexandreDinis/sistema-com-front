import { describe, expect, it } from 'vitest';
import {
    calcularProgressoFotosVeiculo,
    listarFotosFaltantesOS,
    obterFotoDaPeca,
    obterFotosGerais,
} from './osFotosUtils';
import type { VeiculoImagem, VeiculoOS } from '../types';

const makeImg = (overrides: Partial<VeiculoImagem>): VeiculoImagem => ({
    id: 1,
    url: '/api/v1/files/test.jpg',
    nomeOriginal: 'test.jpg',
    legenda: '',
    tamanhoBytes: 1000,
    ordem: 0,
    ...overrides,
});

describe('osFotosUtils', () => {
    const veiculo: VeiculoOS = {
        id: 10,
        placa: 'ABC1D23',
        modelo: 'Corolla',
        cor: 'Prata',
        valorTotal: 900,
        pecas: [
            { id: 101, nomePeca: 'PORTA DD', valorCobrado: 450 },
            { id: 102, nomePeca: 'CAPÔ', valorCobrado: 450 },
        ],
        imagens: [
            makeImg({ id: 1, pecaServicoId: 101, etapa: 'ANTES', legenda: 'PORTA DD - ANTES' }),
            makeImg({ id: 2, pecaServicoId: 101, etapa: 'DEPOIS', legenda: 'PORTA DD - DEPOIS' }),
            makeImg({ id: 3, pecaServicoId: 102, etapa: 'ANTES', legenda: 'CAPÔ - ANTES' }),
            makeImg({ id: 4, pecaServicoId: null, etapa: null, legenda: 'Foto antiga geral' }),
        ],
    };

    it('encontra foto vinculada à peça e etapa corretamente', () => {
        expect(obterFotoDaPeca(veiculo.imagens, 101, 'ANTES')?.id).toBe(1);
        expect(obterFotoDaPeca(veiculo.imagens, 101, 'DEPOIS')?.id).toBe(2);
        expect(obterFotoDaPeca(veiculo.imagens, 102, 'DEPOIS')).toBeUndefined();
    });

    it('separa fotos gerais/legadas das fotos vinculadas a peças', () => {
        const gerais = obterFotosGerais(veiculo.imagens, veiculo.pecas);
        expect(gerais).toHaveLength(1);
        expect(gerais[0].id).toBe(4);
    });

    it('calcula progresso fotográfico do veículo corretamente', () => {
        expect(calcularProgressoFotosVeiculo(veiculo)).toEqual({
            preenchidos: 3,
            esperados: 4,
            faltandoAntes: 0,
            faltandoDepois: 1,
        });
    });

    it('lista fotos faltantes apenas quando a OS exige fotos', () => {
        expect(listarFotosFaltantesOS({ exigeFotos: false, veiculos: [veiculo] }, 'DEPOIS')).toEqual([]);

        const faltantesDepois = listarFotosFaltantesOS({ exigeFotos: true, veiculos: [veiculo] }, 'DEPOIS');
        expect(faltantesDepois).toHaveLength(1);
        expect(faltantesDepois[0]).toMatchObject({
            placa: 'ABC1D23',
            pecaId: 102,
            nomePeca: 'CAPÔ',
            etapa: 'DEPOIS',
        });

        expect(listarFotosFaltantesOS({ exigeFotos: true, veiculos: [veiculo] }, 'ANTES')).toEqual([]);
    });
});
