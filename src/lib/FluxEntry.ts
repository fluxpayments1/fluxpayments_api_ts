/*
 * Copyright (c) 2024 Flux Payment Solutions Company
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import { platform } from "os";
import { MerchantEndpointsSecurityHandle } from "../ajax/security/MerchantEndpointsSecurityHandle";
import { FluxComms } from "./Flux";
import { FluxSocketImpl, FluxWebsockets, SERVER_SOCKET_REMOVED_MESSAGE } from "./FluxSockets";
import { GeneralSecurityHandle } from "../ajax/security/GeneralSecurityHandle";
import { AccountDataSecurityHandle } from "../ajax/security/AccountDataSecurityHandle";

/**
 * REMOVED (2026-11-04): the server-to-server websocket with the API key pair.
 *
 * Its sign-in could never succeed on the backend, which now refuses it outright. A server
 * gets live events from webhooks: register an endpoint with `POST /v2/webhook-endpoints`
 * and verify each delivery's signature.
 * This function is kept only so existing callers fail at once with that message, before any
 * network call. The browser sockets (`fluxSocketBrowser`, `fluxSocketBrowserSessionBased`)
 * are unchanged.
 *
 * @throws always - see {@link SERVER_SOCKET_REMOVED_MESSAGE}
 */
export async function fluxSocket(
  publicKey: string,
  privateKey: string,
  username: string,
  passphrase: string
): Promise<FluxSocketImpl> {
  throw new Error(SERVER_SOCKET_REMOVED_MESSAGE);
}

/**
 * Resolves a Flux object that can be used to interact with the Flux API
 *
 * @param publicKey Public key displayed in the Flux dashboard
 * @param privateKey Private key displayed in the Flux dashboard
 * @param username Username displayed in the Flux dashboard
 * @param passphrase Passphrase displayed in the Flux dashboard
 * @returns A Promise resolving to a Flux object that can be used to interact with the Flux API
 */
export async function flux(
  publicKey: string,
  privateKey: string,
  username: string,
  passphrase: string
): Promise<FluxComms<MerchantEndpointsSecurityHandle>> {
  return new Promise<FluxComms<MerchantEndpointsSecurityHandle>>(
    async (resolve, reject) => {
      try {
        let fma = FluxComms.getInstance<MerchantEndpointsSecurityHandle>();
        let exchangedKey = await fma.getGeneralAuthorizationAccess(publicKey);
        passphrase = SecurityHandlerBase.sha256(passphrase, exchangedKey);

        fma.securityHandle = new MerchantEndpointsSecurityHandle(
          exchangedKey,
          privateKey,
          username,
          passphrase
        );
        fma.isAuthenticated = true;
        resolve(fma);
      } catch (e) {
        reject(e);
      }
    }
  );
}

export async function fluxBrowser(
  publicKey?: string
): Promise<FluxComms<GeneralSecurityHandle>> {
  if (sessionStorage.getItem("exchangedKey")) {
    let fma = FluxComms.getInstance<GeneralSecurityHandle>();
    fma.securityHandle = new GeneralSecurityHandle(
      sessionStorage.getItem("exchangedKey")
    );
    fma.isAuthenticated = true;
    return fma;
  }

  let fma = FluxComms.getInstance<GeneralSecurityHandle>();
  let exchangedKey = await fma.getGeneralAuthorizationAccess(publicKey);
  fma.securityHandle = new GeneralSecurityHandle(exchangedKey);
  fma.isAuthenticated = true;

  if (isBrowserEnv()) {
    sessionStorage.setItem("publicKey", publicKey);
    sessionStorage.setItem("exchangedKey", exchangedKey);
  }

  return fma;
}

export function fluxGetter() {
  if (isBrowserEnv()) {
    let exchangedKey = sessionStorage.getItem("exchangedKey");

    if (!exchangedKey)
      throw new Error(
        "no flux connection established, please authenticate by invoking fluxBrowser with public key"
      );

    let fma = FluxComms.getInstance<GeneralSecurityHandle>();
    fma.securityHandle = new GeneralSecurityHandle(exchangedKey);
    fma.isAuthenticated = true;
    return fma;
  }

  let fi = FluxComms.getInstance();

  if (!fi.isAuthenticated)
    throw new Error(
      "no flux connection established, please authenticate by invoking flux with your credentials"
    );

  return fi;
}

function isBrowserEnv() {
  return (
    typeof window !== "undefined" && typeof window.document !== "undefined"
  );
}

export async function fluxSocketBrowserSessionBased(
  secHandle: AccountDataSecurityHandle
): Promise<FluxSocketImpl> {
  FluxWebsockets.initializeWebSecHandle(secHandle);
  let fm = await FluxWebsockets.getInstance();
  return fm;
}

import { SignInProof, WebsiteSecurityHandle } from "../ajax/security/WebsiteSecurityHandle";
import { SignInOffer } from "../ajax/Responses/SignInResponses";
import {
  ReactNativeSecurityHandle,
  RequestType,
} from "../ajax/security/ReactNativeSecurityHandle";
import { FluxTokenBackend } from "./FluxTokenBackend";
import {
  SecurityHandlerBase,
  SensitiveClientDataSecurityHandle,
} from "../ajax/security/";

import Cookies from "js-cookie";
import { WebsiteSignUpSecurityHandle } from "../ajax/security/WebsiteSignUpSecurityHandle";
import {
  CreateSessionResponse,
  CreateSessionResponse as SessionRes,
} from "../ajax/Responses/CreateSessionResponse";
import { UserSecurityHandle } from "../../src/ajax/security/UserSecurityHandle";
import { SessionStorage } from "../ajax/security/SessionStorage";
import { AuthCache } from "../ajax/security/AuthCache";
/**
 * How does web auth work
 *
 *
 * From the user email we get the public key
 *
 * We then use the public key to encrypt a jwt
 *
 * and validate the password
 *
 * if validation occurs we send an auth cookie that
 * is good for 15 minutes.
 *
 * With each successive request that auth cookie is
 * updated
 *
 * If the user uses an expired token it should take them
 * back to the initial page
 *
 *
 * @param email
 * @param password
 */
export async function fluxWebsiteSignInAuthorization(
  email,
  password,
  token?: string,
  offer?: SignInOffer
) {
  // Clear any existing cached auth for fresh sign-in
  AuthCache.clearCache();

  return new Promise<FluxTokenBackend<WebsiteSecurityHandle>>(
    async (resolve, reject) => {
      try {
        let fma =
          FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>();

        // A page that already asked for the offer hands it over, so an address is looked up once.
        let publicKey = offer?.publicKey ?? await fma.getWebsitePublicKey(email);

        password = SecurityHandlerBase.sha256(password, publicKey);

        let pubPrivKeyPair =
          await SecurityHandlerBase.generateRsaKeyPairBrowser();

        let handle = new WebsiteSecurityHandle(
          publicKey,
          password,
          pubPrivKeyPair,
          token
        );

        fma.securityHandle = handle;

        await fma.authorizeWebsiteUser();

        fma.isAuthenticated = true;

        resolve(fma);
      } catch (e) {
        console.log("error", e);
        reject(e);
      }
    }
  );
}

/**
 * What a sign-in with this address starts from (change ticket fluxpayments1/flux_container#359):
 * its public key, what a passkey has to sign, and whether everybody signs in with a passkey.
 */
export async function fluxWebsiteSignInOffer(email: string): Promise<SignInOffer> {
  return FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>().getSignInOffer(email);
}

/** One request with the password and what stands beside it. No emailed code follows when `signIn.signedIn`. */
async function signInShowing(publicKey: string, password: string, proof: SignInProof, token?: string) {
  AuthCache.clearCache();
  const fma = FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>();
  const handle = new WebsiteSecurityHandle(
    publicKey,
    SecurityHandlerBase.sha256(password, publicKey),
    await SecurityHandlerBase.generateRsaKeyPairBrowser(),
    token
  );
  handle.proof = proof;
  fma.securityHandle = handle;
  const result = await fma.authorizeWebsiteUser();
  // The answer's header carried the second check of a completed sign-in; the handle stored it.
  if (result.signedIn) SessionStorage.set2FAPresent();
  fma.isAuthenticated = true;
  return fma;
}

/** The server refuses unknown fields from before #359, so a proof is only ever sent where one was offered. */
function passkeysOffered(offer: SignInOffer): SignInOffer {
  if (!offer?.passkeyChallenge) {
    throw Object.assign(new Error("Passkey sign-in is not available right now."), { passkey: "unavailable" });
  }
  return offer;
}

/**
 * Signs in with email, password and passkey together: the browser asks for the passkey first, then
 * everything goes to the server in one request, without reCAPTCHA and without an emailed code. Call
 * it from a click. Rejects with the browser's NotAllowedError when the person closed the prompt.
 */
export async function fluxWebsiteSignInWithPasskey(offer: SignInOffer, password: string) {
  return signInShowing(offer.publicKey, password, await fluxWebsiteShowPasskey(offer));
}

/**
 * Only the browser's passkey prompt: what the passkey says to this offer, for a sign-in or for
 * resetPassword. Call it from a click.
 */
export async function fluxWebsiteShowPasskey(offer: SignInOffer): Promise<SignInProof> {
  const { getPasskeyForSignIn } = await import("./WebAuthnBrowser");
  const { passkeyChallenge, passkeyRpId } = passkeysOffered(offer);
  return getPasskeyForSignIn(passkeyChallenge, passkeyRpId);
}

/** Signs in with the password and a backup code, or the token of a reset link, instead of a passkey. */
export async function fluxWebsiteSignInWithProof(
  offer: SignInOffer,
  password: string,
  token: string,
  proof: { backupCode?: string; resetToken?: string }
) {
  return signInShowing(passkeysOffered(offer).publicKey, password, proof, token);
}

/**
 * The password-reset and set-password requests answer 401 by design: they never sign the
 * browser in, and a PLAIN 401 is the handshake (the link was sent, the password was set).
 * Since 2026-11-25 every refusal names itself in the 401's body (backend
 * WebsiteSecurityHandle, PASSWORD_RECAPTCHA_REJECTED_MESSAGE and the messages beside it):
 * reCAPTCHA rejected the request, the link could not be sent, the link no longer works, the
 * password could not be set, or the new password could not be confirmed as saved. A refusal is
 * recognised by these phrases, and success is never recognised by an exact text, so a reworded or
 * translated message falls back to the old reading instead of showing a password that was set as
 * a failure. The backend test PasswordResetAnswersTest reads this pattern and fails when the two
 * drift.
 */
const PASSWORD_REQUEST_REFUSED = /recaptcha|could not send the link|no longer works|could not set your password|could not confirm/i;

/** True for the handshake: a 401 whose body names no refusal. */
function passwordRequestHandshake(e: any): boolean {
  return !!e && e.status === 401 && !PASSWORD_REQUEST_REFUSED.test(String(e.message ?? ''));
}

/**
 * Asks Flux to email a password link. Resolves true when the server took the request (it
 * answers the same way whether or not the address has a login, so that is all "true" says).
 * Rejects with the server's refusal (reCAPTCHA rejected the request, or the link could not be
 * sent) or any other failure (another status, a network error), so the page can say no link went
 * out (2026-11-25; it used to resolve true for every failure).
 *
 * A login with a passkey gets the email only when `shown.proof` holds that passkey's answer to
 * `shown.offer`, one of its backup codes, or the token of the link the owner makes for somebody who
 * lost both (change ticket fluxpayments1/flux_container#362). The answer never says which it was.
 */
export async function resetPassword(
  email: string,
  token: string,
  shown?: { offer: SignInOffer; proof?: SignInProof }
): Promise<boolean> {
  let fma = FluxTokenBackend.getFluxTokebBackendInstance();
  if (shown?.proof) passkeysOffered(shown.offer);
  let publicKey = shown?.offer?.publicKey ?? await fma.getWebsitePublicKey(email);
  let pubPrivKeyPair = await SecurityHandlerBase.generateRsaKeyPairBrowser();

  let handle = new WebsiteSecurityHandle(
    publicKey,
    undefined,
    pubPrivKeyPair,
    token
  );

  fma.securityHandle = handle;

  if (shown?.proof) handle.proof = shown.proof;
  handle.resetPassword = true;

  try {
    await fma.authorizeWebsiteUser();
  } catch (e) {
    // The plain 401 is the handshake; anything else is a refusal or a failure.
    if (passwordRequestHandshake(e)) return true;
    throw e;
  }

  return false;
}

/**
 * Sets a new password with the code from an emailed link. Resolves true only when the server
 * set it (the plain 401 handshake). Rejects with the server's refusal or any other failure
 * (2026-11-25; see PASSWORD_REQUEST_REFUSED).
 */
export async function updatePassword(
  email: string,
  password: string,
  passwordResetCode: string,
  token: string
): Promise<boolean> {
  let fma = FluxTokenBackend.getFluxTokebBackendInstance();
  let publicKey = await fma.getWebsitePublicKey(email);
  let pubPrivKeyPair = await SecurityHandlerBase.generateRsaKeyPairBrowser();

  let handle = new WebsiteSecurityHandle(
    publicKey,
    undefined,
    pubPrivKeyPair,
    token
  );

  password = SecurityHandlerBase.sha256(password, publicKey);

  handle.newPassword = password;

  passwordResetCode = SecurityHandlerBase.sha256(passwordResetCode, publicKey);

  handle.passwordCode = passwordResetCode;
  handle.passwordResetRequest = true;

  fma.securityHandle = handle;

  try {
    await fma.authorizeWebsiteUser();
  } catch (e) {
    // The plain 401 is the handshake (the password was set). A named refusal (reCAPTCHA
    // rejected the request, the link expired or was already used, the password could not be
    // set) and any other failure are re-thrown, so the page never says a password was set when
    // it was not (2026-11-25; it used to resolve true for every failure).
    if (passwordRequestHandshake(e)) return true;
    throw e;
  }

  return false;
}

export async function fluxWebsite2fa(number: string, token: string) {
  return new Promise<FluxTokenBackend<WebsiteSecurityHandle>>(
    async (resolve, reject) => {
      try {
        let fma =
          FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>();
        let handle: WebsiteSecurityHandle =
          fma.securityHandle as WebsiteSecurityHandle;
        handle.token = token;
        const minutes = 15;
        const days = minutes / (24 * 60);
        handle.twoFa = number;

        await fma.authorizeWebsiteUser();

        SessionStorage.set2FAPresent();

        fma.isAuthenticated = true;

        // Cache the authenticated instance after 2FA
        AuthCache.clearCache(); // Clear any partial auth
        
        resolve(fma);
      } catch (e) {
        reject(e);
      }
    }
  );
}

/**
 * Complete sign-in with a PASSKEY instead of the emailed 2FA code. Call AFTER
 * fluxWebsiteSignInAuthorization (which proves the password and arms the
 * session), exactly where you'd otherwise call fluxWebsite2fa(code).
 *
 * Runs the WebAuthn assertion ceremony against the password-level session, then
 * completes 2FA with the secret the server issues on a valid assertion.
 */
export async function fluxWebsitePasskey2fa(token: string) {
  const fma =
    FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>();
  (fma.securityHandle as WebsiteSecurityHandle).token = token;
  return showPasskey(fma);
}

async function showPasskey(fma: FluxTokenBackend<WebsiteSecurityHandle>) {
  const { getPasskeyAssertion } = await import("./WebAuthnBrowser");
  const handle = fma.securityHandle as WebsiteSecurityHandle;

  // 1. Fetch assertion options (password-level).
  const optionsJson = await fma.webauthnAssertionOptions();
  // 2. Run navigator.credentials.get() in the browser.
  const assertion = await getPasskeyAssertion(optionsJson);
  // 3. Verify server-side -> receive the 2FA secret.
  const secret = await fma.webauthnAssertionVerify(
    assertion.credentialId,
    assertion.authenticatorData,
    assertion.clientDataJSON,
    assertion.signature,
    assertion.userHandle
  );

  // 4. Complete sign-in with the secret, identical to the emailed-code path.
  handle.twoFa = secret;
  await fma.authorizeWebsiteUser();

  SessionStorage.set2FAPresent();
  fma.isAuthenticated = true;
  AuthCache.clearCache();
  return fma;
}

/**
 * The set-up page's "Use your passkey", for a login that already has one: works on the stored
 * session, so a reload in between changes nothing.
 */
export async function fluxWebsiteUsePasskey() {
  return showPasskey(await fluxWebsiteCookieAuthorization());
}

/** True if this browser can do passkeys (WebAuthn) at all. */
export function passkeySupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as any).PublicKeyCredential !== "undefined" &&
    !!(navigator as any).credentials
  );
}

/**
 * Partner act-as-merchant (impersonation). Sets/clears the X-Act-As-Merchant
 * header on EVERY subsequent request; the backend honors it only for
 * allowlisted partner MACs — for everyone else it's silently ignored. Pass
 * null to exit act-as mode. The caller is responsible for clearing any
 * client-side caches when switching.
 */
export async function setActAsMerchant(merchantId: number | string | null): Promise<void> {
  const { CMMT } = await import("../ajax/lib/CMMT");
  CMMT.setGlobalHeader("X-Act-As-Merchant", merchantId != null ? String(merchantId) : null);
}

/**
 * The membership (MAC id) this login last selected as current, or null. Written by
 * `Flux.selectMembership` on success and wiped by `fluxWebsiteLogout`. A client-side
 * convenience for the merchant switcher — the server resolves the current membership
 * from the session it holds and never trusts this value.
 */
export function getSelectedMembership(): number | null {
  return SessionStorage.getSelectedMembership();
}

/** Remember (or, with null, forget) the selected membership without a server round trip. */
export function setSelectedMembership(macId: number | null): void {
  SessionStorage.setSelectedMembership(macId);
}

/**
 * Enroll a new passkey for the signed-in merchant: fetch creation options, run
 * navigator.credentials.create(), and persist the attestation. Returns the
 * created credential's id + label.
 */
export async function fluxWebsiteRegisterPasskey(label?: string) {
  const { createPasskey } = await import("./WebAuthnBrowser");
  const fma = await fluxWebsiteCookieAuthorization();
  const optionsJson = await fma.webauthnRegisterOptions();
  const reg = await createPasskey(optionsJson);
  return fma.webauthnRegisterVerify(reg.attestationObject, reg.clientDataJSON, label);
}

/** List the signed-in merchant's registered passkeys (safe metadata only). */
export async function fluxWebsiteListPasskeys() {
  const fma = await fluxWebsiteCookieAuthorization();
  return fma.getWebauthnCredentials();
}

/** Remove one of the signed-in merchant's passkeys by its db id. */
export async function fluxWebsiteDeletePasskey(credentialDbId: number) {
  const fma = await fluxWebsiteCookieAuthorization();
  return fma.deleteWebauthnCredential(credentialDbId);
}

/** The login's passkeys and what it still has to do: passkeyRequired, setUpNeeded, replacing, backupCodesLeft. */
export async function fluxWebsitePasskeyState() {
  return (await fluxWebsiteCookieAuthorization()).getPasskeyState();
}

/** New backup codes in place of the old ones; the only moment they can be read. */
export async function fluxWebsiteNewBackupCodes(): Promise<string[]> {
  return (await fluxWebsiteCookieAuthorization()).createBackupCodes();
}

/** The options for confirming `action` with a passkey, or null when the login has none. */
export async function fluxWebsiteConfirmOptions(action: string): Promise<string | null> {
  const fma = await fluxWebsiteCookieAuthorization();
  return (await fma.confirmWithPasskey(action)).optionsJson || null;
}

/** Runs the browser's prompt and confirms `action` for a few minutes. Call it from a click. */
export async function fluxWebsiteConfirmWithPasskey(action: string, optionsJson: string): Promise<boolean> {
  const { getPasskeyAssertion } = await import("./WebAuthnBrowser");
  const answer = await getPasskeyAssertion(optionsJson);
  const fma = await fluxWebsiteCookieAuthorization();
  return !!(await fma.confirmWithPasskey(action, answer)).confirmed;
}

/** The same with a backup code, which is used up by it. */
export async function fluxWebsiteConfirmWithBackupCode(action: string, backupCode: string): Promise<boolean> {
  const fma = await fluxWebsiteCookieAuthorization();
  return !!(await fma.confirmWithPasskey(action, { backupCode })).confirmed;
}

/**
 * What the page does when the server holds a request back for a passkey: `need` is "set_up",
 * "confirm" (with the action) or "rest". Resolve true to send the held request once more.
 */
export async function fluxWebsiteOnPasskeyNeeded(
  handler: (held: { need: string; action?: string; message: string }) => Promise<boolean>
): Promise<void> {
  const { CMMT } = await import("../ajax/lib/CMMT");
  CMMT.passkeyHandler = handler;
}

/** "I lost my passkey": resolves alike for every address (FluxTokenBackend.askPasskeyHelp). */
export async function fluxWebsiteAskPasskeyHelp(form: {
  email: string; name?: string; phone?: string; message?: string; passwordToo?: boolean; captchaToken: string;
}): Promise<void> {
  await FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>().askPasskeyHelp(form);
}

export async function fluxWebsiteSignUp(
  email: string,
  password: string,
  token: string,
  additionalInfo: any
) {
  let fma =
    FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSignUpSecurityHandle>();
  let handle: WebsiteSignUpSecurityHandle = new WebsiteSignUpSecurityHandle(
    email,
    await SecurityHandlerBase.generateRsaKeyPairBrowser(),
    token
  );

  //Setup email creation and checks
  fma.securityHandle = handle;
  await fma.signUp();

  const creds = SessionStorage.getSessionCredentials();
  let publicKey = creds.clientEncryptionKey;

  if (!publicKey || publicKey === "" || publicKey === "null") {
    throw "Email already in use, please sign in";
  }

  let shadPassword = SecurityHandlerBase.sha256(password, publicKey);
  handle.password = await SecurityHandlerBase.encryptRsaBrowser(
    publicKey,
    shadPassword
  );
  handle.address = additionalInfo.addressFormControl;
  handle.firstName = additionalInfo.nameFormControl;
  handle.lastName = additionalInfo.lastNameFormControl;
  handle.phoneNumber = additionalInfo.phoneFormControl;
  handle.city = additionalInfo.cityFormControl;
  handle.state = additionalInfo.stateFormControl;
  handle.zipCode = additionalInfo.zipFormControl;
  handle.businessLegalName = additionalInfo.businessNameFormControl;
  handle.walletAddress = additionalInfo.walletAddressFormControl;
  handle.walletType = additionalInfo.walletTypeFormControl;
  handle.defaultCurrency = additionalInfo.currencyFormControl;

  await fma.signUp();
}

export async function fluxWebsiteCookieAuthorization() {
  return AuthCache.getOrCreateAuthenticatedInstance<WebsiteSecurityHandle>(
    async () => {
      return new Promise<FluxTokenBackend<WebsiteSecurityHandle>>(
        async (resolve, reject) => {
          try {
            const creds = SessionStorage.getSessionCredentials();
            
            if (!creds.clientDecryptionKey || !creds.serverEncryptionKey || !creds.clientEncryptionKey) {
              reject(new Error("No valid session credentials found"));
              return;
            }

            let fma =
              FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>();
            
            // Create a new handle with saved auth token loaded
            let handle = new WebsiteSecurityHandle(
              creds.clientEncryptionKey, 
              undefined, 
              {
                publicKey: creds.serverEncryptionKey,
                privateKey: creds.clientDecryptionKey,
              },
              undefined,
              true // Load saved auth token from SessionStorage
            );

            fma.securityHandle = handle;

            await fma.authorizeWebsiteUser();
            fma.isAuthenticated = true;

            resolve(fma);
          } catch (e) {
            // Clear cache on auth failure
            AuthCache.clearCache();
            reject(e);
          }
        }
      );
    }
  );
}

export async function fluxSocketBrowser(
  secHandle: WebsiteSecurityHandle
): Promise<FluxSocketImpl> {
  FluxWebsockets.initializeWebSecHandle(secHandle);
  let fm = await FluxWebsockets.getInstance();
  return fm;
}

export function fluxTokGetter() {
  let fi = FluxTokenBackend.getInstance();
  if (!fi.isAuthenticated)
    throw new Error(
      "no flux connection established, please authenticate by invoking flux with your credentials"
    );

  return fi;
}

export async function getAccountSessionFromOTPL(
  otpl: string
): Promise<CreateSessionResponse> {
  return FluxTokenBackend.exchangeOTPLForSession(otpl);
}

export async function getMerchantPublicKeyFromOTPL(
  otpl: string
): Promise<CreateSessionResponse> {
  return FluxTokenBackend.getMerchantPublicKeyFromOTPL(otpl);
}

// ============================================================================
// EMBEDDED CARD CAPTURE (BROWSER HALF)
//
// A merchant embedding Flux hosted fields on their OWN site saves a card on file
// without charging it. Steps 2 and 4 of the four-call flow — see the block comment
// above `createCardCaptureForm` in Flux.ts for the whole sequence.
//
// Standalone because they are authenticated by the LINK STRING alone and need no
// authenticated Flux instance: the merchant's API keys must never reach a browser.
// Same shape as getAccountSessionFromOTPL / getMerchantPublicKeyFromOTPL above.
//
// BROWSER ONLY. CMMT appends "Web" in the browser and these endpoints exist only
// as `getCardCaptureFormWeb` / `capturePaymentMethodWeb`; from Node the suffix is
// not appended and the call resolves to nothing. That is intentional — the consent
// record (accepted-at, IP, user agent) has to describe whoever ticked the box.
//
// BOTH are listed in the `Functions` object in index.rn.standalone.ts. They are
// useless to a browser if they are not: webpack tree-shakes anything that object
// does not reference straight out of dist_web/lib.js and the call site gets
// `undefined` with no error (prod incident 2026-07-15, setActAsMerchant).
// ============================================================================

/** STEP 2 — the terms text and customer details the embedded form must display. */
export async function getCardCaptureForm(
  paymentLink: string
): Promise<
  import("../ajax/Responses/GetCardCaptureFormResponse").GetCardCaptureFormResult
> {
  return FluxComms.getCardCaptureForm(paymentLink);
}

/** STEP 4 — save the card on file against the customer's recorded acceptance. */
export async function capturePaymentMethod(
  params: import("../ajax/Requests/CapturePaymentMethodRequest").CapturePaymentMethodParams
): Promise<
  import("../ajax/Responses/CapturePaymentMethodResponse").CapturePaymentMethodResult
> {
  return FluxComms.capturePaymentMethod(params);
}

// ============================================================================
// REACT NATIVE FUNCTIONS
// ============================================================================

/**
 * React Native Sign-In Authorization
 *
 * Similar to fluxWebsiteSignInAuthorization but uses ReactNativeSecurityHandle
 * with session management via Expo SecureStore
 *
 * @param email - User email/username
 * @param password - User password (will be hashed)
 * @param token - Optional reCAPTCHA token
 */
export async function fluxReactNativeSignInAuthorization(
  email: string,
  password: string,
  token?: string
): Promise<FluxTokenBackend<ReactNativeSecurityHandle>> {
  return new Promise<FluxTokenBackend<ReactNativeSecurityHandle>>(
    async (resolve, reject) => {
      try {
        let fma =
          FluxTokenBackend.getFluxTokebBackendInstance<ReactNativeSecurityHandle>();

        let publicKey = await fma.getWebsitePublicKey(email);

        password = SecurityHandlerBase.sha256(password, publicKey);

        let handle = new ReactNativeSecurityHandle(
          publicKey,
          password,
          undefined,
          email, // username
          token // optional reCAPTCHA token
        );

        handle.requestType = RequestType.SIGNIN_REQUEST;

        fma.securityHandle = handle;

        console.log("authorizeWebsiteUser", fma.securityHandle);

        let res = await fma.authorizeWebsiteUser();
        fma.isAuthenticated = true;

        resolve(fma);
      } catch (e) {
        reject(e);
      }
    }
  );
}

// 2FA removed for React Native - not needed for simplified mobile flow

/**
 * React Native Session Authorization
 *
 * Attempts to authenticate using existing session token from SecureStore
 * Falls back to sign-in if no valid session
 *
 * @param email - User email/username (needed for public key lookup)
 */
export async function fluxReactNativeSessionAuthorization(
  email: string,
  sessionToken: string
): Promise<FluxTokenBackend<ReactNativeSecurityHandle>> {
  return new Promise<FluxTokenBackend<ReactNativeSecurityHandle>>(
    async (resolve, reject) => {
      try {
        let fma =
          FluxTokenBackend.getFluxTokebBackendInstance<ReactNativeSecurityHandle>();

        // Create handler for data request (with session)
        let handle = new ReactNativeSecurityHandle(
          undefined,
          "", // No password needed for session auth
          sessionToken,
          email
        );

        handle.requestType = RequestType.AUTH_REQUEST;

        fma.securityHandle = handle;

        await fma.authorizeWebsiteUser();

        handle.requestType = RequestType.DATA_REQUEST;

        fma.isAuthenticated = true;

        resolve(fma);
      } catch (e) {
        reject(e);
      }
    }
  );
}

export async function fluxSendConfirmationEmail(email: string, token: string) {
  return new Promise<void>(async (resolve, reject) => {
    try {
      let fma =
        FluxTokenBackend.getFluxTokebBackendInstance<WebsiteSecurityHandle>();
      await fma.sendConfirmationEmail(email, token);
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

export async function fluxConfirmEmailCode(
  email: string,
  code: string,
  token: string
): Promise<FluxComms<UserSecurityHandle>> {
  return new Promise<FluxComms<UserSecurityHandle>>(async (resolve, reject) => {
    try {
      let fma =
        FluxTokenBackend.getFluxTokebBackendInstance<UserSecurityHandle>();
      await fma.confirmEmailCode(email, code, token);
      resolve(fma);
    } catch (e) {
      reject(e);
    }
  });
}

export async function fluxUpdatePaymentMethodSubscription(
  fma: FluxTokenBackend<UserSecurityHandle>,
  subscriptionId: number,
  paymentMethodId: number
) {
  return new Promise<void>(async (resolve, reject) => {
    try {
      await fma.updatePaymentMethodSubscription(
        subscriptionId,
        paymentMethodId
      );
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

export async function fluxCancelSubscription(
  fma: FluxTokenBackend<UserSecurityHandle>,
  subscriptionId: number
) {
  return new Promise<FluxComms<UserSecurityHandle>>(async (resolve, reject) => {
    try {
      await fma.cancelSubscription(subscriptionId);
      resolve(fma);
    } catch (e) {
      reject(e);
    }
  });
}


export async function fluxRemovePaymentMethod(fma: FluxTokenBackend<UserSecurityHandle>, paymentMethodId: string) {
  return new Promise<FluxComms<UserSecurityHandle>>(async (resolve, reject) => {
    try {
      await fma.removePaymentMethod(paymentMethodId);
      resolve(fma);
    } catch (e) {
      reject(e);
    }
  });
}

/** How long the portal sign-out waits for the server before it signs out locally anyway. */
const SIGN_OUT_SERVER_WAIT_MS = 3000;

/**
 * Asks the server to end this browser's portal session (endPortalSession ->
 * endPortalSessionWeb, 2026-12-06, change ticket #127): the server deletes the session the
 * httpOnly cookie names and its reply drops the cookie, so the stored credentials and the cookie
 * stop working at once instead of at the 8-hour expiry.
 *
 * The security handle is built here, synchronously, from the stored credentials, so the request
 * uses them even though fluxWebsiteLogout clears storage right after this returns. Resolves
 * (never rejects) with true when the server confirmed it, false otherwise: nothing stored, no
 * answer within SIGN_OUT_SERVER_WAIT_MS, a server without the endpoint, or any refusal.
 */
function endWebsiteSessionOnServer(): Promise<boolean> {
  try {
    const creds = SessionStorage.getSessionCredentials();
    if (!creds.clientDecryptionKey || !creds.serverEncryptionKey || !creds.clientEncryptionKey
        || !SessionStorage.getAuthToken()) {
      return Promise.resolve(false);
    }
    const handle = new WebsiteSecurityHandle(
      creds.clientEncryptionKey,
      undefined,
      {
        publicKey: creds.serverEncryptionKey,
        privateKey: creds.clientDecryptionKey,
      },
      undefined,
      true // the stored session credential, read now
    );
    const signedOutKey = creds.clientDecryptionKey;
    const call: Promise<boolean> = (async () => {
      try {
        const { CMMT } = await import("../ajax/lib/CMMT");
        const { EndPortalSessionRequest } = await import("../ajax/Requests/EndPortalSessionRequest");
        const { EndPortalSessionResponse } = await import("../ajax/Responses/EndPortalSessionResponse");
        const result = await CMMT.fetch<import("../ajax/Responses/EndPortalSessionResponse").EndPortalSessionResult,
          typeof EndPortalSessionRequest.prototype, typeof EndPortalSessionResponse.prototype>(
          EndPortalSessionRequest, EndPortalSessionResponse, "endPortalSession", "POST", handle
        );
        return !!(result && result.ended);
      } catch (e) {
        return false;
      } finally {
        // Decoding the server's reply saves the credentials it carried back into storage, even
        // when the reply arrives after the wait below. Clear them again whenever it lands, unless
        // a new sign-in has stored its own since.
        if (SessionStorage.getSessionCredentials().clientDecryptionKey === signedOutKey) {
          SessionStorage.clearSession();
        }
      }
    })();
    const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), SIGN_OUT_SERVER_WAIT_MS));
    return Promise.race([call, timeout]);
  } catch (e) {
    return Promise.resolve(false);
  }
}

/**
 * Sign out of the portal.
 *
 * Since 2026-12-06 (change ticket #127) it first asks the server to end the session, then clears
 * the browser: the websocket, the stored credentials and auth token, and the in-memory cache. The
 * browser is cleared at once and whatever the server answers, so a caller that does not wait for
 * the returned promise still signs out locally. A caller that waits (the portal does) gets the
 * server's answer within a few seconds: true when the session was ended there.
 */
export function fluxWebsiteLogout(): Promise<boolean> {
  // Under way before anything local is cleared.
  const ending = endWebsiteSessionOnServer();
  FluxWebsockets.clearInstance();
  SessionStorage.clearSession();
  return ending;
}