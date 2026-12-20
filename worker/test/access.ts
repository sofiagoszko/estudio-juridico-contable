import { exportJWK, generateKeyPair, type JSONWebKeySet, type JWTPayload, SignJWT } from 'jose';

const KEY_ID = 'clave-de-prueba';
const { publicKey, privateKey } = await generateKeyPair('RS256');

export const ACCESS_TEAM_DOMAIN = 'estudio.cloudflareaccess.com';
export const ACCESS_AUD = 'aud-de-prueba';
export const USER_EMAIL = 'laura@example.com';

export const jwks: JSONWebKeySet = {
  keys: [{ ...(await exportJWK(publicKey)), kid: KEY_ID, alg: 'RS256' }],
};

export const secondsFromNow = (seconds: number) => Math.floor(Date.now() / 1000) + seconds;

export function signToken(claims: JWTPayload = {}, key = privateKey): Promise<string> {
  return new SignJWT({
    iss: `https://${ACCESS_TEAM_DOMAIN}`,
    aud: [ACCESS_AUD],
    email: USER_EMAIL,
    nbf: secondsFromNow(-10),
    exp: secondsFromNow(3600),
    ...claims,
  })
    .setProtectedHeader({ alg: 'RS256', kid: KEY_ID })
    .sign(key);
}
