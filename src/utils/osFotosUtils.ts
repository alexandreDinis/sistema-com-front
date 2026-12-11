import type { OrdemServico, PecaOS, VeiculoImagem, VeiculoOS } from '../types';

export type EtapaFoto = 'ANTES' | 'DEPOIS';

export interface FotoFaltanteItem {
    veiculoId: number;
    placa: string;
    modelo: string;
    pecaId: number;
    nomePeca: string;
    etapa: EtapaFoto;
}

export interface ProgressoFotosVeiculo {
    preenchidos: number;
    esperados: number;
    faltandoAntes: number;
    faltandoDepois: number;
}

export function obterFotoDaPeca(
    imagens: VeiculoImagem[] = [],
    pecaId: number,
    etapa: EtapaFoto
): VeiculoImagem | undefined {
    return imagens.find(
        (img) =>
            img.pecaServicoId === pecaId &&
            (img.etapa || '').toUpperCase() === etapa
    );
}

export function obterFotosGerais(
    imagens: VeiculoImagem[] = [],
    pecas: PecaOS[] = []
): VeiculoImagem[] {
    const pecaIds = new Set(pecas.map((p) => p.id));
    return imagens.filter((img) => {
        const etapa = (img.etapa || '').toUpperCase();
        const vinculadaAPecaValida =
            img.pecaServicoId != null &&
            pecaIds.has(img.pecaServicoId) &&
            (etapa === 'ANTES' || etapa === 'DEPOIS');
        return !vinculadaAPecaValida;
    });
}

export function calcularProgressoFotosVeiculo(veiculo: Pick<VeiculoOS, 'pecas' | 'imagens'>): ProgressoFotosVeiculo {
    const pecas = veiculo.pecas || [];
    const imagens = veiculo.imagens || [];
    const esperados = pecas.length * 2;
    let preenchidos = 0;
    let faltandoAntes = 0;
    let faltandoDepois = 0;

    for (const peca of pecas) {
        if (obterFotoDaPeca(imagens, peca.id, 'ANTES')) {
            preenchidos += 1;
        } else {
            faltandoAntes += 1;
        }
        if (obterFotoDaPeca(imagens, peca.id, 'DEPOIS')) {
            preenchidos += 1;
        } else {
            faltandoDepois += 1;
        }
    }

    return { preenchidos, esperados, faltandoAntes, faltandoDepois };
}

export function listarFotosFaltantesOS(
    os: Pick<OrdemServico, 'exigeFotos' | 'veiculos'>,
    etapa: EtapaFoto
): FotoFaltanteItem[] {
    if (!os.exigeFotos) return [];

    const faltantes: FotoFaltanteItem[] = [];
    for (const veiculo of os.veiculos || []) {
        const imagens = veiculo.imagens || [];
        for (const peca of veiculo.pecas || []) {
            if (!obterFotoDaPeca(imagens, peca.id, etapa)) {
                faltantes.push({
                    veiculoId: veiculo.id,
                    placa: veiculo.placa,
                    modelo: veiculo.modelo,
                    pecaId: peca.id,
                    nomePeca: peca.nomePeca,
                    etapa,
                });
            }
        }
    }
    return faltantes;
}
