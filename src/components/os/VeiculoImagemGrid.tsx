import React, { useRef, useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Camera,
    Trash2,
    MoveLeft,
    MoveRight,
    Loader2,
    X,
    ImagePlus,
    ChevronUp,
    ChevronDown,
    MousePointerClick,
    ZoomIn,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    Sparkles,
} from 'lucide-react';
import { osService } from '../../services/osService';
import { API_BASE_URL } from '../../services/api';
import { obterUrlFallbackProxy, resolverUrlImagem } from '../../utils/imagemUrlUtils';
import { extrairMensagemErroUpload, otimizarImagemParaUpload } from '../../utils/imageCompressUtils';
import {
    calcularProgressoFotosVeiculo,
    obterFotoDaPeca,
    obterFotosGerais,
    type EtapaFoto,
} from '../../utils/osFotosUtils';
import type { PecaOS, VeiculoImagem } from '../../types';

interface Props {
    veiculoId: number;
    osId: number;
    placa?: string;
    modelo?: string;
    pecas?: PecaOS[];
    imagens?: VeiculoImagem[];
}

interface UploadTarget {
    pecaServicoId?: number;
    etapa?: 'ANTES' | 'DEPOIS' | 'GERAL';
    label?: string;
}

interface ImageCardProps {
    img: VeiculoImagem;
    index: number;
    total: number;
    isSelected: boolean;
    onDelete: (id: number) => void;
    onLegendaBlur: (id: number, currentLegenda: string, newLegenda: string) => void;
    onMove: (index: number, direction: -1 | 1) => void;
    onImageClick: (id: number, url: string) => void;
    onZoomClick: (url: string) => void;
    isPending: boolean;
}

const ThumbnailImage = ({
    url,
    alt,
    className,
    onResolvedSrc,
}: {
    url: string;
    alt: string;
    className?: string;
    onResolvedSrc?: (src: string) => void;
}) => {
    const resolvedPrimaryUrl = resolverUrlImagem(url, API_BASE_URL);
    const fallbackProxyUrl = obterUrlFallbackProxy(resolvedPrimaryUrl, API_BASE_URL);

    const [currentSrc, setCurrentSrc] = useState(resolvedPrimaryUrl);
    const [usedFallback, setUsedFallback] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        setCurrentSrc(resolvedPrimaryUrl);
        setUsedFallback(false);
        setHasError(false);
        setIsLoaded(false);
        onResolvedSrc?.(resolvedPrimaryUrl);
    }, [resolvedPrimaryUrl]);

    const handleImageError = () => {
        if (!usedFallback && fallbackProxyUrl && fallbackProxyUrl !== currentSrc) {
            setUsedFallback(true);
            setCurrentSrc(fallbackProxyUrl);
            onResolvedSrc?.(fallbackProxyUrl);
            return;
        }
        setHasError(true);
        setIsLoaded(true);
    };

    const handleRetry = (e: React.MouseEvent) => {
        e.stopPropagation();
        const base = fallbackProxyUrl && usedFallback ? fallbackProxyUrl : resolvedPrimaryUrl;
        const sep = base.includes('?') ? '&' : '?';
        const next = `${base}${sep}retry=${Date.now()}`;
        setHasError(false);
        setIsLoaded(false);
        setCurrentSrc(next);
        onResolvedSrc?.(next);
    };

    return (
        <>
            {!isLoaded && !hasError && (
                <div className="absolute inset-0 bg-gray-800/80 animate-pulse flex items-center justify-center">
                    <Loader2 className="w-4 h-4 text-cyber-gold/60 animate-spin" />
                </div>
            )}
            {hasError ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-2 text-center bg-gray-900/95">
                    <AlertCircle className="w-4 h-4 text-red-400/80" />
                    <span className="text-[10px] text-gray-400 leading-tight">Falha ao carregar</span>
                    <button
                        type="button"
                        onClick={handleRetry}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyber-gold/15 border border-cyber-gold/40 text-cyber-gold text-[10px] font-bold hover:bg-cyber-gold hover:text-black transition-colors"
                    >
                        <RefreshCw className="w-2.5 h-2.5" /> Recarregar
                    </button>
                </div>
            ) : (
                <img
                    src={currentSrc}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setIsLoaded(true)}
                    onError={handleImageError}
                    className={`${className || 'w-full h-full object-cover'} transition-all duration-300 pointer-events-none ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                />
            )}
        </>
    );
};

const ImageCard = ({
    img,
    index,
    total,
    isSelected,
    onDelete,
    onLegendaBlur,
    onMove,
    onImageClick,
    onZoomClick,
    isPending,
}: ImageCardProps) => {
    const [activeSrc, setActiveSrc] = useState(() => resolverUrlImagem(img.url, API_BASE_URL));

    return (
        <div
            className={`relative group bg-black border ${
                isSelected ? 'border-cyber-gold shadow-[0_0_15px_rgba(255,215,0,0.4)]' : 'border-gray-700'
            } rounded overflow-hidden flex flex-col transition-all`}
        >
            <div className="absolute top-1 right-1 flex gap-1 z-20">
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onZoomClick(activeSrc);
                    }}
                    className="bg-black/80 text-gray-300 p-1.5 rounded-full hover:text-white hover:bg-gray-700 transition-colors"
                    title="Ampliar"
                >
                    <ZoomIn className="w-3 h-3" />
                </button>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(img.id);
                    }}
                    className="bg-black/80 text-red-400 p-1.5 rounded-full hover:text-red-300 hover:bg-red-900 transition-colors"
                    title="Excluir"
                >
                    <Trash2 className="w-3 h-3" />
                </button>
            </div>

            <div className="absolute top-1 left-1 bg-black/60 text-gray-400 p-1 rounded z-20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <MousePointerClick className="w-4 h-4" />
            </div>

            <div
                className={`relative aspect-video w-full bg-gray-900 cursor-pointer overflow-hidden border-b ${
                    isSelected ? 'border-cyber-gold' : 'border-gray-800'
                }`}
                onClick={() => onImageClick(img.id, activeSrc)}
            >
                <ThumbnailImage
                    url={img.url}
                    alt={img.legenda || 'Veículo'}
                    onResolvedSrc={setActiveSrc}
                    className={`w-full h-full object-cover ${isSelected ? 'scale-105' : 'group-hover:scale-105'}`}
                />
            </div>

            <div className="p-2 flex flex-col gap-2 bg-gray-900/50 z-20">
                <input
                    type="text"
                    placeholder="Adicionar legenda..."
                    defaultValue={img.legenda || ''}
                    onBlur={(e) => onLegendaBlur(img.id, img.legenda || '', e.target.value)}
                    className="w-full bg-black/50 border border-gray-700 rounded px-2 py-1 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyber-gold focus:ring-1 focus:ring-cyber-gold transition-colors"
                />
                <div className="flex justify-between items-center px-1">
                    <button
                        type="button"
                        onClick={() => onMove(index, -1)}
                        disabled={index === 0 || isPending}
                        className="text-gray-500 hover:text-white disabled:opacity-20 transition-colors"
                    >
                        <MoveLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[10px] text-gray-600 font-mono">{index + 1}</span>
                    <button
                        type="button"
                        onClick={() => onMove(index, 1)}
                        disabled={index === total - 1 || isPending}
                        className="text-gray-500 hover:text-white disabled:opacity-20 transition-colors"
                    >
                        <MoveRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

function arrayMove<T>(array: T[], from: number, to: number): T[] {
    const newArray = [...array];
    const item = newArray.splice(from, 1)[0];
    newArray.splice(to, 0, item);
    return newArray;
}

export const VeiculoImagemGrid: React.FC<Props> = ({
    veiculoId,
    osId,
    placa,
    modelo,
    pecas = [],
    imagens = [],
}) => {
    const queryClient = useQueryClient();
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const uploadTargetRef = useRef<UploadTarget>({});

    const [isUploading, setIsUploading] = useState(false);
    const [uploadingSlotKey, setUploadingSlotKey] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [localImagens, setLocalImagens] = useState<VeiculoImagem[]>([]);
    // Estado recolhido/expandido persistido por veículo (sessão) para não
    // "pular" ao recarregar dados; padrão recolhido para rolar entre carros limpo.
    const expandedStorageKey = `os-fotos-expandido-${veiculoId}`;
    const [isExpanded, setIsExpandedState] = useState<boolean>(() => {
        try {
            return sessionStorage.getItem(expandedStorageKey) === '1';
        } catch {
            return false;
        }
    });
    const setIsExpanded = (value: boolean) => {
        setIsExpandedState(value);
        try {
            sessionStorage.setItem(expandedStorageKey, value ? '1' : '0');
        } catch {
            /* sessionStorage indisponível: mantém apenas em memória */
        }
    };
    const [selectedImageId, setSelectedImageId] = useState<number | null>(null);

    useEffect(() => {
        setLocalImagens([...imagens].sort((a, b) => a.ordem - b.ordem));
    }, [imagens]);

    useEffect(() => {
        return () => {
            if (pendingPreviewUrl) {
                URL.revokeObjectURL(pendingPreviewUrl);
            }
        };
    }, [pendingPreviewUrl]);

    const invalidateOS = () => {
        queryClient.invalidateQueries({ queryKey: ['ordem-servico', osId] });
    };

    const uploadMutation = useMutation({
        mutationFn: ({ file, target }: { file: File; target: UploadTarget }) =>
            osService.uploadVeiculoImagem(veiculoId, file, undefined, {
                pecaServicoId: target.pecaServicoId,
                etapa: target.etapa,
            }),
        onSuccess: (novaImagem) => {
            if (novaImagem) {
                setLocalImagens((prev) =>
                    prev.some((i) => i.id === novaImagem.id)
                        ? prev
                        : [...prev, novaImagem].sort((a, b) => a.ordem - b.ordem)
                );
            }
            invalidateOS();
        },
        onError: (err) => {
            console.error('Erro no upload', err);
            setUploadError(extrairMensagemErroUpload(err));
        },
        onSettled: () => {
            setIsUploading(false);
            setUploadingSlotKey(null);
            uploadTargetRef.current = {};
            setPendingPreviewUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return null;
            });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => osService.deleteVeiculoImagem(id),
        onSuccess: () => invalidateOS(),
        onError: () => setUploadError('Falha ao excluir imagem. Tente novamente.'),
    });

    const updateLegendaMutation = useMutation({
        mutationFn: ({ id, legenda }: { id: number; legenda: string }) =>
            osService.updateVeiculoImagemLegenda(id, legenda),
        onSuccess: () => invalidateOS(),
    });

    const reorderMutation = useMutation({
        mutationFn: (ids: number[]) => osService.reorderVeiculoImagens(veiculoId, ids),
        onSuccess: () => invalidateOS(),
        onError: () => {
            setUploadError('Falha ao salvar a nova ordem das imagens.');
            invalidateOS();
        },
    });

    const triggerCapture = (mode: 'camera' | 'gallery', target: UploadTarget = {}) => {
        if (localImagens.length >= 30 || isUploading) return;
        uploadTargetRef.current = target;
        if (mode === 'camera') {
            cameraInputRef.current?.click();
        } else {
            galleryInputRef.current?.click();
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        const target = uploadTargetRef.current;
        const slotKey =
            target.pecaServicoId != null && target.etapa
                ? `${target.pecaServicoId}-${target.etapa}`
                : 'GERAL';

        setUploadError(null);
        setUploadingSlotKey(slotKey);
        const previewUrl = URL.createObjectURL(file);
        setPendingPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return previewUrl;
        });
        setIsExpanded(true);
        setIsUploading(true);

        try {
            const optimizedFile = await otimizarImagemParaUpload(file);
            uploadMutation.mutate({ file: optimizedFile, target });
        } catch (err) {
            setIsUploading(false);
            setUploadingSlotKey(null);
            setPendingPreviewUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return null;
            });
            setUploadError(err instanceof Error ? err.message : 'Não foi possível preparar a foto para envio.');
        }
    };

    const handleDelete = (id: number) => {
        if (window.confirm('Deseja excluir esta foto permanentemente?')) {
            deleteMutation.mutate(id);
            setLocalImagens((prev) => prev.filter((img) => img.id !== id));
            if (selectedImageId === id) setSelectedImageId(null);
        }
    };

    const handleLegendaBlur = (id: number, currentLegenda: string, newLegenda: string) => {
        if (currentLegenda !== newLegenda) {
            updateLegendaMutation.mutate({ id, legenda: newLegenda });
        }
    };

    const moveImage = (index: number, direction: -1 | 1) => {
        if (index + direction < 0 || index + direction >= localImagens.length) return;
        const newOrder = [...localImagens];
        const temp = newOrder[index];
        newOrder[index] = newOrder[index + direction];
        newOrder[index + direction] = temp;
        setLocalImagens(newOrder);
        reorderMutation.mutate(newOrder.map((img) => img.id));
    };

    const handleImageTap = (id: number) => {
        if (selectedImageId === null) {
            setSelectedImageId(id);
        } else if (selectedImageId === id) {
            setSelectedImageId(null);
        } else {
            const oldIndex = localImagens.findIndex((i) => i.id === selectedImageId);
            const newIndex = localImagens.findIndex((i) => i.id === id);
            if (oldIndex !== -1 && newIndex !== -1) {
                const newOrder = arrayMove(localImagens, oldIndex, newIndex);
                setLocalImagens(newOrder);
                reorderMutation.mutate(newOrder.map((img) => img.id));
            }
            setSelectedImageId(null);
        }
    };

    const progresso = calcularProgressoFotosVeiculo({ pecas, imagens: localImagens });
    const fotosGerais = obterFotosGerais(localImagens, pecas);
    const todasCompletas = progresso.esperados > 0 && progresso.preenchidos === progresso.esperados;
    const faltandoTotal = progresso.faltandoAntes + progresso.faltandoDepois;

    const renderPecaSlot = (peca: PecaOS, etapa: EtapaFoto) => {
        const foto = obterFotoDaPeca(localImagens, peca.id, etapa);
        const slotKey = `${peca.id}-${etapa}`;
        const isThisUploading = isUploading && uploadingSlotKey === slotKey;

        if (isThisUploading && pendingPreviewUrl) {
            return (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-cyber-gold/50 bg-black">
                    <img
                        src={pendingPreviewUrl}
                        alt={`Enviando ${etapa}`}
                        className="w-full h-full object-cover opacity-55"
                    />
                    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1">
                        <Loader2 className="w-4 h-4 text-cyber-gold animate-spin" />
                        <span className="text-[10px] font-oxanium font-bold text-cyber-gold">Enviando...</span>
                    </div>
                </div>
            );
        }

        if (foto) {
            const resolvedUrl = resolverUrlImagem(foto.url, API_BASE_URL);
            return (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-emerald-500/50 bg-gray-900 group">
                    <ThumbnailImage
                        url={foto.url}
                        alt={foto.legenda || `${peca.nomePeca} - ${etapa}`}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded-full bg-black/80 border border-emerald-500/50 text-emerald-300 text-[9px] font-oxanium font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {etapa}
                    </div>
                    <div className="absolute top-1.5 right-1.5 z-20 flex gap-1">
                        <button
                            type="button"
                            onClick={() => setLightboxImage(resolvedUrl)}
                            className="bg-black/80 text-gray-200 p-1 rounded-full hover:text-white hover:bg-gray-700"
                            title="Ampliar"
                        >
                            <ZoomIn className="w-3 h-3" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(foto.id)}
                            className="bg-black/80 text-red-400 p-1 rounded-full hover:text-red-300 hover:bg-red-900"
                            title="Excluir"
                        >
                            <Trash2 className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            );
        }

        const isAntes = etapa === 'ANTES';
        return (
            <div
                className={`rounded-xl border border-dashed p-2.5 flex flex-col items-center justify-center gap-1.5 min-h-[76px] transition-colors ${
                    isAntes
                        ? 'bg-blue-500/[0.06] border-blue-500/40 text-blue-300'
                        : 'bg-cyber-gold/[0.06] border-cyber-gold/40 text-cyber-gold'
                }`}
            >
                <button
                    type="button"
                    disabled={localImagens.length >= 30 || isUploading}
                    onClick={() =>
                        triggerCapture('camera', {
                            pecaServicoId: peca.id,
                            etapa,
                            label: `${peca.nomePeca} - ${etapa}`,
                        })
                    }
                    className="w-full flex flex-col items-center justify-center gap-1 disabled:opacity-40 active:scale-95 transition-transform"
                >
                    <span className="flex items-center gap-1 text-[11px] font-oxanium font-bold">
                        {isAntes ? <Camera className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                        + {etapa}
                    </span>
                </button>
                <button
                    type="button"
                    disabled={localImagens.length >= 30 || isUploading}
                    onClick={() =>
                        triggerCapture('gallery', {
                            pecaServicoId: peca.id,
                            etapa,
                            label: `${peca.nomePeca} - ${etapa}`,
                        })
                    }
                    className="text-[10px] text-gray-400 hover:text-white underline underline-offset-2 disabled:opacity-40"
                >
                    ou galeria
                </button>
            </div>
        );
    };

    return (
        <div className="mt-4 border-t border-white/10 pt-4 relative">
            {/* Inputs ocultos compartilhados */}
            <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                ref={cameraInputRef}
                onChange={handleFileChange}
            />
            <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={galleryInputRef}
                onChange={handleFileChange}
            />

            {/* Barra de identificação do veículo + status de fotos (toque para abrir/recolher) */}
            <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-expanded={isExpanded}
                className={`w-full mb-3 rounded-xl px-3 py-2.5 border text-left flex items-center gap-2.5 active:scale-[0.99] transition-all ${
                    faltandoTotal > 0
                        ? 'bg-amber-500/[0.07] border-amber-500/35'
                        : todasCompletas
                          ? 'bg-emerald-500/[0.06] border-emerald-500/30'
                          : 'bg-cyber-gold/[0.06] border-cyber-gold/25'
                }`}
            >
                <Camera
                    className={`w-5 h-5 shrink-0 ${
                        faltandoTotal > 0 ? 'text-amber-300' : todasCompletas ? 'text-emerald-300' : 'text-cyber-gold'
                    }`}
                />
                <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-oxanium font-bold text-white truncate">
                        Fotos{placa ? ` · ${placa}` : ''}
                        {modelo ? ` (${modelo})` : ''}
                        <span className="ml-1.5 text-[11px] text-gray-400 font-mono font-normal">
                            {localImagens.length}/30
                        </span>
                    </div>
                    <div className="text-[11px] mt-0.5 flex items-center gap-1.5">
                        {faltandoTotal > 0 ? (
                            <>
                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                                <span className="text-amber-300 font-semibold">
                                    Faltam {faltandoTotal} foto{faltandoTotal === 1 ? '' : 's'}
                                </span>
                                <span className="text-gray-400 truncate">
                                    · {progresso.faltandoAntes} ANTES · {progresso.faltandoDepois} DEPOIS
                                </span>
                            </>
                        ) : todasCompletas ? (
                            <span className="text-emerald-300 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Fotos completas ({progresso.preenchidos}/
                                {progresso.esperados})
                            </span>
                        ) : (
                            <span className="text-gray-400">
                                {pecas.length === 0
                                    ? 'Adicione um serviço/peça para liberar ANTES × DEPOIS'
                                    : `${localImagens.length} foto(s)`}
                            </span>
                        )}
                    </div>
                </div>
                <span className="shrink-0 flex items-center gap-1 text-[11px] font-oxanium font-bold text-cyber-gold">
                    {isExpanded ? 'Recolher' : 'Abrir'}
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
            </button>

            {uploadError && (
                <div className="mb-3 px-3 py-2.5 rounded-lg bg-red-500/15 border border-red-500/45 text-red-200 text-xs flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <span>{uploadError}</span>
                    </span>
                    <button
                        type="button"
                        onClick={() => setUploadError(null)}
                        className="text-red-300 hover:text-white p-0.5 shrink-0"
                        aria-label="Fechar aviso"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {isExpanded && (
                <div className="space-y-4">
                    {/* Slots guiados ANTES × DEPOIS por peça do catálogo */}
                    {pecas.length > 0 && (
                        <div className="space-y-2.5">
                            {pecas.map((peca) => (
                                <div
                                    key={peca.id}
                                    className="bg-black/40 border border-white/10 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-[1.15fr_1fr_1fr] gap-2.5 items-center"
                                >
                                    <div className="col-span-2 sm:col-span-1 min-w-0">
                                        <div className="text-xs sm:text-sm font-oxanium font-bold text-white uppercase truncate">
                                            {peca.nomePeca}
                                        </div>
                                        {peca.descricao && (
                                            <div className="text-[11px] text-gray-400 truncate">{peca.descricao}</div>
                                        )}
                                    </div>
                                    {renderPecaSlot(peca, 'ANTES')}
                                    {renderPecaSlot(peca, 'DEPOIS')}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Fotos gerais / avulsas / legadas */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-[11px] font-oxanium uppercase tracking-wider text-gray-500">
                            Fotos Gerais / Extras ({fotosGerais.length})
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => triggerCapture('camera', { etapa: 'GERAL' })}
                                disabled={localImagens.length >= 30 || isUploading}
                                className="bg-white/10 text-gray-200 border border-white/20 px-2.5 py-1.5 rounded-lg hover:bg-cyber-gold hover:text-black transition-all font-oxanium text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                                title="Tirar foto geral deste veículo"
                            >
                                <Camera className="w-3 h-3" /> GERAL
                            </button>
                            <button
                                type="button"
                                onClick={() => triggerCapture('gallery', { etapa: 'GERAL' })}
                                disabled={localImagens.length >= 30 || isUploading}
                                className="bg-white/5 text-gray-400 border border-white/15 px-2.5 py-1.5 rounded-lg hover:bg-white/20 hover:text-white transition-all font-oxanium text-[11px] flex items-center gap-1 disabled:opacity-50"
                                title="Escolher foto geral da galeria"
                            >
                                <ImagePlus className="w-3 h-3" /> GALERIA
                            </button>
                        </div>
                    </div>
                    {(fotosGerais.length > 0 || (isUploading && uploadingSlotKey === 'GERAL' && pendingPreviewUrl)) && (
                        <div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                                {fotosGerais.map((img, index) => (
                                    <ImageCard
                                        key={img.id}
                                        img={img}
                                        index={index}
                                        total={fotosGerais.length}
                                        isSelected={selectedImageId === img.id}
                                        onDelete={handleDelete}
                                        onLegendaBlur={handleLegendaBlur}
                                        onMove={moveImage}
                                        onImageClick={handleImageTap}
                                        onZoomClick={setLightboxImage}
                                        isPending={reorderMutation.isPending}
                                    />
                                ))}
                                {isUploading && uploadingSlotKey === 'GERAL' && pendingPreviewUrl && (
                                    <div className="relative bg-black border border-cyber-gold/50 rounded overflow-hidden flex flex-col">
                                        <div className="relative aspect-video w-full bg-gray-900 overflow-hidden">
                                            <img
                                                src={pendingPreviewUrl}
                                                alt="Enviando foto..."
                                                className="w-full h-full object-cover opacity-60"
                                            />
                                            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1">
                                                <Loader2 className="w-5 h-5 text-cyber-gold animate-spin" />
                                                <span className="text-[10px] font-oxanium font-bold text-cyber-gold">
                                                    Enviando...
                                                </span>
                                            </div>
                                        </div>
                                        <div className="p-2 bg-gray-900/50 text-[10px] text-gray-400 text-center font-oxanium">
                                            Salvando foto
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {pecas.length === 0 && (
                        <div className="text-center py-4 bg-black/20 rounded-xl border border-white/10 border-dashed">
                            <p className="text-gray-400 font-oxanium text-xs sm:text-sm">
                                Adicione uma peça/serviço acima para liberar as fotos <strong>ANTES × DEPOIS</strong>.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Lightbox Modal */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 backdrop-blur-md"
                    onClick={() => setLightboxImage(null)}
                >
                    <button
                        type="button"
                        className="absolute top-4 right-4 text-white hover:text-cyber-gold bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors z-[101]"
                        onClick={() => setLightboxImage(null)}
                    >
                        <X className="w-6 h-6" />
                    </button>
                    <div
                        className="relative w-full h-full flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={lightboxImage}
                            alt="Zoom"
                            className="max-w-full max-h-full object-contain rounded"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
