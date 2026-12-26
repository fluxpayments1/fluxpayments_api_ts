/*
 * Copyright (c) [Year] [Your Name or Your Company's Name]
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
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

import { SecurityHandler } from "../../ajax/security/SecurityHandler";
import { AjaxRequestHandle } from "./AjaxRequestHandle";
import { RequestBody } from "../../ajax/Requests/RequestBody";
import { ResponseBody } from "../../ajax/Responses/ResponseBody";
import { AxiosRequestConfig, Axios, HttpStatusCode, AxiosHeaders } from "axios";
import cloneDeep from 'lodash/cloneDeep';
import { WebSocket, WebSocketServer } from 'ws'
import * as https from 'https'

import * as env from '../../env.json';
import { IFlux } from "../../lib/IFlux";

export class CMMT {

    /**
     * Extra headers attached to EVERY request (all three transport paths).
     * Used for the partner act-as-merchant header: the portal sets it once and
     * every subsequent call carries it. The backend honors it only for
     * allowlisted partner MACs (WebsiteSecurityHandle.applyPartnerActAs).
     */
    private static globalHeaders: { [name: string]: string } = {};

    /** Set (value) or clear (null/undefined) a header sent on every request. */
    public static setGlobalHeader(name: string, value: string | null | undefined): void {
        if (value === null || value === undefined || value === '') {
            delete CMMT.globalHeaders[name];
        } else {
            CMMT.globalHeaders[name] = value;
        }
    }
    private static readonly BASE_URL: string = env.API_CONNECTION_ENDPOINT_PROD
    private static readonly AI_BASE_URL: string = env.AI_CONNECTION_ENDPOINT_PROD
    private static readonly WEBSOCKET_BASE_URL: string = env.WEBSOCKET_CONNECTION_ENDPOINT_PROD
    private static isBrowser = typeof window !== 'undefined' && typeof window.document !== 'undefined';

    /**
     * The two Flux test sites call the API on the load balancer's release test listeners
     * (change ticket #147): REST on https://api.fluxpayments.com:8443 and the AI chat on
     * https://ai.fluxpayments.com:8444. During a release those reach the waiting new version,
     * outside one the live version. Exact page hostnames only, because the same bundle is
     * served on production. Only the production origins are swapped, so a local build
     * (localhost env.json), Node (no window) and React Native (no window.location) are
     * untouched. The websocket is not moved.
     */
    private static readonly TEST_SITE_HOSTS = ['test-portal.fluxpayments.com', 'test-payments.fluxpayments.com'];
    private static readonly TEST_PORT_ORIGINS: Array<[string, string]> = [
        ['https://api.fluxpayments.com/', 'https://api.fluxpayments.com:8443/'],
        ['https://ai.fluxpayments.com:444/', 'https://ai.fluxpayments.com:8444/'],
    ];

    /** True only on test-portal.fluxpayments.com and test-payments.fluxpayments.com. */
    public static onTestSite(): boolean {
        try {
            return typeof window !== 'undefined'
                && typeof window.location !== 'undefined' && window.location !== null
                && CMMT.TEST_SITE_HOSTS.indexOf(window.location.hostname) !== -1;
        } catch {
            return false;
        }
    }

    private static releaseTestBase(base: string): string {
        if (!CMMT.onTestSite()) return base;
        for (const [prod, test] of CMMT.TEST_PORT_ORIGINS) {
            if (base.indexOf(prod) === 0) return test + base.substring(prod.length);
        }
        return base;
    }

    private static getPath(arg): string {

        if (window && (window as any).isReactNative) {
            return CMMT.BASE_URL.concat(arg).concat("ReactNative");
        }


        return CMMT.releaseTestBase(CMMT.BASE_URL).concat(arg).concat(this.isBrowser ? "Web" : "");
    }

    private static getAIPath(arg): string {
        // AI endpoints don't use the "Web" suffix
        return CMMT.releaseTestBase(CMMT.AI_BASE_URL).concat(arg);
    }

    public static async sendWsCommMessage<U extends RequestBody, V extends ResponseBody>(
        ws: WebSocket,
        req: new () => U,
        res: new () => V,
        secHandle: SecurityHandler,
        ...args: any
    ): Promise<any> {

        args = cloneDeep(args);
        let messageIdentifier = Math.floor(Math.random() * Math.pow(2, 53));
        let arh = new AjaxRequestHandle(req, res, secHandle);
        arh.request.loadClientData(...args, messageIdentifier);
        let reqStr = await arh.securityHandler.encodeRequest(arh.request.getRequestAsString());

        if (typeof window !== 'undefined') {
            ws.send(reqStr);
            return new Promise<any>((resolve, reject) => {
                const messageHandler = async (stream: any) => {
                    let jsonStream = JSON.parse(stream.data.toString());
                    if (jsonStream.messageIdentifier === messageIdentifier) {
                        let decResponse = await arh.securityHandler.decodeResponse(stream.data.toString());
                        ws.removeEventListener('message', messageHandler);

                        resolve(arh.response.setResponseJSON(decResponse).getClientReturnValue());
                    }
                };
                ws.addEventListener('message', messageHandler);
            });
        } else {
            return new Promise<any>((resolve, reject) => {
                // Send the message over WebSocket
    
    
                // Message event handler
                const messageHandler = async (stream: any) => {
                    let jsonStream = JSON.parse(stream.toString());
                    if (jsonStream.messageIdentifier === messageIdentifier) {
                        let decResponse = await arh.securityHandler.decodeResponse(stream.toString());
                        resolve(arh.response.setResponseJSON(decResponse).getClientReturnValue());
                        ws.off('message', messageHandler);
                    }
                };
                // Attach the message event handler
                ws.on('message', messageHandler);
    
    
                ws.send(reqStr, (err) => {
                    if (err) reject(new Error(err.message)); // If error during sending, reject the promise
                });
    
            });
        }
    }

    /**
     * The AWS WAF browser token (change ticket fluxpayments1/flux_container#248) for the browser-only
     * calls (/api/post/...Web, the websocket handshake). The page's waf-token.js loads AWS's token
     * script and offers window.fluxWafToken.get(). Outside a browser, or on a page without the loader,
     * there is no token and nothing changes. Never throws.
     */
    public static async wafTokenHeader(): Promise<{ [name: string]: string }> {
        const w = CMMT.wafLoader();
        if (!w) return {};
        try {
            const token = await w.get();
            return typeof token === 'string' && token ? { 'x-aws-waf-token': token } : {};
        } catch {
            return {};
        }
    }

    /** The page's waf-token.js (window.fluxWafToken), or null outside a browser or on a page without it. */
    private static wafLoader(): any {
        if (!CMMT.isBrowser) return null;
        try {
            const w: any = (window as any).fluxWafToken;
            return w && typeof w.get === 'function' ? w : null;
        } catch {
            return null;
        }
    }

    /**
     * One browser-only call with the AWS WAF token (#248) and, when the firewall refuses the token (a 403
     * with x-flux-waf: token), a brand-new token and exactly one more try (change ticket
     * fluxpayments1/flux_container#297). `send(waf)` makes the call with the token header in `waf` ({}
     * without one) and resolves to its response. An error is passed back untried, so a call that may
     * have reached Flux is never sent twice. A page with an older loader (no send) gets the header only;
     * outside a browser, or on a page without the loader, the call goes out once with no header.
     */
    public static async wafSend<R>(send: (waf: { [name: string]: string }) => Promise<R>): Promise<R> {
        const w = CMMT.wafLoader();
        if (w && typeof w.send === 'function') return w.send(send);
        return send(await CMMT.wafTokenHeader());
    }

    public static async initializeBrowserWebsocketConnection(url, hdrs: object) : Promise<any> {
        // A websocket cannot send headers: the token reaches ws.fluxpayments.com as the
        // aws-waf-token cookie on .fluxpayments.com, which AWS's script writes once it has a token.
        // Wait for it (at most 10 s, and only while the first token is fetched or renewed) before the handshake.
        await CMMT.wafTokenHeader();
        try {
            return await CMMT.openBrowserSocket(url, hdrs);
        } catch (e) {
            // Change ticket #297: a handshake the firewall refused (an expired token cookie) fails before it
            // opens, and the browser does not say why. A handshake changes nothing, so with the loader on the
            // page: a brand-new token (and cookie), then exactly one more try. Without it, fail as before.
            const w = CMMT.wafLoader();
            if (!w || typeof w.refresh !== 'function') throw e;
            try {
                await w.refresh();
            } catch {
                // fails open: try again with whatever cookie the page has
            }
            return CMMT.openBrowserSocket(url, hdrs);
        }
    }

    /** Opens the browser websocket and sends its login message; rejects when it fails before opening. */
    private static openBrowserSocket(url, hdrs: object): Promise<any> {
        return new Promise((resolve, reject) => {
            try {
                const wsUrl = `${CMMT.WEBSOCKET_BASE_URL}${url}`;
                const ws = new window.WebSocket(wsUrl);
                
                ws.onopen = () => {
                    ws.send(JSON.stringify(hdrs))
                    resolve(ws);
                }

                ws.onerror = e => {
                    reject(e)
                }

    
                
            } catch (e) {
                console.log("caught", e)
                reject(e)
            }
            
        })
    }

    public static async initializeWebSocketConnection<U extends RequestBody, V extends ResponseBody>(
        url: string,
        secHandle: SecurityHandler
    ): Promise<any> {
        const arh = new AjaxRequestHandle(undefined, undefined, secHandle);
        arh.path = url;
        const hdrs = await arh.securityHandler.createHeaders(true);
        //encode the request
        // The global headers ride the websocket's auth message too, same order as
        // the HTTP paths (security headers first, globals after). The one global is
        // X-Act-As-Merchant: without it the server files an admin's connection under
        // the admin's OWN merchant, and that merchant's live events land on whatever
        // merchant the admin is viewing.
        const headersObject = { ...Object.fromEntries(hdrs.entries()), ...CMMT.globalHeaders };

        if (typeof window !== 'undefined') {
            return await CMMT.initializeBrowserWebsocketConnection(url, headersObject);
        }

        let obj;
        if (env.MODE === "DEV") {
            const agent = new https.Agent({
                rejectUnauthorized: false
            });
            obj = { headers: headersObject, agent:agent }
        } else {
            obj = { headers: headersObject }
        }

        const ws: WebSocket = new WebSocket(
            `${CMMT.WEBSOCKET_BASE_URL}${url}`,
            obj
        );

        return new Promise((resolve, reject) => {
            const onOpenHandler = (stream: any) => {
                ws.off('open', onOpenHandler);  // remove listener after it's used
                resolve(ws);
            };

            const onErrorHandler = (err: Error) => {
                console.log(err)
                if (ws.readyState === WebSocket.CONNECTING) {
                    ws.off('error', onErrorHandler);  // remove listener
                    ws.close()
                    reject(new Error('WebSocket failed to open: ' + err.message));
                }
            };

            const onCloseHandler = () => {
                ws.off('close', onCloseHandler);  // remove listener
                ws.close();
            };

            ws.on('open', onOpenHandler);
            ws.on('error', onErrorHandler);
            ws.on('close', onCloseHandler);
        });
    }


    /**
     * Asked when the server holds a request back for a passkey (change ticket
     * fluxpayments1/flux_container#359): a 412 whose body names what it needs. The portal sets it
     * (fluxWebsiteOnPasskeyNeeded) and resolves true once the person confirmed; then the request goes
     * out once more. The server refuses before it does anything, so nothing happens twice.
     */
    public static passkeyHandler: ((held: { need: string; action?: string; message: string }) => Promise<boolean>) | null = null;

    private static async askingForPasskey<R>(call: () => Promise<R>): Promise<R> {
        try {
            return await call();
        } catch (e: any) {
            if (!e?.passkey || !CMMT.passkeyHandler) throw e;
            if (!(await CMMT.passkeyHandler({ need: e.passkey, action: e.action, message: e.message }))) throw e;
            return call();
        }
    }

    /**
     * The error of a refused call. It keeps the HTTP status so a page can branch on it (e.g. 410 =
     * expired payment link) instead of on the message text, and of a request held back for a
     * passkey the sentence for the person instead of the JSON around it.
     */
    private static refusal(response: any): any {
        const err: any = new Error(response.data);
        err.status = response.status;
        if (response.status === 412) {
            try {
                const held = JSON.parse(response.data);
                if (held && typeof held.passkey === 'string') {
                    err.message = held.message || 'Confirm with your passkey to continue.';
                    err.passkey = held.passkey;
                    err.action = held.action;
                }
            } catch {
                // some other 412: as it came
            }
        }
        return err;
    }

    public static fetch<T, U extends RequestBody, V extends ResponseBody>(
        req: new () => U,
        res: new () => V,
        url: string,
        mtd: string,
        secHandle: SecurityHandler,
        ...arg: any
    ): Promise<T> {
        arg = cloneDeep(arg);
        return CMMT.askingForPasskey(() => CMMT.fetchOnce<T, U, V>(req, res, url, mtd, secHandle, ...cloneDeep(arg)));
    }

    private static fetchOnce<T, U extends RequestBody, V extends ResponseBody>(
        req: new () => U,
        res: new () => V,
        url: string,
        mtd: string,
        secHandle: SecurityHandler,
        ...arg: any
    ): Promise<T> {
        return new Promise<T>(async (resolve, reject) => {
            try {
                let arh = new AjaxRequestHandle(req, res, secHandle);
                arh.request.loadClientData(...arg);
                arh.method = mtd;
                arh.path = url;


                let hdrs = await arh.securityHandler.createHeaders();
                let config: AxiosRequestConfig<string> = {
                    url: CMMT.getPath(arh.path),

                    method: arh.method,
                    withCredentials: true,
                    headers: {
                        ...Object.fromEntries(hdrs.entries()),
                        ...CMMT.globalHeaders,
                        'Content-Type': 'application/json',
                    },
                    data: await arh.securityHandler.encodeRequest(arh.request.getRequestAsString(), hdrs),
                    httpsAgent: new https.Agent({
                        rejectUnauthorized: false
                    }),
                    timeout: 150000
                };

                let axios = new Axios(config)

                // The browser token (#248), and one more try if the firewall refuses it (#297).
                let axiosResponse = await CMMT.wafSend((waf) =>
                    axios.request<string, any>({ ...config, headers: { ...(config.headers as any), ...waf } }));


                if (axiosResponse.status === 200) {
                    let decodedResponse = await arh.securityHandler.decodeResponse(axiosResponse.data as string, axiosResponse.headers);
                    let retVal = arh.response.setResponseJSON(decodedResponse);
                    resolve(retVal.getClientReturnValue());
                } else {
                    throw CMMT.refusal(axiosResponse);
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    public static fetchGeneric<U extends RequestBody, V extends ResponseBody, W extends IFlux>(
        req: new () => U,
        res: new (t?: any) => V,
        type: new (fbo?: any) => W,
        url: string,
        mtd: string,
        secHandle: SecurityHandler,
        ...arg: any
    ): Promise<W[]> {
        arg = cloneDeep(arg);
        return CMMT.askingForPasskey(() => CMMT.fetchGenericOnce<U, V, W>(req, res, type, url, mtd, secHandle, ...cloneDeep(arg)));
    }

    private static fetchGenericOnce<U extends RequestBody, V extends ResponseBody, W extends IFlux>(
        req: new () => U,
        res: new (t?: any) => V,
        type: new (fbo?: any) => W,
        url: string,
        mtd: string,
        secHandle: SecurityHandler,
        ...arg: any
    ): Promise<W[]> {
        return new Promise<W[]>(async (resolve, reject) => {
            try {
                let arh = new AjaxRequestHandle(req, res, secHandle, type);
                arh.request.loadClientData(...arg);
                arh.method = mtd;
                arh.path = url;

                let hdrs = await arh.securityHandler.createHeaders();



                let config: AxiosRequestConfig<string> = {
                    url: CMMT.getPath(arh.path),
                    method: arh.method,
                    withCredentials: true,
                    headers: {
                        ...Object.fromEntries(hdrs.entries()),
                        ...CMMT.globalHeaders,
                        'Content-Type': 'application/json',
                    },
                    data: await arh.securityHandler.encodeRequest(arh.request.getRequestAsString(), hdrs),
                    httpsAgent: new https.Agent({
                        rejectUnauthorized: false
                    }),
                    timeout: 150000
                };

                let axios = new Axios(config)

                // The browser token (#248), and one more try if the firewall refuses it (#297).
                let axiosResponse = await CMMT.wafSend((waf) =>
                    axios.request<string, any>({ ...config, headers: { ...(config.headers as any), ...waf } }));



                if (axiosResponse.status === 200) {
                    let decodedResponse = await arh.securityHandler.decodeResponse(axiosResponse.data as string, axiosResponse.headers);
                    let retVal = arh.response.setResponseJSON(decodedResponse);
                    resolve(retVal.getClientReturnValue());
                } else {
                    throw CMMT.refusal(axiosResponse);
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    public static async fetchStreaming<U extends RequestBody, V extends ResponseBody>(
        req: new () => U,
        res: new () => V,
        url: string,
        mtd: string,
        secHandle: SecurityHandler,
        onChunk: (chunk: any, done: boolean) => void,
        ...arg: any
    ): Promise<void> {
        arg = cloneDeep(arg);

        try {
            let arh = new AjaxRequestHandle(req, res, secHandle);
            arh.request.loadClientData(...arg);
            arh.method = mtd;
            arh.path = url;

            let hdrs = await arh.securityHandler.createHeaders();
            const requestData = await arh.securityHandler.encodeRequest(arh.request.getRequestAsString(), hdrs);

            // Use native fetch API for streaming support
            const fetchOptions: RequestInit = {
                method: arh.method,
                credentials: 'include',
                headers: {
                    ...Object.fromEntries(hdrs.entries()),
                        ...CMMT.globalHeaders,
                        ...(await CMMT.wafTokenHeader()),
                    'Content-Type': 'application/json',
                },
                body: requestData
            };

            const response = await fetch(CMMT.releaseTestBase(env.AI_CONNECTION_ENDPOINT_PROD) + arh.path, fetchOptions);

            if (!response.ok) {
                // A refused stream carries its reason in the body: the AI gate answers 403
                // with {"error":"<a sentence written for the person>"} (admin-only, or a
                // login that belongs to several businesses). Throwing the bare status line
                // left the chat showing a generic failure for a refusal the server had
                // explained. `status` stays on the error so the portal's 401 interceptor
                // still recognises an expired session; `userFacing` marks a message that
                // is safe to show as-is.
                let serverMessage: string | null = null;
                try {
                    const text = await response.text();
                    const parsed = JSON.parse(text);
                    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
                        serverMessage = parsed.error.trim();
                    }
                } catch (e) {
                    // not JSON, or unreadable - the status line below is all we have
                }
                const err: any = new Error(serverMessage ?? `HTTP error! status: ${response.status}`);
                err.status = response.status;
                err.userFacing = serverMessage != null;
                throw err;
            }


            // Get the response headers for decryption
            const responseHeaders: Record<string, string> = {};
            response.headers.forEach((value, key) => {
                responseHeaders[key] = value;
            });


            // Process the streaming response
            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            if (!reader) {
                throw new Error('Response body is not readable');
            }

            while (true) {
                const { done, value } = await reader.read();

                if (done) {
                    // Process any remaining data in buffer
                    if (buffer.trim()) {
                        await this.processAndEmitChunk(buffer, arh, res, responseHeaders, onChunk);
                    }
                    break;
                }


                // Decode the chunk and add to buffer
                buffer += decoder.decode(value, { stream: true });

                // Process complete messages (delimited by \n)
                let newlineIndex;
                while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
                    let chunk = buffer.substring(0, newlineIndex).trim();
                    buffer = buffer.substring(newlineIndex + 1);

                    // Only process non-empty chunks that look like JSON
                    if (chunk && chunk.startsWith('data:{')) {
                        await this.processAndEmitChunk(chunk.substring(5), arh, res, responseHeaders, onChunk);
                    }
                }
            }
        } catch (error) {
            console.error('Streaming error:', error);
            throw error;
        }
    }

    private static async processAndEmitChunk<U extends RequestBody, V extends ResponseBody>(
        encryptedChunk: string,
        arh: AjaxRequestHandle<U, V, SecurityHandler>,
        resConstructor: new () => V,
        responseHeaders: Record<string, string>,
        onChunk: (chunk: any, done: boolean) => void
    ): Promise<void> {
        try {
            //turn responseHeaders to map (case-insensitive)
            const responseHeadersMap: AxiosHeaders = new AxiosHeaders();
            for (const [key, value] of Object.entries(responseHeaders)) {
                responseHeadersMap.set(key, value);
            }

            // Decrypt the chunk immediately
            const decodedResponse = await arh.securityHandler.decodeResponse(encryptedChunk, responseHeadersMap);
            
            // Parse the decrypted response and create a response object
            const responseObj = new resConstructor();
            responseObj.setResponseJSON(decodedResponse);
            // Get the client return value and pass it to the callback
            const clientValue = responseObj.getClientReturnValue();
            onChunk(clientValue, false);
        } catch (error) {
            console.error('Error processing chunk:', error);
            // Continue processing other chunks even if one fails
        }
    }




}

