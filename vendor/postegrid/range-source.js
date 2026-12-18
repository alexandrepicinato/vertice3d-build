/* Adaptado do mecanismo de mapas do PosteGrid fornecido pelo usuário. */
(function(){
  class PhpQueryRangeSource {
    constructor(url, options = {}) {
      this.url = new URL(String(url), location.href).href;
      this.proxyUrl = options.proxyUrl
        ? new URL(String(options.proxyUrl), location.href).href
        : '';
      this.transport = String(options.transport || 'proxy').toLowerCase();
      this.proxyLocked = this.transport === 'proxy';
    }

    getKey() {
      // O protocolo PMTiles identifica o arquivo por sua URL pública original.
      return this.url;
    }

    async requestBytes(targetUrl, offset, length, signal, useProxy) {
      const requestUrl = new URL(targetUrl);
      requestUrl.searchParams.set('offset', String(offset));
      requestUrl.searchParams.set('length', String(length));

      const response = await fetch(requestUrl.href, {
        method: 'GET',
        signal,
        credentials: useProxy ? 'same-origin' : 'omit',
        cache: 'default',
        headers: { Accept: 'application/vnd.pmtiles' }
      });

      if (response.status !== 206) {
        const encodedDetail = response.headers.get('x-pmtiles-error');
        let detail = '';
        if (encodedDetail) {
          try { detail = decodeURIComponent(encodedDetail); } catch (_) { detail = encodedDetail; }
        }
        throw new Error(
          `${useProxy ? 'O proxy de mapas do Vértice' : 'A ponte PHP remota'} retornou HTTP ${response.status}`
          + `${detail ? ` (${detail})` : ''}.`
        );
      }

      const data = await response.arrayBuffer();
      if (data.byteLength === 0 || data.byteLength > length) {
        throw new Error(
          `${useProxy ? 'O proxy de mapas do Vértice' : 'A ponte PHP remota'} retornou `
          + `${data.byteLength} bytes para uma leitura de ${length} bytes.`
        );
      }

      const contentRange = response.headers.get('content-range');
      if (contentRange && !contentRange.toLowerCase().startsWith(`bytes ${offset}-`)) {
        throw new Error(`Content-Range incompatível: ${contentRange}.`);
      }

      return { response, data };
    }

    async getBytes(offset, length, signal, etag) {
      if (!Number.isSafeInteger(offset) || offset < 0
        || !Number.isSafeInteger(length) || length <= 0) {
        throw new Error('Intervalo PMTiles inválido solicitado pelo navegador.');
      }

      let result;
      let directError = null;

      if (!this.proxyLocked && this.transport !== 'proxy') {
        try {
          result = await this.requestBytes(this.url, offset, length, signal, false);
        } catch (error) {
          directError = error;
          if (!this.proxyUrl || this.transport === 'direct') throw error;
          this.proxyLocked = true;
          console.warn('[Mapa PMTiles] Leitura direta indisponível; usando o proxy PHP local.', error);
        }
      }

      if (!result) {
        if (!this.proxyUrl) {
          throw directError || new Error('O proxy PHP PMTiles não foi configurado.');
        }
        try {
          result = await this.requestBytes(this.proxyUrl, offset, length, signal, true);
        } catch (proxyError) {
          if (directError) {
            throw new Error(`${directError.message} Fallback: ${proxyError.message}`);
          }
          throw proxyError;
        }
      }

      const newEtag = result.response.headers.get('etag') || undefined;
      if (etag && newEtag && etag !== newEtag && window.pmtiles?.EtagMismatch) {
        throw new window.pmtiles.EtagMismatch('O arquivo PMTiles mudou durante a leitura.');
      }

      return {
        data: result.data,
        etag: newEtag,
        cacheControl: result.response.headers.get('cache-control') || undefined,
        expires: result.response.headers.get('expires') || undefined
      };
    }
  }

window.PosteGridRangeSource=PhpQueryRangeSource;
})();
