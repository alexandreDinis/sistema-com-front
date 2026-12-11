const MAX_DIMENSION_PX = 1600;
const JPEG_QUALITY = 0.82;
const MAX_UPLOAD_BYTES = 9.5 * 1024 * 1024; // Margem segura abaixo do limite de 10MB do backend

export function extrairMensagemErroUpload(err: unknown): string {
    const axiosErr = err as {
        response?: { status?: number; data?: { error?: string; message?: string; mensagem?: string } };
        code?: string;
    };

    const serverMsg =
        axiosErr?.response?.data?.error ||
        axiosErr?.response?.data?.message ||
        axiosErr?.response?.data?.mensagem;

    if (serverMsg && typeof serverMsg === 'string') {
        return serverMsg;
    }

    const status = axiosErr?.response?.status;
    if (status === 413) {
        return 'A foto excede o tamanho máximo permitido (10 MB). Tente novamente com resolução menor.';
    }
    if (status === 401) {
        return 'Sua sessão expirou. Faça login novamente para enviar fotos.';
    }
    if (status === 403) {
        return 'Você não tem permissão para enviar fotos nesta O.S.';
    }
    if (axiosErr?.code === 'ECONNABORTED') {
        return 'Tempo esgotado no envio (sinal 4G fraco). Tente novamente.';
    }
    if (!axiosErr?.response) {
        return 'Sem conexão com o servidor. Verifique a internet e tente novamente.';
    }

    return 'Não foi possível enviar a foto. Tente novamente.';
}

/**
 * Redimensiona e converte fotos tiradas na câmera do celular para JPEG leve (~150-350 KB)
 * antes de enviar ao backend, reduzindo falhas por tamanho (>10MB) ou 4G lento em campo.
 */
export async function otimizarImagemParaUpload(file: File): Promise<File> {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
        return file;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('decode_failed'));
            el.src = objectUrl;
        });

        const { naturalWidth: origW, naturalHeight: origH } = img;
        if (!origW || !origH) {
            return file;
        }

        const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(origW, origH));
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return file;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
        );

        if (!blob) {
            return file;
        }

        const baseName = (file.name || `foto-${Date.now()}`).replace(/\.[^.]+$/, '');
        return new File([blob], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
        });
    } catch {
        // Se o browser não decodificar (ex.: HEIC sem codec), mantém arquivo original se <= 9.5MB
        if (file.size > MAX_UPLOAD_BYTES) {
            throw new Error('A foto é muito grande (acima de 10 MB) e não pôde ser comprimida neste aparelho.');
        }
        return file;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
