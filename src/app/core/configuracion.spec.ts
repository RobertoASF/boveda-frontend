import { URL_GATEWAY_POR_DEFECTO, cargarConfiguracion, normalizarUrl } from './configuracion';

describe('configuracion', () => {
  const respuesta = (cuerpo: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(cuerpo) } as Response);

  it('usa la URL que trae config.json, sin barra final', async () => {
    const config = await cargarConfiguracion(() => respuesta({ apiUrl: 'http://10.0.0.5:8080/' }));
    expect(config.apiUrl).toBe('http://10.0.0.5:8080');
  });

  it('usa http://localhost:8080 cuando config.json no existe', async () => {
    const config = await cargarConfiguracion(() => respuesta({}, false));
    expect(config.apiUrl).toBe(URL_GATEWAY_POR_DEFECTO);
    expect(URL_GATEWAY_POR_DEFECTO).toBe('http://localhost:8080');
  });

  it('usa el valor por defecto si la lectura falla o el JSON es inválido', async () => {
    expect((await cargarConfiguracion(() => Promise.reject(new Error('red')))).apiUrl).toBe(URL_GATEWAY_POR_DEFECTO);
    const invalido = () => Promise.resolve({ ok: true, json: () => Promise.reject(new SyntaxError('json')) } as Response);
    expect((await cargarConfiguracion(invalido)).apiUrl).toBe(URL_GATEWAY_POR_DEFECTO);
  });

  it('descarta valores sin protocolo, vacíos o con la variable sin reemplazar', () => {
    expect(normalizarUrl('')).toBe(URL_GATEWAY_POR_DEFECTO);
    expect(normalizarUrl(undefined)).toBe(URL_GATEWAY_POR_DEFECTO);
    expect(normalizarUrl('${API_URL}')).toBe(URL_GATEWAY_POR_DEFECTO);
    expect(normalizarUrl('  https://api.boveda.cl//  ')).toBe('https://api.boveda.cl');
  });

  it('por defecto lee config.json con fetch sin caché', async () => {
    const espia = spyOn(window, 'fetch').and.returnValue(respuesta({ apiUrl: 'http://lab:8080' }));
    const config = await cargarConfiguracion();
    expect(espia).toHaveBeenCalledWith('config.json', { cache: 'no-store' });
    expect(config.apiUrl).toBe('http://lab:8080');
  });
});
