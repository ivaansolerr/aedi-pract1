function localPort(variable: string, defaultPort: number): number {
  const port = Number(process.env[variable] ?? defaultPort);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`${variable} debe contener un puerto entre 1024 y 65535.`);
  }
  return port;
}

export const backendPort = localPort('E2E_BACKEND_PORT', 4400);
export const ionicPort = localPort('E2E_IONIC_PORT', 8210);
export const vuePort = localPort('E2E_VUE_PORT', 5273);
export const backendURL = `http://127.0.0.1:${backendPort}`;
export const apiURL = `${backendURL}/api`;
export const ionicURL = `http://127.0.0.1:${ionicPort}`;
export const vueURL = `http://127.0.0.1:${vuePort}`;
export const testJwtSecret = 'ionic-e2e-local-only';
