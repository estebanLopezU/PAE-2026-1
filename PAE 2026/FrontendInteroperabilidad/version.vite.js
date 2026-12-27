// Identificador de la versión publicada. En Vercel es el commit; en Docker o en local, la hora del build.
// Se graba en el código (__VERSION_APP__) y en /version.json; la página abierta compara los dos
// para saber si hay una versión nueva y ofrecer recargar.
const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_SHA || '').slice(0, 12)
  || `build-${Date.now().toString(36)}`

export const definirVersion = { __VERSION_APP__: JSON.stringify(VERSION) }

export function versionPlugin() {
  return {
    name: 'version-app',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: VERSION, publicada: new Date().toISOString() }),
      })
    },
  }
}
