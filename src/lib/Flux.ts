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
import { CreateSessionRequest } from "../ajax/Requests/CreateSessionRequest";
import { GenericCreatorRequest } from "../ajax/Requests/GenericCreatorRequest";
import { GenericGetterRequest } from "../ajax/Requests/GenericGetterRequest";
import { GenericDeleterRequest } from "../ajax/Requests/GenericDeleterRequest";
import { GenericGetByIdRequest } from "../ajax/Requests/GenericGetByIdRequest";
import { GenericUpdaterRequest } from "../ajax/Requests/GenericUpdaterRequest";
import { FullTextSearchRequestBody } from "../ajax/Requests/FullTextSearchRequestBody";
import { DashboardTotalsRequestBody } from "../ajax/Requests/DashboardTotalsRequestBody";
import { DashboardTotalsResponseBody } from "../ajax/Responses/DashboardTotalsResponseBody";
import { ChngProdInvCntRequest } from "../ajax/Requests/ChngProdInvCntRequest";
// Type-only: the request class itself is dynamically imported inside
// downloadInvoiceWeb, so this adds nothing to the bundle.
import type { DownloadDocumentType } from "../ajax/Requests/DownloadInvoiceWebRequest";

import { GenAuthReq } from "../ajax/Requests/GenAuthReq";
import { GenAuthRes, CreateSessionResponse, GenericCreatorResponse, GenericGetterResponse, GenericDeleterResponse, GenericUpdaterResponse, UpdateProductResponse, GetMetadataResponse } from "../ajax/Responses";
import { CMMT } from "../ajax/lib";
import { MerchantEndpointsSecurityHandle, GenAuthDataSecurityHandle, SecurityHandler, SessionStorage } from "../ajax/security";
import { FluxIdentifier, Product } from "../flux_types";
import { GetMetadataRequest } from "../ajax/Requests/GetMetadataRequest";
import { IFlux } from "../lib/IFlux";
import { IBaseQuery } from "../flux_types/IBaseQuery";



export class FluxComms<A extends SecurityHandler> {
    protected _isAuthenticated: boolean = false;
    protected _securityHandle: A;
    protected static fb: FluxComms<any>;
    public constructor() {

    }

    public static getInstance<T extends SecurityHandler>(): FluxComms<T> {
        if (FluxComms.fb) {
            return FluxComms.fb;
        }
        FluxComms.fb = new FluxComms<T>();
        return FluxComms.fb
    }

    get isAuthenticated(): boolean {
        return this._isAuthenticated;
    }

    set isAuthenticated(b: boolean) {
        this._isAuthenticated = b;
    }

    get securityHandle(): A {
        return this._securityHandle;
    }

    set securityHandle(securityHandle: A) {
        this._securityHandle = securityHandle;
    }

    public async getGeneralAuthorizationAccess(customerPublicKey: string): Promise<string> {
        return CMMT.fetch<string, GenAuthReq, GenAuthRes>(
            GenAuthReq,
            GenAuthRes,
            "getGeneralAuthorization",
            "POST",
            new GenAuthDataSecurityHandle(),
            customerPublicKey
        );
    }

    /**
     * Creates a Session with an account id
     * 
     * 
     * @param accoundId The account id used to create a session
     * @returns a session id
     */
    public async createSession(id: FluxIdentifier): Promise<string> {
        if (!(this._securityHandle instanceof MerchantEndpointsSecurityHandle))
            throw new Error("sessions must be created server side")
        return CMMT.fetch<string, CreateSessionRequest, CreateSessionResponse>(
            CreateSessionRequest,
            CreateSessionResponse,
            "createSession",
            "POST",
            this._securityHandle,
            id
        );
    }

    public static async exchangeOTPLForSession(otpl: string): Promise<CreateSessionResponse> {
        return CMMT.fetch<CreateSessionResponse, CreateSessionRequest, CreateSessionResponse>(
            CreateSessionRequest,
            CreateSessionResponse,
            "exchangeOTPLForSession",
            "POST",
            new GenAuthDataSecurityHandle(),
            undefined,
            otpl
        );
    }


    public static async getMerchantPublicKeyFromOTPL(otpl: string): Promise<CreateSessionResponse> {
        return CMMT.fetch<CreateSessionResponse, CreateSessionRequest, CreateSessionResponse>(
            CreateSessionRequest,
            CreateSessionResponse,
            "exchangeOTPLForCustomerPublicKey",
            "POST",
            new GenAuthDataSecurityHandle(),
            undefined,
            otpl
        );
    }

    async validatePaymentMethod<T extends IFlux>(
        ob: T,
        secHandle?: SecurityHandler
    ) : Promise<FluxIdentifier[]> {
        return CMMT.fetch<FluxIdentifier[], GenericCreatorRequest, GenericCreatorResponse>(
            GenericCreatorRequest,
            GenericCreatorResponse,
            `validatePaymentMethod`,
            "POST",
            secHandle || this._securityHandle,
            ob
        );
    }

    async validateAndCreatePaymentMethod<T extends IFlux>(
        ob: T,
        secHandle?: SecurityHandler
    ) : Promise<FluxIdentifier[]> {
        return CMMT.fetch<FluxIdentifier[], GenericCreatorRequest, GenericCreatorResponse>(
            GenericCreatorRequest,
            GenericCreatorResponse,
            `validateAndCreatePaymentMethod`,
            "POST",
            secHandle || this._securityHandle,
            ob
        );
    }

    async createObjectGeneric<T extends IFlux>(
        ob: T | T[],
        secHandle? : SecurityHandler
    ): Promise<FluxIdentifier[]> {
        let obName
        if (Array.isArray(ob)) obName = ob[0].obName
        else obName = ob.obName

        // Clone security handle for request isolation
        const handleToUse = secHandle || this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;

        return CMMT.fetch<FluxIdentifier[], GenericCreatorRequest, GenericCreatorResponse>(
            GenericCreatorRequest,
            GenericCreatorResponse,
            `create${obName}`,
            "POST",
            isolatedHandle,
            ob
        );
    }

    async createObjectGenericSafe<T extends IFlux>(
        ob: T | T[],
        secHandle?: SecurityHandler
    ): Promise<T[]> {
        let obName
        let obType
        if (Array.isArray(ob)) {
            obName = ob[0].obName
            obType = ob[0].obType
        }
        else {
            obName = ob.obName
            obType = ob.obType
        }

        // Clone security handle for request isolation
        const handleToUse = secHandle || this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;

        return CMMT.fetchGeneric<GenericCreatorRequest, GenericGetterResponse<T>, T>(
            GenericCreatorRequest,
            GenericGetterResponse<T>,
            obType,
            `create${obName}InstanceSafe`,
            "POST",
            isolatedHandle,
            ob
        );
    }


    public async getObjects<T extends IFlux, U extends IBaseQuery<T>>(
        query: U,
        secHandle?: SecurityHandler
    ): Promise<T[]> {
        let obType = query.attachedObject
        let name = new obType().obName

        if ((query as any).accountSession) {
            name += "SensitiveData"
        }

        // Clone security handle for request isolation (parallel requests support)
        const handleToUse = secHandle || this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;

        return CMMT.fetchGeneric<GenericGetterRequest<T, U>, GenericGetterResponse<T>, T>(
            GenericGetterRequest<T, U>,
            GenericGetterResponse<T>,
            obType,
            `get${name}`,
            "POST",
            isolatedHandle,
            query
        );
    }

    public async getDashboardTotals(): Promise<any> {
        const handleToUse = this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;

        return CMMT.fetch<any, DashboardTotalsRequestBody, DashboardTotalsResponseBody>(
            DashboardTotalsRequestBody,
            DashboardTotalsResponseBody,
            "getDashboardTotals",
            "POST",
            isolatedHandle
        );
    }

    public async fulltextSearch<T extends IFlux>(
        entityType: new (o?: any) => T,
        params: {
            searchTerm: string;
            objectType: string;
            lookupPage?: string;
            pageNumber?: number;
            itemsPerPage?: number;
            subType?: string;
        }
    ): Promise<T[]> {
        const handleToUse = this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;

        return CMMT.fetchGeneric<FullTextSearchRequestBody, GenericGetterResponse<T>, T>(
            FullTextSearchRequestBody,
            GenericGetterResponse<T>,
            entityType,
            "fulltextSearch",
            "POST",
            isolatedHandle,
            params
        );
    }

    public async deleteObjects<T extends IFlux>(
        ids: FluxIdentifier | FluxIdentifier[],
        obType: new (o?: any) => T,
        secHandle?: SecurityHandler
    ): Promise<FluxIdentifier[]> {
        let obName = new obType().obName
        
        // Clone security handle for request isolation
        const handleToUse = secHandle || this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;
        
        return CMMT.fetch<FluxIdentifier[], GenericDeleterRequest, GenericDeleterResponse>(
            GenericDeleterRequest,
            GenericDeleterResponse,
            `delete${obName}`,
            "POST",
            isolatedHandle,
            ids
        );
    }

    public async getObjectsById<T extends IFlux>(
        fi: FluxIdentifier | FluxIdentifier[],
        obType: new (o?: any) => T
    ): Promise<T[]> {
        let obName = new obType().obName
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetchGeneric<GenericGetByIdRequest, GenericGetterResponse<T>, T>(
            GenericGetByIdRequest,
            GenericGetterResponse<T>,
            obType,
            `get${obName}ById`,
            "POST",
            isolatedHandle,
            fi
        )
    }

    public async getLinkedObjectsById<T extends IFlux, U extends IFlux>(
        fi: FluxIdentifier | FluxIdentifier[],
        obType: new (o?: any) => T,
        obType2: new (o?: any) => U
    ): Promise<U[]> {
        let obName = new obType().obName
        let obName2 = new obType2().obName
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetchGeneric<GenericGetByIdRequest, GenericGetterResponse<U>, U>(
            GenericGetByIdRequest,
            GenericGetterResponse<U>,
            obType2,
            `get${obName.concat(obName2)}ById`,
            "POST",
            isolatedHandle,
            fi
        )
    }


    public async updateObjects<T extends IFlux>(
        ob: T | T[],
        securityHandle?: SecurityHandler
    ): Promise<T[]> {
        let obType
        let obName
        if (Array.isArray(ob)) {
            obName = ob[0].obName
            obType = ob[0].obType
        }
        else {
            obName = ob.obName
            obType = ob.obType
        }
        
        // Clone security handle for request isolation
        const handleToUse = securityHandle || this._securityHandle;
        const isolatedHandle = (handleToUse as any).clone ? (handleToUse as any).clone() : handleToUse;
        
        return CMMT.fetchGeneric<GenericUpdaterRequest<T>, GenericUpdaterResponse<T>, T>(
            GenericUpdaterRequest<T>,
            GenericUpdaterResponse<T>,
            obType,
            `update${obName}`,
            "POST",
            isolatedHandle,
            ob
        );
    }

    public async getMetadata(metadataNames: string[]) {
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<string[], GetMetadataRequest, GetMetadataResponse>(
            GetMetadataRequest,
            GetMetadataResponse,
            "getMetadata",
            "POST",
            isolatedHandle,
            metadataNames
        )
    }

    public async updateProductQuantity(multiplier: number, quantity: number, fi: FluxIdentifier): Promise<Product[]> {
        if (!(this._securityHandle instanceof MerchantEndpointsSecurityHandle))
            throw new Error("inventory must be changed server side")
        return CMMT.fetch<Product[], ChngProdInvCntRequest, UpdateProductResponse>(
            ChngProdInvCntRequest,
            UpdateProductResponse,
            "updateProductQuantity",
            "POST",
            this._securityHandle,
            multiplier,
            quantity,
            fi
        )
    }

    public async sendChatStreamingMessage(
        message: string,
        onChunk: (chunk: { content: string; done: boolean; conversationId?: number; title?: string; statusMessage?: string; toolName?: string; toolDetail?: string; toolOutput?: string; toolStatus?: string; interrupted?: boolean; messageId?: number; todoList?: string; pendingApproval?: boolean; previewData?: string; clarifyOptions?: string; clarifyQuestions?: string }) => void,
        conversationId?: number,
        isSupportTicket?: boolean
    ): Promise<void> {
        const { ChatRequest } = await import('../ajax/Requests/ChatRequest');
        const { ChatResponse } = await import('../ajax/Responses/ChatResponse');
        
        return CMMT.fetchStreaming(
            ChatRequest,
            ChatResponse,
            "chat",
            "POST",
            this._securityHandle,
            onChunk,
            message,
            conversationId,
            isSupportTicket
        );
    }

    /**
     * Resend transaction confirmation email with PDF attachments
     * @param transactionId The ID of the transaction to resend email for
     * @param recipientType "MERCHANT" or "CUSTOMER" - who should receive the email
     */
    public async resendTransactionEmail(transactionId: number, recipientType: "MERCHANT" | "CUSTOMER"): Promise<{ message: string }> {
        const { ResendTransactionEmailRequest } = await import('../ajax/Requests/ResendTransactionEmailRequest');
        const { ResendTransactionEmailResponse } = await import('../ajax/Responses/ResendTransactionEmailResponse');
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ message: string }, typeof ResendTransactionEmailRequest.prototype, typeof ResendTransactionEmailResponse.prototype>(
            ResendTransactionEmailRequest,
            ResendTransactionEmailResponse,
            "resendTransactionEmail",
            "POST",
            isolatedHandle,
            transactionId,
            recipientType
        );
    }

    /**
     * Resend payment request email for an unpaid payment link
     * @param paymentLinkId The ID of the payment link
     */
    public async resendPaymentRequest(paymentLinkId: number): Promise<{ message: string }> {
        const { ResendPaymentRequestRequest } = await import("../ajax/Requests/ResendPaymentRequestRequest");
        const { ResendPaymentRequestResponse } = await import("../ajax/Responses/ResendPaymentRequestResponse");
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ message: string }, typeof ResendPaymentRequestRequest.prototype, typeof ResendPaymentRequestResponse.prototype>(
            ResendPaymentRequestRequest,
            ResendPaymentRequestResponse,
            "resendPaymentRequest",
            "POST",
            isolatedHandle,
            paymentLinkId
        );
    }

    /**
     * Generate a rollup report across a date range.
     * @param startDate Start date in YYYY-MM-DD format
     * @param endDate End date in YYYY-MM-DD format
     */
    public async generateRollupReport(startDate: string, endDate: string): Promise<{ message: string }> {
        const { RollupReportRequest } = await import("../ajax/Requests/RollupReportRequest");
        const { RollupReportResponse } = await import("../ajax/Responses/RollupReportResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ message: string }, typeof RollupReportRequest.prototype, typeof RollupReportResponse.prototype>(
            RollupReportRequest,
            RollupReportResponse,
            "generateRollupReportWeb",
            "POST",
            isolatedHandle,
            startDate,
            endDate
        );
    }

    /**
     * Save an AI chat response as a branded PDF report.
     * Creates a DailyReport record with type AI_GENERATED.
     */
    public async writeReport(conversationId: number): Promise<{ message: string }> {
        const { WriteReportRequest } = await import("../ajax/Requests/WriteReportRequest");
        const { WriteReportResponse } = await import("../ajax/Responses/WriteReportResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ message: string }, typeof WriteReportRequest.prototype, typeof WriteReportResponse.prototype>(
            WriteReportRequest,
            WriteReportResponse,
            "writeReport",
            "POST",
            isolatedHandle,
            conversationId
        );
    }

    /**
     * Get the latest AI-generated weekly and monthly insights for the merchant dashboard.
     */
    public async getLatestInsights(): Promise<import("../ajax/Responses/GetLatestInsightsResponse").InsightsResult> {
        const { GetLatestInsightsRequest } = await import("../ajax/Requests/GetLatestInsightsRequest");
        const { GetLatestInsightsResponse } = await import("../ajax/Responses/GetLatestInsightsResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<import("../ajax/Responses/GetLatestInsightsResponse").InsightsResult, typeof GetLatestInsightsRequest.prototype, typeof GetLatestInsightsResponse.prototype>(
            GetLatestInsightsRequest,
            GetLatestInsightsResponse,
            "getLatestInsights",
            "POST",
            isolatedHandle
        );
    }

    // ────────────────────────────────────────────────────────────────
    // Forth Pay integration
    // ────────────────────────────────────────────────────────────────

    /** Connect or re-connect Forth Pay for this merchant. Verifies the supplied client_id / secret by exchanging them for an access token, then stores them encrypted. */
    public async connectForth(forthClientId: string, forthClientSecret: string, opts?: {
        label?: string;
        notificationEmail?: string;
        notificationEmails?: string;
        discoveryListId?: number;
        autoChargeEnabled?: boolean;
    }) {
        const { ConnectForthRequest } = await import("../ajax/Requests/ConnectForthRequest");
        const { ConnectForthResponse } = await import("../ajax/Responses/ConnectForthResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<{ credentials: any }, typeof ConnectForthRequest.prototype, typeof ConnectForthResponse.prototype>(
            ConnectForthRequest, ConnectForthResponse, "connectForth", "POST", isolatedHandle,
            forthClientId, forthClientSecret, opts
        );
    }

    /** Disconnect Forth Pay — clears credentials, stops polling. Mappings and history are preserved. */
    public async disconnectForth() {
        const { ForthMappingActionRequest } = await import("../ajax/Requests/ForthMappingActionRequest");
        const { ForthGenericResponse } = await import("../ajax/Responses/ForthGenericResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<{ status: number; errorMsg?: string }, typeof ForthMappingActionRequest.prototype, typeof ForthGenericResponse.prototype>(
            ForthMappingActionRequest, ForthGenericResponse, "disconnectForth", "POST", isolatedHandle
        );
    }

    public async getPartnerDashboard(range?: string, probe?: boolean): Promise<import("../ajax/Responses/GetPartnerDashboardResponse").PartnerDashboardResult> {
        const { GetPartnerDashboardRequest } = await import("../ajax/Requests/GetPartnerDashboardRequest");
        const { GetPartnerDashboardResponse } = await import("../ajax/Responses/GetPartnerDashboardResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetPartnerDashboardResponse").PartnerDashboardResult, typeof GetPartnerDashboardRequest.prototype, typeof GetPartnerDashboardResponse.prototype>(
            GetPartnerDashboardRequest, GetPartnerDashboardResponse, "getPartnerDashboard", "POST", isolatedHandle,
            range, probe
        );
    }

    /**
     * Chargeback-evidence coverage: how much of this merchant's card/ACH volume
     * actually has a sealed evidence packet behind it, plus open-dispute counts.
     *
     * No parameters by design — scope is taken from the session, never the body.
     * The `merchant` block is always the act-as-resolved merchant; `crossMerchant`
     * and `merchants` are filled only for a caller the server's PartnerAccessGate
     * allows (null / empty otherwise, so a plain merchant renders nothing).
     *
     * GOTCHA: the portal runs the PREBUILT dist_web/lib.js, so the browser cannot
     * call this until that bundle is rebuilt — both portal surfaces feature-detect
     * the method and hide their section when it is absent rather than throwing.
     */
    public async getEvidenceCoverage(): Promise<import("../ajax/Responses/GetEvidenceCoverageResponse").EvidenceCoverageResult> {
        const { GetEvidenceCoverageRequest } = await import("../ajax/Requests/GetEvidenceCoverageRequest");
        const { GetEvidenceCoverageResponse } = await import("../ajax/Responses/GetEvidenceCoverageResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetEvidenceCoverageResponse").EvidenceCoverageResult, typeof GetEvidenceCoverageRequest.prototype, typeof GetEvidenceCoverageResponse.prototype>(
            GetEvidenceCoverageRequest, GetEvidenceCoverageResponse, "getEvidenceCoverage", "POST", isolatedHandle
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`): turn a business's AI
     * features on or off (`setMerchantAiEnabled` -> `setMerchantAiEnabledWeb`). The target is
     * the act-as-resolved merchant of the request, so the Partner dashboard calls this under
     * the admin's act-as header for the row it is toggling; `merchantId` is a cross-check only.
     * Off = no chat assistant, no nightly AI insights, no report embeddings, no AI reports for
     * that business (root CLAUDE.md section 10.28).
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async setMerchantAiEnabled(merchantId: number, aiEnabled: boolean): Promise<import("../ajax/Responses/SetMerchantAiEnabledResponse").SetMerchantAiEnabledResult> {
        const { SetMerchantAiEnabledRequest } = await import("../ajax/Requests/SetMerchantAiEnabledRequest");
        const { SetMerchantAiEnabledResponse } = await import("../ajax/Responses/SetMerchantAiEnabledResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantAiEnabledResponse").SetMerchantAiEnabledResult, typeof SetMerchantAiEnabledRequest.prototype, typeof SetMerchantAiEnabledResponse.prototype>(
            SetMerchantAiEnabledRequest, SetMerchantAiEnabledResponse, "setMerchantAiEnabled", "POST", isolatedHandle,
            merchantId, aiEnabled
        );
    }

    /**
     * FLUX ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`; change ticket #76): email a
     * NEW set-password link to a user who has not set a password yet (`resendLoginInvite` ->
     * `resendLoginInviteWeb`). `macId` is the user's row on the business being viewed (run it
     * under the admin's act-as header for that business); `merchantId` is a cross-check only.
     * The link works for 7 days and replaces any earlier one. A refusal (already signed in,
     * locked, another business's row...) arrives as a thrown error carrying the server's sentence.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async resendLoginInvite(macId: number, merchantId?: number): Promise<import("../ajax/Responses/ResendLoginInviteResponse").ResendLoginInviteResult> {
        const { ResendLoginInviteRequest } = await import("../ajax/Requests/ResendLoginInviteRequest");
        const { ResendLoginInviteResponse } = await import("../ajax/Responses/ResendLoginInviteResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ResendLoginInviteResponse").ResendLoginInviteResult, typeof ResendLoginInviteRequest.prototype, typeof ResendLoginInviteResponse.prototype>(
            ResendLoginInviteRequest, ResendLoginInviteResponse, "resendLoginInvite", "POST", isolatedHandle,
            macId, merchantId
        );
    }

    /**
     * Portal only (change ticket #247): every active API key of the business being viewed, each
     * with its allowed IP list (empty = the key works from any address) and the addresses it was
     * used from lately, plus `yourIp` (this browser's address as the server sees it) and the
     * limits (`maxEntries`, widest ranges). `getApiKeyAllowedIps` -> `getApiKeyAllowedIpsWeb`
     * (USER:READ).
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async getApiKeyAllowedIps(): Promise<import("../ajax/Responses/ApiKeyAllowedIpsResponse").ApiKeyAllowedIpsResult> {
        const { ApiKeyAllowedIpsRequest } = await import("../ajax/Requests/ApiKeyAllowedIpsRequest");
        const { ApiKeyAllowedIpsResponse } = await import("../ajax/Responses/ApiKeyAllowedIpsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ApiKeyAllowedIpsResponse").ApiKeyAllowedIpsResult, typeof ApiKeyAllowedIpsRequest.prototype, typeof ApiKeyAllowedIpsResponse.prototype>(
            ApiKeyAllowedIpsRequest, ApiKeyAllowedIpsResponse, "getApiKeyAllowedIps", "POST", isolatedHandle
        );
    }

    /**
     * Portal only (change ticket #247): replace one API key's allowed IP list with `allowedIps`
     * (IPv4 / IPv6 addresses or CIDR ranges, at most `maxEntries`; an empty array removes the
     * restriction). After this a call made with the key from any other address is refused with
     * 403. The server checks every entry; a bad one arrives as a thrown error naming it.
     * `updateApiKeyAllowedIps` -> `updateApiKeyAllowedIpsWeb` (USER:CREATE). Warn the user
     * BEFORE calling this when the new list leaves out `yourIp` or an address the key is used
     * from: the server does not ask.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async updateApiKeyAllowedIps(macId: number, allowedIps: string[]): Promise<import("../ajax/Responses/ApiKeyAllowedIpsResponse").ApiKeyAllowedIpsResult> {
        const { ApiKeyAllowedIpsRequest } = await import("../ajax/Requests/ApiKeyAllowedIpsRequest");
        const { ApiKeyAllowedIpsResponse } = await import("../ajax/Responses/ApiKeyAllowedIpsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ApiKeyAllowedIpsResponse").ApiKeyAllowedIpsResult, typeof ApiKeyAllowedIpsRequest.prototype, typeof ApiKeyAllowedIpsResponse.prototype>(
            ApiKeyAllowedIpsRequest, ApiKeyAllowedIpsResponse, "updateApiKeyAllowedIps", "POST", isolatedHandle,
            macId, allowedIps
        );
    }

    /**
     * Portal only (change ticket #275): what each active API key of the business may do, in plain
     * words: the areas ("Products", ...) with the permission ids of their View and Change levels,
     * the named choices ("Take payments", "Read only", "Full access") with their ids, each key's
     * choice (or "custom") and level per area, and what the caller may grant.
     * `getApiKeyAccess` -> `getApiKeyAccessWeb` (USER:READ).
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async getApiKeyAccess(): Promise<import("../ajax/Responses/ApiKeyAccessResponse").ApiKeyAccessResult> {
        const { ApiKeyAccessRequest } = await import("../ajax/Requests/ApiKeyAccessRequest");
        const { ApiKeyAccessResponse } = await import("../ajax/Responses/ApiKeyAccessResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ApiKeyAccessResponse").ApiKeyAccessResult, typeof ApiKeyAccessRequest.prototype, typeof ApiKeyAccessResponse.prototype>(
            ApiKeyAccessRequest, ApiKeyAccessResponse, "getApiKeyAccess", "POST", isolatedHandle
        );
    }

    /**
     * Portal only (change ticket #275): change what an existing API key may do, in place (same key,
     * same secret). Send a named choice (`preset`) OR the key's whole new set of permission ids,
     * never both. The server refuses permissions that do nothing for a key, an empty set, and (for
     * a caller who is not an administrator) anything the caller does not hold. The key's next call
     * is checked against the new access. `updateApiKeyAccess` -> `updateApiKeyAccessWeb`
     * (USER:CREATE). A refusal arrives as a thrown error with the server's sentence.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async updateApiKeyAccess(macId: number, preset: string | null, permissionIds: number[] | null): Promise<import("../ajax/Responses/ApiKeyAccessResponse").ApiKeyAccessResult> {
        const { ApiKeyAccessRequest } = await import("../ajax/Requests/ApiKeyAccessRequest");
        const { ApiKeyAccessResponse } = await import("../ajax/Responses/ApiKeyAccessResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ApiKeyAccessResponse").ApiKeyAccessResult, typeof ApiKeyAccessRequest.prototype, typeof ApiKeyAccessResponse.prototype>(
            ApiKeyAccessRequest, ApiKeyAccessResponse, "updateApiKeyAccess", "POST", isolatedHandle,
            macId, preset, permissionIds
        );
    }

    /**
     * Portal only (change ticket #278): the Connect page for an AI app (Claude, ChatGPT, Gemini)
     * that wants to read this business's data through ai.fluxpayments.com/mcp. `request` is the
     * page's `req`. `look: true` only describes it (`appName`, `appHost`); otherwise `allow` true
     * makes a new Read only API key for the app and answers the app's callback with a one-time
     * code, and false answers it with access_denied. Either way, send the browser to
     * `redirectUrl`. `approveAiConnection` -> `approveAiConnectionWeb` (USER:CREATE). A refusal
     * arrives as a thrown error with the server's sentence.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async approveAiConnection(request: string, allow: boolean, look: boolean = false): Promise<import("../ajax/Responses/ApproveAiConnectionResponse").ApproveAiConnectionResult> {
        const { ApproveAiConnectionRequest } = await import("../ajax/Requests/ApproveAiConnectionRequest");
        const { ApproveAiConnectionResponse } = await import("../ajax/Responses/ApproveAiConnectionResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ApproveAiConnectionResponse").ApproveAiConnectionResult, typeof ApproveAiConnectionRequest.prototype, typeof ApproveAiConnectionResponse.prototype>(
            ApproveAiConnectionRequest, ApproveAiConnectionResponse, "approveAiConnection", "POST", isolatedHandle,
            request, allow, look
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`): amendment transactions
     * (`createAmendment` -> `createAmendmentWeb`, change ticket #55). `action: 'preview'` totals
     * the card fees booked on the viewed business's card payments between `from` and `to`;
     * `action: 'create'` writes an AMENDMENT row (total 0, the fee correction in its Transaction
     * Fee, negative = fee given back) with a required `reason`. The target is the act-as-resolved
     * merchant; `merchantId` is a cross-check and is required to create.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async createAmendment(opts: import("../ajax/Requests/CreateAmendmentRequest").CreateAmendmentOpts): Promise<import("../ajax/Responses/CreateAmendmentResponse").CreateAmendmentResult> {
        const { CreateAmendmentRequest } = await import("../ajax/Requests/CreateAmendmentRequest");
        const { CreateAmendmentResponse } = await import("../ajax/Responses/CreateAmendmentResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/CreateAmendmentResponse").CreateAmendmentResult, typeof CreateAmendmentRequest.prototype, typeof CreateAmendmentResponse.prototype>(
            CreateAmendmentRequest, CreateAmendmentResponse, "createAmendment", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`): turn 3-D Secure on the
     * payment page on or off for a business (`setMerchantThreeDsEnabled` ->
     * `setMerchantThreeDsEnabledWeb`). Same act-as targeting as `setMerchantAiEnabled`; turn it
     * on only after CyberSource has enabled Payer Authentication on that business's account
     * (root CLAUDE.md section 10.38).
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async setMerchantThreeDsEnabled(merchantId: number, threeDsEnabled: boolean): Promise<import("../ajax/Responses/SetMerchantThreeDsEnabledResponse").SetMerchantThreeDsEnabledResult> {
        const { SetMerchantThreeDsEnabledRequest } = await import("../ajax/Requests/SetMerchantThreeDsEnabledRequest");
        const { SetMerchantThreeDsEnabledResponse } = await import("../ajax/Responses/SetMerchantThreeDsEnabledResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantThreeDsEnabledResponse").SetMerchantThreeDsEnabledResult, typeof SetMerchantThreeDsEnabledRequest.prototype, typeof SetMerchantThreeDsEnabledResponse.prototype>(
            SetMerchantThreeDsEnabledRequest, SetMerchantThreeDsEnabledResponse, "setMerchantThreeDsEnabled", "POST", isolatedHandle,
            merchantId, threeDsEnabled
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`; change ticket #309): turn
     * KYC (shopper ID checks for Flux Guard) on or off for a business (`setMerchantKycEnabled` ->
     * `setMerchantKycEnabledWeb`). Same act-as targeting as `setMerchantThreeDsEnabled`. Off for
     * every business until the Flux admin turns it on; a business cannot turn it on itself.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async setMerchantKycEnabled(merchantId: number, kycEnabled: boolean): Promise<import("../ajax/Responses/SetMerchantKycEnabledResponse").SetMerchantKycEnabledResult> {
        const { SetMerchantKycEnabledRequest } = await import("../ajax/Requests/SetMerchantKycEnabledRequest");
        const { SetMerchantKycEnabledResponse } = await import("../ajax/Responses/SetMerchantKycEnabledResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantKycEnabledResponse").SetMerchantKycEnabledResult, typeof SetMerchantKycEnabledRequest.prototype, typeof SetMerchantKycEnabledResponse.prototype>(
            SetMerchantKycEnabledRequest, SetMerchantKycEnabledResponse, "setMerchantKycEnabled", "POST", isolatedHandle,
            merchantId, kycEnabled
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`; change ticket #219): set a
     * business's daily card authorization cap and/or request-budget multiplier
     * (`setMerchantLimits` -> `setMerchantLimitsWeb`). Same act-as targeting as
     * `setMerchantAiEnabled`. Pass undefined for the limit you are not changing;
     * `dailyAuthLimit` 0 = back to the default, `requestLimitMultiplier` 1 = default, 0 = none.
     * `personCheckAlways` (change ticket #355) true = every new card needs the person check, false =
     * only while the business is being card-tested.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async setMerchantLimits(merchantId: number, dailyAuthLimit?: number, requestLimitMultiplier?: number, personCheckAlways?: boolean): Promise<import("../ajax/Responses/SetMerchantLimitsResponse").SetMerchantLimitsResult> {
        const { SetMerchantLimitsRequest } = await import("../ajax/Requests/SetMerchantLimitsRequest");
        const { SetMerchantLimitsResponse } = await import("../ajax/Responses/SetMerchantLimitsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantLimitsResponse").SetMerchantLimitsResult, typeof SetMerchantLimitsRequest.prototype, typeof SetMerchantLimitsResponse.prototype>(
            SetMerchantLimitsRequest, SetMerchantLimitsResponse, "setMerchantLimits", "POST", isolatedHandle,
            merchantId, dailyAuthLimit, requestLimitMultiplier, personCheckAlways
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`): turn Apple Pay and/or
     * Google Pay on the payment page on or off for a business (`setMerchantWallets` ->
     * `setMerchantWalletsWeb`). Same act-as targeting as `setMerchantAiEnabled`; pass undefined
     * for the switch you are not changing. Turn a wallet on only after it is set up for that
     * business in CyberSource's Unified Checkout (root CLAUDE.md section 10.39).
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async setMerchantWallets(merchantId: number, applePayEnabled?: boolean, googlePayEnabled?: boolean): Promise<import("../ajax/Responses/SetMerchantWalletsResponse").SetMerchantWalletsResult> {
        const { SetMerchantWalletsRequest } = await import("../ajax/Requests/SetMerchantWalletsRequest");
        const { SetMerchantWalletsResponse } = await import("../ajax/Responses/SetMerchantWalletsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantWalletsResponse").SetMerchantWalletsResult, typeof SetMerchantWalletsRequest.prototype, typeof SetMerchantWalletsResponse.prototype>(
            SetMerchantWalletsRequest, SetMerchantWalletsResponse, "setMerchantWallets", "POST", isolatedHandle,
            merchantId, applePayEnabled, googlePayEnabled
        );
    }

    /**
     * FLUX ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`; change ticket #232): turn crypto
     * on or off for a business (`setMerchantCryptoEnabled` -> `setMerchantCryptoEnabledWeb`). Same
     * act-as targeting as `setMerchantWallets`. Off (the default for every business) hides the
     * portal's Crypto menu and settings and the server refuses crypto for that business.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async setMerchantCryptoEnabled(merchantId: number, cryptoEnabled: boolean): Promise<import("../ajax/Responses/SetMerchantCryptoEnabledResponse").SetMerchantCryptoEnabledResult> {
        const { SetMerchantCryptoEnabledRequest } = await import("../ajax/Requests/SetMerchantCryptoEnabledRequest");
        const { SetMerchantCryptoEnabledResponse } = await import("../ajax/Responses/SetMerchantCryptoEnabledResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantCryptoEnabledResponse").SetMerchantCryptoEnabledResult, typeof SetMerchantCryptoEnabledRequest.prototype, typeof SetMerchantCryptoEnabledResponse.prototype>(
            SetMerchantCryptoEnabledRequest, SetMerchantCryptoEnabledResponse, "setMerchantCryptoEnabled", "POST", isolatedHandle,
            merchantId, cryptoEnabled
        );
    }

    /**
     * The merchant's Flux policy pages (Terms, Refund and Cancellation, Privacy) as any user of
     * the business sees them (`getMerchantPolicyPages` -> `getMerchantPolicyPagesWeb`, no
     * parameters, permission-less server-side): whether they are on, their public addresses,
     * and which checkout policy link currently points at each one. Scope is the act-as-resolved
     * merchant of the session.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async getMerchantPolicyPages(): Promise<import("../ajax/Responses/GetMerchantPolicyPagesResponse").MerchantPolicyPagesResult> {
        const { GetMerchantPolicyPagesRequest } = await import("../ajax/Requests/GetMerchantPolicyPagesRequest");
        const { GetMerchantPolicyPagesResponse } = await import("../ajax/Responses/GetMerchantPolicyPagesResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetMerchantPolicyPagesResponse").MerchantPolicyPagesResult, typeof GetMerchantPolicyPagesRequest.prototype, typeof GetMerchantPolicyPagesResponse.prototype>(
            GetMerchantPolicyPagesRequest, GetMerchantPolicyPagesResponse, "getMerchantPolicyPages", "POST", isolatedHandle
        );
    }

    /**
     * PLATFORM ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`, 403 otherwise): manage a
     * merchant's Flux policy pages (`manageMerchantPolicyPages` -> `manageMerchantPolicyPagesWeb`).
     * Actions get / save / enable / disable / linkCheckout / unlinkCheckout / preview / import; every
     * action answers with the full picture. The target is the act-as-resolved merchant, so the
     * portal calls it while viewing that merchant; `merchantId` is a cross-check only. A refused
     * save (unknown name, a section too long, a page that does not render) is a 400 with a plain
     * message.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async manageMerchantPolicyPages(opts: import("../ajax/Requests/ManageMerchantPolicyPagesRequest").ManageMerchantPolicyPagesOpts): Promise<import("../ajax/Responses/ManageMerchantPolicyPagesResponse").ManageMerchantPolicyPagesResult> {
        const { ManageMerchantPolicyPagesRequest } = await import("../ajax/Requests/ManageMerchantPolicyPagesRequest");
        const { ManageMerchantPolicyPagesResponse } = await import("../ajax/Responses/ManageMerchantPolicyPagesResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ManageMerchantPolicyPagesResponse").ManageMerchantPolicyPagesResult, typeof ManageMerchantPolicyPagesRequest.prototype, typeof ManageMerchantPolicyPagesResponse.prototype>(
            ManageMerchantPolicyPagesRequest, ManageMerchantPolicyPagesResponse, "manageMerchantPolicyPages", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * Platform admins only (server-gated): the Partners panel on the Partner dashboard
     * (`managePartnerAccess` -> `managePartnerAccessWeb`). Lists every partner and the businesses
     * they reach; adds a person to one or more businesses as a partner; changes or removes that
     * access; re-sends an invite. Every action answers with the full, fresh list.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async managePartnerAccess(opts: import("../ajax/Requests/ManagePartnerAccessRequest").ManagePartnerAccessOpts): Promise<import("../ajax/Responses/ManagePartnerAccessResponse").PartnerAccessResult> {
        const { ManagePartnerAccessRequest } = await import("../ajax/Requests/ManagePartnerAccessRequest");
        const { ManagePartnerAccessResponse } = await import("../ajax/Responses/ManagePartnerAccessResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ManagePartnerAccessResponse").PartnerAccessResult, typeof ManagePartnerAccessRequest.prototype, typeof ManagePartnerAccessResponse.prototype>(
            ManagePartnerAccessRequest, ManagePartnerAccessResponse, "managePartnerAccess", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * The business's virtual terminals (`manageVirtualTerminals` -> `manageVirtualTerminalsWeb`,
     * change ticket #61): list, get (with history and orders), create, update, unlock,
     * clearCardPause, endSessions, newLink, turnOff, turnOn, delete, openSession (#77: answers a
     * one-time `openUrl` that opens the terminal already signed in) and sendPasswordEmail (#83:
     * emails the terminal's address a link to set its password). The VIRTUAL_TERMINAL
     * permission is checked in the service, and a refusal comes back as HTTP 200 with
     * `ok: false` and a `message` to show as written. No request carries a password (#83): the
     * person who uses the terminal sets it from the emailed link, and the server refuses a
     * request that still sends one.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime
     * until that bundle is rebuilt. Feature-detect it.
     */
    public async manageVirtualTerminals(opts: import("../ajax/Requests/ManageVirtualTerminalsRequest").ManageVirtualTerminalsOpts): Promise<import("../ajax/Responses/ManageVirtualTerminalsResponse").ManageVirtualTerminalsResult> {
        const { ManageVirtualTerminalsRequest } = await import("../ajax/Requests/ManageVirtualTerminalsRequest");
        const { ManageVirtualTerminalsResponse } = await import("../ajax/Responses/ManageVirtualTerminalsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ManageVirtualTerminalsResponse").ManageVirtualTerminalsResult, typeof ManageVirtualTerminalsRequest.prototype, typeof ManageVirtualTerminalsResponse.prototype>(
            ManageVirtualTerminalsRequest, ManageVirtualTerminalsResponse, "manageVirtualTerminals", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * Flux Guard, the business's own fraud rules (`manageFraudRules` -> `manageFraudRulesWeb`, change
     * ticket #309): overview, saveRule, setMode, deleteRule, reorder, saveList,
     * deleteList, addItems, removeItems, saveSettings and tryPayment. The FRAUD_RULE permission is
     * checked in the service (READ to see, UPDATE to change); a refusal is HTTP 200 with `ok: false`
     * and a `message` to show as written.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at runtime until
     * that bundle is rebuilt. Feature-detect it.
     */
    public async manageFraudRules(opts: import("../ajax/Requests/ManageFraudRulesRequest").ManageFraudRulesOpts): Promise<import("../ajax/Responses/ManageFraudRulesResponse").ManageFraudRulesResult> {
        const { ManageFraudRulesRequest } = await import("../ajax/Requests/ManageFraudRulesRequest");
        const { ManageFraudRulesResponse } = await import("../ajax/Responses/ManageFraudRulesResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ManageFraudRulesResponse").ManageFraudRulesResult, typeof ManageFraudRulesRequest.prototype, typeof ManageFraudRulesResponse.prototype>(
            ManageFraudRulesRequest, ManageFraudRulesResponse, "manageFraudRules", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * Flux Guard (change ticket #309): the payments the business's rules caught, for the Flux Guard
     * page's "Payments your rules caught" card (`getFraudCaughtPayments` -> `getFraudCaughtPaymentsWeb`).
     * `result` all | block | watch | verify | hold, `days` (default 30, at most 90), `limit` (default 50, at
     * most 200). Newest first, with the count of each outcome in the window. Needs FRAUD_RULE READ and
     * TRANSACTION READ (checked in the service); a refusal is HTTP 200 with `ok: false` and a `message`
     * to show as written. Read-only.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async getFraudCaughtPayments(opts?: import("../ajax/Requests/GetFraudCaughtPaymentsRequest").GetFraudCaughtPaymentsOpts): Promise<import("../ajax/Responses/GetFraudCaughtPaymentsResponse").GetFraudCaughtPaymentsResult> {
        const { GetFraudCaughtPaymentsRequest } = await import("../ajax/Requests/GetFraudCaughtPaymentsRequest");
        const { GetFraudCaughtPaymentsResponse } = await import("../ajax/Responses/GetFraudCaughtPaymentsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetFraudCaughtPaymentsResponse").GetFraudCaughtPaymentsResult, typeof GetFraudCaughtPaymentsRequest.prototype, typeof GetFraudCaughtPaymentsResponse.prototype>(
            GetFraudCaughtPaymentsRequest, GetFraudCaughtPaymentsResponse, "getFraudCaughtPayments", "POST", isolatedHandle,
            opts || {}
        );
    }

    /**
     * Flux Guard "Hold for review" (change ticket #309): approve or reject one payment a Hold for
     * review rule held (`reviewHeldPayment` -> `reviewHeldPaymentWeb`). `approve` takes the money the
     * bank holds (status FINALIZED); `reject` releases the hold (FAILED, the card is not charged).
     * The server checks the login may change Flux Guard; a refusal is HTTP 200 with `ok: false` and a
     * `message` to show as written, and `approvalStatus` says where the payment stands now.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async reviewHeldPayment(opts: import("../ajax/Requests/ReviewHeldPaymentRequest").ReviewHeldPaymentOpts): Promise<import("../ajax/Responses/ReviewHeldPaymentResponse").ReviewHeldPaymentResult> {
        const { ReviewHeldPaymentRequest } = await import("../ajax/Requests/ReviewHeldPaymentRequest");
        const { ReviewHeldPaymentResponse } = await import("../ajax/Responses/ReviewHeldPaymentResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ReviewHeldPaymentResponse").ReviewHeldPaymentResult, typeof ReviewHeldPaymentRequest.prototype, typeof ReviewHeldPaymentResponse.prototype>(
            ReviewHeldPaymentRequest, ReviewHeldPaymentResponse, "reviewHeldPayment", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * Flux Guard KYC (change ticket #309): one customer's ID check for the customer page's KYC card
     * (`getCustomerKyc` -> `getCustomerKycWeb`), decrypted. Needs ACCOUNT READ (checked in the
     * service). Answers with KYC off too (`data.kycEnabled: false` + `data.kycOffMessage`). A refusal
     * is HTTP 200 with `ok: false` and a `message` to show as written. Personal data: never store or log it.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async getCustomerKyc(customerId: number): Promise<import("../ajax/Responses/GetCustomerKycResponse").GetCustomerKycResult> {
        const { CustomerKycRequest } = await import("../ajax/Requests/CustomerKycRequest");
        const { GetCustomerKycResponse } = await import("../ajax/Responses/GetCustomerKycResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetCustomerKycResponse").GetCustomerKycResult, typeof CustomerKycRequest.prototype, typeof GetCustomerKycResponse.prototype>(
            CustomerKycRequest, GetCustomerKycResponse, "getCustomerKyc", "POST", isolatedHandle,
            customerId
        );
    }

    /**
     * Flux Guard KYC (change ticket #309): a 7-day ID check link for one customer, for the customer
     * page's "Copy ID check link" (`createIdCheckLink` -> `createIdCheckLinkWeb`). Needs ACCOUNT
     * UPDATE. Refused (`ok: false`) while KYC is off ("Ask Flux to enable KYC on your account.") and
     * for a customer who is already KYC identified. The token is in the link's `#` fragment: never log it.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async createIdCheckLink(customerId: number): Promise<import("../ajax/Responses/CreateIdCheckLinkResponse").CreateIdCheckLinkResult> {
        const { CustomerKycRequest } = await import("../ajax/Requests/CustomerKycRequest");
        const { CreateIdCheckLinkResponse } = await import("../ajax/Responses/CreateIdCheckLinkResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/CreateIdCheckLinkResponse").CreateIdCheckLinkResult, typeof CustomerKycRequest.prototype, typeof CreateIdCheckLinkResponse.prototype>(
            CustomerKycRequest, CreateIdCheckLinkResponse, "createIdCheckLink", "POST", isolatedHandle,
            customerId
        );
    }

    /** Does the signed-in merchant still have to accept the Merchant Services Agreement?
     *  Permission-less server-side; scope is the session's merchant. Endpoint string carries
     *  no "Web" suffix — CMMT appends it in the browser. */
    public async getTermsStatus(): Promise<import("../ajax/Responses/GetTermsStatusResponse").TermsStatusResult> {
        const { GetTermsStatusRequest } = await import("../ajax/Requests/GetTermsStatusRequest");
        const { GetTermsStatusResponse } = await import("../ajax/Responses/GetTermsStatusResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetTermsStatusResponse").TermsStatusResult, typeof GetTermsStatusRequest.prototype, typeof GetTermsStatusResponse.prototype>(
            GetTermsStatusRequest, GetTermsStatusResponse, "getTermsStatus", "POST", isolatedHandle
        );
    }

    /** Record the portal's acceptance of the agreement: typed name, drawn signature (PNG data URL),
     *  and the hash of the text that was rendered. The server stores version, hash, signature, IP and
     *  user agent. Rejects a stale hash with a reload-and-review message. */
    public async acceptTerms(opts: import("../ajax/Requests/AcceptTermsRequest").AcceptTermsOpts): Promise<import("../ajax/Responses/GetTermsStatusResponse").TermsStatusResult> {
        const { AcceptTermsRequest } = await import("../ajax/Requests/AcceptTermsRequest");
        const { GetTermsStatusResponse } = await import("../ajax/Responses/GetTermsStatusResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetTermsStatusResponse").TermsStatusResult, typeof AcceptTermsRequest.prototype, typeof GetTermsStatusResponse.prototype>(
            AcceptTermsRequest, GetTermsStatusResponse, "acceptTerms", "POST", isolatedHandle,
            opts
        );
    }

    /** ADMIN-only: every merchant that has agreed to the terms (portal + onboarding), newest first. */
    public async listTermsAcceptances(): Promise<import("../ajax/Responses/ListTermsAcceptancesResponse").TermsAcceptanceListResult> {
        const { ListTermsAcceptancesRequest } = await import("../ajax/Requests/ListTermsAcceptancesRequest");
        const { ListTermsAcceptancesResponse } = await import("../ajax/Responses/ListTermsAcceptancesResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ListTermsAcceptancesResponse").TermsAcceptanceListResult, typeof ListTermsAcceptancesRequest.prototype, typeof ListTermsAcceptancesResponse.prototype>(
            ListTermsAcceptancesRequest, ListTermsAcceptancesResponse, "listTermsAcceptances", "POST", isolatedHandle
        );
    }

    /** Does the signed-in merchant still have to complete the PCI DSS self-assessment questionnaire
     *  (SAQ A)? Permission-less server-side; scope is the session's merchant. `questionnaireJson`
     *  arrives only when `required`. Off (never required) until the licensed questionnaire file is
     *  installed server-side. Change ticket fluxpayments1/flux_container#102. */
    public async getSaqStatus(): Promise<import("../ajax/Responses/SaqResponses").SaqStatusResult> {
        const { GetSaqStatusRequest } = await import("../ajax/Requests/SaqRequests");
        const { SaqStatusResponse } = await import("../ajax/Responses/SaqResponses");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SaqResponses").SaqStatusResult, typeof GetSaqStatusRequest.prototype, typeof SaqStatusResponse.prototype>(
            GetSaqStatusRequest, SaqStatusResponse, "getSaqStatus", "POST", isolatedHandle
        );
    }

    /** Record the completed, signed questionnaire. The server recomputes the questionnaire hash
     *  and refuses a stale one; an unmet eligibility criterion or a blocking answer is refused with
     *  the server's own message. */
    public async submitSaq(opts: import("../ajax/Requests/SaqRequests").SubmitSaqOpts): Promise<import("../ajax/Responses/SaqResponses").SaqStatusResult> {
        const { SubmitSaqRequest } = await import("../ajax/Requests/SaqRequests");
        const { SaqStatusResponse } = await import("../ajax/Responses/SaqResponses");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SaqResponses").SaqStatusResult, typeof SubmitSaqRequest.prototype, typeof SaqStatusResponse.prototype>(
            SubmitSaqRequest, SaqStatusResponse, "submitSaq", "POST", isolatedHandle,
            opts
        );
    }

    /** A signed link to a completed questionnaire PDF: the merchant's own (current one when no
     *  `completionId`), or any completion for a platform admin. */
    public async downloadSaq(opts?: import("../ajax/Requests/SaqRequests").ManageSaqCompletionsOpts): Promise<import("../ajax/Responses/SaqResponses").SaqCompletionsResult> {
        const { ManageSaqCompletionsRequest } = await import("../ajax/Requests/SaqRequests");
        const { SaqCompletionsResponse } = await import("../ajax/Responses/SaqResponses");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SaqResponses").SaqCompletionsResult, typeof ManageSaqCompletionsRequest.prototype, typeof SaqCompletionsResponse.prototype>(
            ManageSaqCompletionsRequest, SaqCompletionsResponse, "downloadSaq", "POST", isolatedHandle,
            { completionId: opts?.completionId }
        );
    }

    /** PLATFORM ADMINS ONLY: every questionnaire completion (`list`), `askAgain` (void a merchant's
     *  completions so the gate shows again) and `exempt` (stop asking a merchant until voided). */
    public async manageSaqCompletions(opts?: import("../ajax/Requests/SaqRequests").ManageSaqCompletionsOpts): Promise<import("../ajax/Responses/SaqResponses").SaqCompletionsResult> {
        const { ManageSaqCompletionsRequest } = await import("../ajax/Requests/SaqRequests");
        const { SaqCompletionsResponse } = await import("../ajax/Responses/SaqResponses");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SaqResponses").SaqCompletionsResult, typeof ManageSaqCompletionsRequest.prototype, typeof SaqCompletionsResponse.prototype>(
            ManageSaqCompletionsRequest, SaqCompletionsResponse, "manageSaqCompletions", "POST", isolatedHandle,
            opts || { action: "list" }
        );
    }

    /**
     * Every merchant the signed-in LOGIN belongs to (one MAC = one membership), plus
     * `admin` (env-allowlisted platform admin) and `multiMerchant` (>= 2 memberships,
     * i.e. the portal should offer a merchant switcher). `listMemberships` ->
     * `listMembershipsWeb`; permission-less server-side, no body — scope is the session.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this does not exist at
     * runtime until that bundle is rebuilt (and ng serve restarted). Feature-detect it.
     */
    public async listMemberships(): Promise<import("../ajax/Responses/ListMembershipsResponse").ListMembershipsResult> {
        const { MembershipRequest } = await import("../ajax/Requests/MembershipRequest");
        const { ListMembershipsResponse } = await import("../ajax/Responses/ListMembershipsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ListMembershipsResponse").ListMembershipsResult, typeof MembershipRequest.prototype, typeof ListMembershipsResponse.prototype>(
            MembershipRequest, ListMembershipsResponse, "listMemberships", "POST", isolatedHandle
        );
    }

    /**
     * Make one of MY memberships the current one for this session (`selectMembership` ->
     * `selectMembershipWeb`). The server re-validates on every call that the MAC is active
     * AND belongs to the session's login — this is a selection among the caller's own
     * memberships, never impersonation (admin act-as is `setActAsMerchant`, a different thing).
     *
     * NEVER THROWS ON A REFUSAL: the server answers HTTP 200 with `{ok:false, reason}` rather
     * than a 401, because the portal signs the user out on any "401" and a wrong switcher
     * click must not do that. Read `ok`. On success the macId is remembered in SessionStorage
     * (`getSelectedMembership()`), beside the credential trio, and wiped by `fluxWebsiteLogout`.
     * The caller still owns clearing its client-side caches when switching.
     */
    public async selectMembership(macId: number): Promise<import("../ajax/Responses/SelectMembershipResponse").SelectMembershipResult> {
        const { MembershipRequest } = await import("../ajax/Requests/MembershipRequest");
        const { SelectMembershipResponse } = await import("../ajax/Responses/SelectMembershipResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        const result = await CMMT.fetch<import("../ajax/Responses/SelectMembershipResponse").SelectMembershipResult, typeof MembershipRequest.prototype, typeof SelectMembershipResponse.prototype>(
            MembershipRequest, SelectMembershipResponse, "selectMembership", "POST", isolatedHandle,
            macId
        );
        if (result.ok) {
            SessionStorage.setSelectedMembership(result.macId ?? macId);
        }
        return result;
    }

    /**
     * Admin-only merchant application review.
     *
     * action:
     *  - "list"   — the queue. `status` narrows it and is the only way to see a DRAFT.
     *  - "get"    — one application in full (`applicationId`).
     *  - "decide" — record a decision (`applicationId` + `status`; `notes` required to decline).
     *  - "packet" — the whole application as ONE PDF, base64 on `packetBase64`.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so none of this is
     * reachable from a browser until that bundle is rebuilt.
     */
    public async reviewMerchantApplications(action: string, opts?: import("../ajax/Requests/ReviewMerchantApplicationsRequest").ReviewMerchantApplicationsOpts): Promise<import("../ajax/Responses/ReviewMerchantApplicationsResponse").ReviewMerchantApplicationsResult> {
        const { ReviewMerchantApplicationsRequest } = await import("../ajax/Requests/ReviewMerchantApplicationsRequest");
        const { ReviewMerchantApplicationsResponse } = await import("../ajax/Responses/ReviewMerchantApplicationsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ReviewMerchantApplicationsResponse").ReviewMerchantApplicationsResult, typeof ReviewMerchantApplicationsRequest.prototype, typeof ReviewMerchantApplicationsResponse.prototype>(
            ReviewMerchantApplicationsRequest, ReviewMerchantApplicationsResponse, "reviewMerchantApplications", "POST", isolatedHandle,
            action, opts
        );
    }

    /**
     * ONE OWNER LOGIN ONLY (server-gated twice: a Flux admin AND on the owner-only list; change
     * ticket #266): replace a business's CyberSource key file and its password
     * (`updateMerchantCyberSourceKey` -> `updateMerchantCyberSourceKeyWeb`). Same act-as targeting
     * as `setMerchantCryptoEnabled`: the target is the act-as merchant, `merchantId` a cross-check.
     * `action: 'check'` reads the file and asks CyberSource and writes nothing; `'install'` does
     * it. A `confirmRequired` of 'KEY_UNVERIFIED' on the result means nothing was installed yet:
     * re-send with `acceptUnverifiedKey`. A refusal is a non-200 whose body is the sentence to show.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async updateMerchantCyberSourceKey(opts: import("../ajax/Requests/UpdateMerchantCyberSourceKeyRequest").UpdateMerchantCyberSourceKeyOpts): Promise<import("../ajax/Responses/UpdateMerchantCyberSourceKeyResponse").UpdateMerchantCyberSourceKeyResult> {
        const { UpdateMerchantCyberSourceKeyRequest } = await import("../ajax/Requests/UpdateMerchantCyberSourceKeyRequest");
        const { UpdateMerchantCyberSourceKeyResponse } = await import("../ajax/Responses/UpdateMerchantCyberSourceKeyResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/UpdateMerchantCyberSourceKeyResponse").UpdateMerchantCyberSourceKeyResult, typeof UpdateMerchantCyberSourceKeyRequest.prototype, typeof UpdateMerchantCyberSourceKeyResponse.prototype>(
            UpdateMerchantCyberSourceKeyRequest, UpdateMerchantCyberSourceKeyResponse, "updateMerchantCyberSourceKey", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * Admin-only: create a merchant account directly, with no application —
     * the same creation an approved application gets (merchant row + owner
     * login + set-your-password invite email). `createMerchantAccount` ->
     * `createMerchantAccountWeb`. A `confirmRequired` of 'ROUNDING' or
     * 'P12_UNVERIFIED' on the result means nothing was created yet: re-send
     * with the matching accept flag.
     *
     * GOTCHA: the portal runs the prebuilt dist_web/lib.js, so this is not
     * reachable from a browser until that bundle is rebuilt.
     */
    public async createMerchantAccount(opts: import("../ajax/Requests/CreateMerchantAccountRequest").CreateMerchantAccountOpts): Promise<import("../ajax/Responses/CreateMerchantAccountResponse").CreateMerchantAccountResult> {
        const { CreateMerchantAccountRequest } = await import("../ajax/Requests/CreateMerchantAccountRequest");
        const { CreateMerchantAccountResponse } = await import("../ajax/Responses/CreateMerchantAccountResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/CreateMerchantAccountResponse").CreateMerchantAccountResult, typeof CreateMerchantAccountRequest.prototype, typeof CreateMerchantAccountResponse.prototype>(
            CreateMerchantAccountRequest, CreateMerchantAccountResponse, "createMerchantAccount", "POST", isolatedHandle,
            opts
        );
    }

    /** Fetch the full Forth Pay dashboard payload: connection state, stats, recent activity, paginated mappings.
     *  page is 1-indexed; pageSize defaults to 25 server-side, capped at 100.
     *  search (optional) filters clients SERVER-side across the whole list rather than just the
     *  current page; blank/absent behaves exactly as before. GOTCHA: the portal runs the prebuilt
     *  dist_web/lib.js, so the browser cannot send search until that bundle is rebuilt. */
    public async getForthStatus(page?: number, pageSize?: number, search?: string, includeInactive?: boolean): Promise<import("../ajax/Responses/GetForthStatusResponse").ForthStatusResult> {
        const { GetForthStatusRequest } = await import("../ajax/Requests/GetForthStatusRequest");
        const { GetForthStatusResponse } = await import("../ajax/Responses/GetForthStatusResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetForthStatusResponse").ForthStatusResult, typeof GetForthStatusRequest.prototype, typeof GetForthStatusResponse.prototype>(
            GetForthStatusRequest, GetForthStatusResponse, "getForthStatus", "POST", isolatedHandle,
            page, pageSize, search, includeInactive
        );
    }

    /**
     * Full detail for ONE Forth client: the mapping, all its debts/charges, its
     * complete activity history, the card on file, and whether an intake form is
     * already open. Read-only — backs the client detail page.
     *
     * Reuses ForthMappingActionRequest (it already carries mappingId). Endpoint
     * string omits "Web" — CMMT appends it in the browser.
     */
    public async getForthClientDetail(mappingId: number): Promise<import("../ajax/Responses/ForthClientDetailResponse").ForthClientDetailResult> {
        const { ForthMappingActionRequest } = await import("../ajax/Requests/ForthMappingActionRequest");
        const { ForthClientDetailResponse } = await import("../ajax/Responses/ForthClientDetailResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ForthClientDetailResponse").ForthClientDetailResult, typeof ForthMappingActionRequest.prototype, typeof ForthClientDetailResponse.prototype>(
            ForthMappingActionRequest, ForthClientDetailResponse, "getForthClientDetail", "POST", isolatedHandle,
            mappingId
        );
    }

    /**
     * The cards saved through one card capture form, newest first, each with the customer it
     * was saved under (change ticket fluxpayments1/flux_container#124). Backs the "Customers who
     * saved a card" list on an open card form's page. Portal only: the server needs
     * PAYMENT_METHOD:READ and ACCOUNT:READ and answers 403 with a sentence otherwise.
     * `page` starts at 1; the server caps `pageSize` at 100.
     *
     * Endpoint string omits "Web" — CMMT appends it in the browser.
     */
    public async getCaptureFormCards(paymentLinkId: number, page: number = 1, pageSize: number = 25): Promise<import("../ajax/Responses/GetCaptureFormCardsResponse").CaptureFormCards> {
        const { GetCaptureFormCardsRequest } = await import("../ajax/Requests/GetCaptureFormCardsRequest");
        const { GetCaptureFormCardsResponse } = await import("../ajax/Responses/GetCaptureFormCardsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetCaptureFormCardsResponse").CaptureFormCards, typeof GetCaptureFormCardsRequest.prototype, typeof GetCaptureFormCardsResponse.prototype>(
            GetCaptureFormCardsRequest, GetCaptureFormCardsResponse, "getCaptureFormCards", "POST", isolatedHandle,
            paymentLinkId, page, pageSize
        );
    }

    /**
     * The card vault (change ticket fluxpayments1/flux_container#225): every saved card of the
     * business ({@code action: "list"}, newest first, with search and paging; since #244 also sorted
     * by expiry and narrowed to cards expiring soon or expired) or one card with
     * where it came from and what it has been used for ({@code action: "get", id}). Portal only;
     * needs "see saved cards" and "see customers". Never returns card numbers, tokens or the
     * consent IP and browser.
     *
     * Endpoint string omits "Web" — CMMT appends it in the browser.
     */
    /**
     * Card imports (change ticket fluxpayments1/flux_container#243): import forms that take a
     * PGP-encrypted card file from Stripe. `{action: "create" | "list" | "get" | "items" | "cancel"
     * | "linkKey", ...}` (see CardImportOptions). Portal only. "create" needs the business's card
     * import switch on and payment-link create permission; "linkKey" is for Flux admins.
     *
     * Endpoint string omits "Web" — CMMT appends it in the browser.
     */
    public async cardImport(opts: import("../ajax/Requests/CardImportRequest").CardImportOptions): Promise<any> {
        const { CardImportRequest } = await import("../ajax/Requests/CardImportRequest");
        const { CardImportResponse } = await import("../ajax/Responses/CardImportResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<any, typeof CardImportRequest.prototype, typeof CardImportResponse.prototype>(
            CardImportRequest, CardImportResponse, "cardImport", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * FLUX ADMINS ONLY (server-gated, `PartnerAccessGate.isAdmin`; change ticket #243): turn card
     * imports on or off for a business (`setMerchantCardImportEnabledWeb`). Act-as targeted like
     * `setMerchantWallets`. Off hides the Card imports menu, refuses new forms and uploads.
     *
     * GOTCHA: needs the dist_web/lib.js rebuild before the portal can call it. Feature-detect it.
     */
    public async setMerchantCardImportEnabled(merchantId: number, cardImportEnabled: boolean): Promise<import("../ajax/Responses/SetMerchantCardImportEnabledResponse").SetMerchantCardImportEnabledResult> {
        const { SetMerchantCardImportEnabledRequest } = await import("../ajax/Requests/SetMerchantCardImportEnabledRequest");
        const { SetMerchantCardImportEnabledResponse } = await import("../ajax/Responses/SetMerchantCardImportEnabledResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SetMerchantCardImportEnabledResponse").SetMerchantCardImportEnabledResult, typeof SetMerchantCardImportEnabledRequest.prototype, typeof SetMerchantCardImportEnabledResponse.prototype>(
            SetMerchantCardImportEnabledRequest, SetMerchantCardImportEnabledResponse, "setMerchantCardImportEnabled", "POST", isolatedHandle,
            merchantId, cardImportEnabled
        );
    }

    public async getCardVault(opts: import("../ajax/Requests/GetCardVaultRequest").CardVaultOptions = {}): Promise<import("../ajax/Responses/GetCardVaultResponse").CardVault> {
        const { GetCardVaultRequest } = await import("../ajax/Requests/GetCardVaultRequest");
        const { GetCardVaultResponse } = await import("../ajax/Responses/GetCardVaultResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetCardVaultResponse").CardVault, typeof GetCardVaultRequest.prototype, typeof GetCardVaultResponse.prototype>(
            GetCardVaultRequest, GetCardVaultResponse, "getCardVault", "POST", isolatedHandle,
            opts
        );
    }

    /**
     * How one record was created (change ticket fluxpayments1/flux_container#225): who created it,
     * through what, and the records it came from. Labels are written by the server for the
     * signed-in viewer. Portal only; needs the record's own "see" permission.
     *
     * Endpoint string omits "Web" — CMMT appends it in the browser.
     */
    public async getRecordOrigin(objectType: string, id: number): Promise<import("../ajax/Responses/GetRecordOriginResponse").RecordOrigin> {
        const { GetRecordOriginRequest } = await import("../ajax/Requests/GetRecordOriginRequest");
        const { GetRecordOriginResponse } = await import("../ajax/Responses/GetRecordOriginResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/GetRecordOriginResponse").RecordOrigin, typeof GetRecordOriginRequest.prototype, typeof GetRecordOriginResponse.prototype>(
            GetRecordOriginRequest, GetRecordOriginResponse, "getRecordOrigin", "POST", isolatedHandle,
            objectType, id
        );
    }

    /**
     * Rows the signed-in person pinned to the top of one portal list (change ticket
     * fluxpayments1/flux_container#138). `action` "list" answers that list's pinned record ids;
     * "pin" / "unpin" change one and answer the list after it. Pins belong to the person at
     * the business being viewed; the server never returns record data, only ids.
     * A full list answers `ok: false` with a `message` to show.
     *
     * Endpoint string omits "Web" — CMMT appends it in the browser.
     */
    public async tablePins(action: "list" | "pin" | "unpin", listKey: string, objectId?: number): Promise<import("../ajax/Responses/TablePinsResponse").TablePins> {
        const { TablePinsRequest } = await import("../ajax/Requests/TablePinsRequest");
        const { TablePinsResponse } = await import("../ajax/Responses/TablePinsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/TablePinsResponse").TablePins, typeof TablePinsRequest.prototype, typeof TablePinsResponse.prototype>(
            TablePinsRequest, TablePinsResponse, "tablePins", "POST", isolatedHandle,
            action, listKey, objectId
        );
    }


    /** Pause or un-pause auto-charging for a specific Forth client mapping. */
    public async pauseForthClient(mappingId: number, paused: boolean) {
        const { ForthMappingActionRequest } = await import("../ajax/Requests/ForthMappingActionRequest");
        const { ForthGenericResponse } = await import("../ajax/Responses/ForthGenericResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<{ status: number; errorMsg?: string }, typeof ForthMappingActionRequest.prototype, typeof ForthGenericResponse.prototype>(
            ForthMappingActionRequest, ForthGenericResponse, "pauseForthClient", "POST", isolatedHandle,
            mappingId, paused
        );
    }

    /**
     * Send a Forth client a fresh card-intake form — the "they want to pay with
     * a different card" case, which no automatic trigger covers.
     *
     * The link is tagged as a retry intake, so completing it switches BOTH the
     * mapping's charge target and the Account default to the new card and
     * retires the old one. Collection is not paused: the existing card keeps
     * being charged on schedule until a new one is actually captured.
     *
     * NOTE the endpoint string omits the "Web" suffix — CMMT appends it in the
     * browser (see CMMT.ts), so passing "sendForthCardIntakeWeb" here would
     * resolve to "sendForthCardIntakeWebWeb" and 404.
     */
    public async sendForthCardIntake(mappingId: number) {
        const { ForthMappingActionRequest } = await import("../ajax/Requests/ForthMappingActionRequest");
        const { SendForthCardIntakeResponse } = await import("../ajax/Responses/SendForthCardIntakeResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SendForthCardIntakeResponse").SendForthCardIntakeResult, typeof ForthMappingActionRequest.prototype, typeof SendForthCardIntakeResponse.prototype>(
            ForthMappingActionRequest, SendForthCardIntakeResponse, "sendForthCardIntake", "POST", isolatedHandle,
            mappingId
        );
    }

    /**
     * "Process now" on one Forth debit (chargeId = the ForthScheduledCharge id). Portal only:
     * endpoint processForthChargeNow, the browser appends Web. A refusal is a normal answer
     * (outcome REFUSED + message), so show message rather than treating it as an error.
     */
    public async processForthChargeNow(chargeId: number) {
        const { ProcessForthChargeNowRequest } = await import("../ajax/Requests/ProcessForthChargeNowRequest");
        const { ProcessForthChargeNowResponse } = await import("../ajax/Responses/ProcessForthChargeNowResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/ProcessForthChargeNowResponse").ProcessForthChargeNowResult, typeof ProcessForthChargeNowRequest.prototype, typeof ProcessForthChargeNowResponse.prototype>(
            ProcessForthChargeNowRequest, ProcessForthChargeNowResponse, "processForthChargeNow", "POST", isolatedHandle,
            chargeId
        );
    }

    /**
     * Get the latest changelog entries (platform release notes).
     */
    /** One-call aggregate for the portal Invoices page: money-bar dollars +
     *  smart-filter chip counts. Endpoint getInvoiceMetrics (browser appends Web). */
    public async getInvoiceMetrics(): Promise<import("../ajax/Responses/GetInvoiceMetricsResponse").InvoiceMetrics> {
        const { GetInvoiceMetricsRequest } = await import("../ajax/Requests/GetInvoiceMetricsRequest");
        const { GetInvoiceMetricsResponse } = await import("../ajax/Responses/GetInvoiceMetricsResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<import("../ajax/Responses/GetInvoiceMetricsResponse").InvoiceMetrics, typeof GetInvoiceMetricsRequest.prototype, typeof GetInvoiceMetricsResponse.prototype>(
            GetInvoiceMetricsRequest,
            GetInvoiceMetricsResponse,
            "getInvoiceMetrics",
            "POST",
            isolatedHandle
        );
    }

    /** One-call aggregate for the portal Transactions page: money-bar dollars +
     *  chip counts for ONE range ("7d" | "30d" | "90d" | "ytd" | "all", default
     *  "30d"; the server resolves anything else to "30d" and echoes the resolved
     *  range + lower bound). Endpoint getTransactionMetrics (browser appends Web).
     *  The range travels as a CMMT.fetch trailing arg -> loadClientData(range),
     *  the getPartnerDashboard pattern — fetch instantiates the request with no
     *  constructor args. */
    public async getTransactionMetrics(range: string = '30d'): Promise<import("../ajax/Responses/GetTransactionMetricsResponse").TransactionMetrics> {
        const { GetTransactionMetricsRequest } = await import("../ajax/Requests/GetTransactionMetricsRequest");
        const { GetTransactionMetricsResponse } = await import("../ajax/Responses/GetTransactionMetricsResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<import("../ajax/Responses/GetTransactionMetricsResponse").TransactionMetrics, typeof GetTransactionMetricsRequest.prototype, typeof GetTransactionMetricsResponse.prototype>(
            GetTransactionMetricsRequest,
            GetTransactionMetricsResponse,
            "getTransactionMetrics",
            "POST",
            isolatedHandle,
            range
        );
    }

    // ------------------------------------------------------------------ subscriptions
    // Endpoint strings carry no "Web" - the browser transport appends it.

    private async subscriptionCall(endpoint: string, body: { [key: string]: unknown }): Promise<import("../ajax/Responses/SubscriptionDetailResponse").SubscriptionDetailResult> {
        const { SubscriptionRequest } = await import("../ajax/Requests/SubscriptionRequest");
        const { SubscriptionDetailResponse } = await import("../ajax/Responses/SubscriptionDetailResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SubscriptionDetailResponse").SubscriptionDetailResult, typeof SubscriptionRequest.prototype, typeof SubscriptionDetailResponse.prototype>(
            SubscriptionRequest,
            SubscriptionDetailResponse,
            endpoint,
            "POST",
            isolatedHandle,
            body
        );
    }

    /** The subscriptions list's volume card for a forward window: '7d' | '30d' (default) | '90d' | '12m'. */
    public async getSubscriptionMetrics(range?: '7d' | '30d' | '90d' | '12m'): Promise<import("../ajax/Responses/SubscriptionMetricsResponse").SubscriptionMetricsResult> {
        const { SubscriptionRequest } = await import("../ajax/Requests/SubscriptionRequest");
        const { SubscriptionMetricsResponse } = await import("../ajax/Responses/SubscriptionMetricsResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/SubscriptionMetricsResponse").SubscriptionMetricsResult, typeof SubscriptionRequest.prototype, typeof SubscriptionMetricsResponse.prototype>(
            SubscriptionRequest, SubscriptionMetricsResponse, "getSubscriptionMetrics", "POST", isolatedHandle, { range }
        );
    }

    /** Everything the subscription page shows: state, customer, cards, charges, retries, allowed actions. */
    public async getSubscriptionDetail(subscriptionId: number) {
        return this.subscriptionCall("getSubscriptionDetail", { subscriptionId });
    }

    /**
     * One action on a subscription: CANCEL, DEFER (months 1-12, default 1), RESCHEDULE
     * (date yyyy-MM-dd), CHANGE_CARD (paymentMethodOnFileId), SEND_CARD_FORM (emails the
     * customer a card form; the card they save becomes this subscription's card) or
     * STOP_RETRIES (stop retrying the failed payment: it is written off and the subscription
     * goes back on schedule, with the next payment on `date` when given) or CHANGE_PRICE (a
     * subscription plan's price per billing period before tax, `price`, with a required `note`
     * saying why; it applies from the next renewal and nothing is charged now; a new tax may be
     * sent with it) or CHANGE_TAX (change ticket #246: the tax per billing period, exactly one of
     * `taxRatesId` (a saved rate), `taxRate` (a percent), `taxPerPeriod` (a fixed amount) or
     * `removeTax: true`, with a required `note`; the price stays, it applies from the next renewal
     * and the note is kept as an addendum). Answers with the refreshed detail plus a plain-words `note`.
     */
    public async manageSubscription(subscriptionId: number, action: 'CANCEL' | 'DEFER' | 'RESCHEDULE' | 'CHANGE_CARD' | 'SEND_CARD_FORM' | 'STOP_RETRIES' | 'CHANGE_PRICE' | 'CHANGE_TAX',
                                    opts?: { months?: number; date?: string; paymentMethodOnFileId?: number; price?: number | string; note?: string;
                                             taxRatesId?: number; taxRate?: number | string; taxPerPeriod?: number | string; removeTax?: boolean }) {
        return this.subscriptionCall("manageSubscription", { subscriptionId, action, ...(opts || {}) });
    }

    /**
     * Subscription test tools, SANDBOX ACCOUNTS ONLY (the server refuses a live account and
     * changes nothing). RENEW_NOW makes the next payment due now; RUN_RETRY_NOW makes the waiting
     * retry of a failed payment due now; SET_OUTCOME with `outcome` ('APPROVE' or an issuer code
     * such as '52', '51', 'R0') makes every later charge of this subscription decline with that
     * code until 'APPROVE'. Nothing is charged by the call itself: the renewal and retry runs
     * charge within a few minutes. Answers with the refreshed detail, a `note` and `sandbox`.
     */
    public async subscriptionSandbox(subscriptionId: number, action: 'RENEW_NOW' | 'RUN_RETRY_NOW' | 'SET_OUTCOME',
                                     outcome?: string) {
        return this.subscriptionCall("subscriptionSandbox", { subscriptionId, action, outcome });
    }

    // ------------------------------------------------------------------ webhooks
    // Endpoint strings carry no "Web" - the browser transport appends it.

    private async webhookCall(endpoint: string, body: { [key: string]: unknown }): Promise<import("../ajax/Responses/WebhookResponse").WebhookResult> {
        const { WebhookRequest } = await import("../ajax/Requests/WebhookRequest");
        const { WebhookResponse } = await import("../ajax/Responses/WebhookResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/WebhookResponse").WebhookResult, typeof WebhookRequest.prototype, typeof WebhookResponse.prototype>(
            WebhookRequest,
            WebhookResponse,
            endpoint,
            "POST",
            isolatedHandle,
            body
        );
    }

    /** Registers an endpoint. The response's `secret` is shown ONCE. */
    public async createWebhookEndpoint(opts: { url: string; events: string[]; description?: string }) {
        return this.webhookCall("createWebhookEndpoint", { url: opts.url, events: opts.events, description: opts.description });
    }

    /** All endpoints, or one when `endpointId` is given. */
    public async getWebhookEndpoints(endpointId?: number) {
        return this.webhookCall("getWebhookEndpoints", { endpointId });
    }

    public async updateWebhookEndpoint(endpointId: number, opts: { url?: string; events?: string[]; description?: string; enabled?: boolean }) {
        return this.webhookCall("updateWebhookEndpoint", { endpointId, ...opts });
    }

    public async deleteWebhookEndpoint(endpointId: number) {
        return this.webhookCall("deleteWebhookEndpoint", { endpointId });
    }

    /** New signing secret (shown once). The old one keeps working for `keepPreviousHours` (default 24, 0 = now). */
    public async rotateWebhookSecret(endpointId: number, keepPreviousHours?: number) {
        return this.webhookCall("rotateWebhookSecret", { endpointId, keepPreviousHours });
    }

    /** Queues a webhook.test delivery (sent within seconds; 10 per minute). */
    public async testWebhookEndpoint(endpointId: number) {
        return this.webhookCall("testWebhookEndpoint", { endpointId });
    }

    public async getWebhookDeliveries(endpointId: number, opts?: { status?: string; limit?: number; before?: number }) {
        return this.webhookCall("getWebhookDeliveries", { endpointId, ...(opts || {}) });
    }

    public async resendWebhookDelivery(deliveryId: number) {
        return this.webhookCall("resendWebhookDelivery", { deliveryId });
    }

    /** Re-sends every event since `since` (ISO-8601 or epoch ms, within 30 days). */
    public async replayWebhookEndpoint(endpointId: number, since: string | number, types?: string[]) {
        return this.webhookCall("replayWebhookEndpoint", { endpointId, since: String(since), types });
    }

    /** The catch-up feed: events after `after` (an event id), or one event by `eventId`. */
    public async getWebhookEvents(opts?: { after?: string; types?: string[]; limit?: number; eventId?: string }) {
        return this.webhookCall("getWebhookEvents", { ...(opts || {}) });
    }

    public async getChangelog(): Promise<import("../ajax/Responses/GetChangelogResponse").ChangelogResult> {
        const { GetChangelogRequest } = await import("../ajax/Requests/GetChangelogRequest");
        const { GetChangelogResponse } = await import("../ajax/Responses/GetChangelogResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<import("../ajax/Responses/GetChangelogResponse").ChangelogResult, typeof GetChangelogRequest.prototype, typeof GetChangelogResponse.prototype>(
            GetChangelogRequest,
            GetChangelogResponse,
            "getChangelog",
            "POST",
            isolatedHandle
        );
    }

    // ---- Passkeys (WebAuthn) -------------------------------------------------

    private async webauthnCall(endpoint: string, data?: any): Promise<import("../ajax/Responses/WebAuthnResponse").WebAuthnResult> {
        const { WebAuthnRequest } = await import("../ajax/Requests/WebAuthnRequest");
        const { WebAuthnResponse } = await import("../ajax/Responses/WebAuthnResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/WebAuthnResponse").WebAuthnResult, typeof WebAuthnRequest.prototype, typeof WebAuthnResponse.prototype>(
            WebAuthnRequest,
            WebAuthnResponse,
            endpoint,
            "POST",
            isolatedHandle,
            data || {}
        );
    }

    /** Enroll step 1: PublicKeyCredentialCreationOptions JSON for navigator.credentials.create(). */
    public async webauthnRegisterOptions(): Promise<string> {
        const r = await this.webauthnCall("webauthnRegisterOptions");
        if (!r || !r.optionsJson) throw new Error(r?.errorMsg || "Could not start passkey registration");
        return r.optionsJson;
    }

    /** Enroll step 2: verify the attestation and persist the credential. */
    public async webauthnRegisterVerify(attestationObject: string, clientDataJSON: string, label?: string): Promise<{ credentialId?: string; label?: string; backupCodes?: string[] }> {
        const r = await this.webauthnCall("webauthnRegisterVerify", { attestationObject, clientDataJSON, label });
        if (!r || (r.status && r.status !== 200) || r.errorMsg) throw new Error(r?.errorMsg || "Could not save the passkey");
        return { credentialId: r.createdCredentialId, label: r.createdLabel, backupCodes: r.backupCodes };
    }

    /** The current user's registered passkeys (safe metadata for the manage screen). */
    public async getWebauthnCredentials(): Promise<import("../ajax/Responses/WebAuthnResponse").WebAuthnCredentialInfo[]> {
        const r = await this.webauthnCall("getWebauthnCredentials");
        return r?.credentials || [];
    }

    /** The same with what the login has to do: passkeyRequired, setUpNeeded, replacing, backupCodesLeft (#359). */
    public getPasskeyState(): Promise<import("../ajax/Responses/WebAuthnResponse").WebAuthnResult> {
        return this.webauthnCall("getWebauthnCredentials");
    }

    /** New backup codes in place of the old ones. They can be read only here, once. */
    public async createBackupCodes(): Promise<string[]> {
        const r = await this.webauthnCall("createBackupCodes");
        if (!r?.backupCodes?.length) throw new Error(r?.errorMsg || "Could not make new backup codes");
        return r.backupCodes;
    }

    /**
     * "Confirm it's you" before an action the server names in a refusal (CMMT.passkeyHandler).
     * Without an answer it resolves to the options for navigator.credentials.get(), which are
     * missing when the login has no passkey; with a passkey's answer or a backup code, to
     * confirmed: true.
     */
    public confirmWithPasskey(action: string, answer?: object): Promise<import("../ajax/Responses/WebAuthnResponse").WebAuthnResult> {
        return this.webauthnCall("confirmWithPasskey", { ...(answer || {}), action });
    }

    private async passkeyHelpCall(endpoint: string, data?: any): Promise<import("../ajax/Responses/PasskeyHelpResponse").PasskeyHelpEntry[]> {
        const { WebAuthnRequest } = await import("../ajax/Requests/WebAuthnRequest");
        const { PasskeyHelpResponse } = await import("../ajax/Responses/PasskeyHelpResponse");
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        return CMMT.fetch<import("../ajax/Responses/PasskeyHelpResponse").PasskeyHelpEntry[], typeof WebAuthnRequest.prototype, typeof PasskeyHelpResponse.prototype>(
            WebAuthnRequest, PasskeyHelpResponse, endpoint, "POST", isolatedHandle, data || {}
        );
    }

    /** Flux administrators only: the "I lost my passkey" forms that wait, then the passkeys replaced lately. */
    public getPasskeyHelpRequests(): Promise<import("../ajax/Responses/PasskeyHelpResponse").PasskeyHelpEntry[]> {
        return this.passkeyHelpCall("getPasskeyHelpRequests");
    }

    /** Flux administrators only: take a form off the list. Resolves to the new list. */
    public dismissPasskeyHelpRequest(requestId: number): Promise<import("../ajax/Responses/PasskeyHelpResponse").PasskeyHelpEntry[]> {
        return this.passkeyHelpCall("decidePasskeyHelpRequest", { requestId });
    }

    /** Remove one of the current user's passkeys. */
    public async deleteWebauthnCredential(credentialDbId: number): Promise<void> {
        const r = await this.webauthnCall("deleteWebauthnCredential", { credentialDbId });
        if (r && ((r.status && r.status !== 200) || r.errorMsg)) throw new Error(r.errorMsg || "Could not remove the passkey");
    }

    /** Sign-in step 1 (pre-2FA): PublicKeyCredentialRequestOptions JSON for navigator.credentials.get(). */
    public async webauthnAssertionOptions(): Promise<string> {
        const r = await this.webauthnCall("webauthnAssertionOptions");
        if (!r || !r.optionsJson) throw new Error(r?.errorMsg || "No passkeys are registered for this account");
        return r.optionsJson;
    }

    /** Sign-in step 2 (pre-2FA): verify the assertion; returns the 2FA secret used to complete sign-in. */
    public async webauthnAssertionVerify(credentialId: string, authenticatorData: string, clientDataJSON: string, signature: string, userHandle: string | null): Promise<string> {
        const r = await this.webauthnCall("webauthnAssertionVerify", { credentialId, authenticatorData, clientDataJSON, signature, userHandle });
        if (!r || !r.twoFactorSecret) throw new Error(r?.errorMsg || "Passkey verification failed");
        return r.twoFactorSecret;
    }

    /**
     * Send invoice email for an unpaid payment link
     * @param paymentLinkId The ID of the payment link
     * @param recipientType "MERCHANT" or "CUSTOMER" - who should receive the email
     */
    public async sendInvoiceEmail(paymentLinkId: number, recipientType: "MERCHANT" | "CUSTOMER"): Promise<{ message: string }> {
        const { SendInvoiceEmailRequest } = await import("../ajax/Requests/SendInvoiceEmailRequest");
        const { SendInvoiceEmailResponse } = await import("../ajax/Responses/SendInvoiceEmailResponse");
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ message: string }, typeof SendInvoiceEmailRequest.prototype, typeof SendInvoiceEmailResponse.prototype>(
            SendInvoiceEmailRequest,
            SendInvoiceEmailResponse,
            "sendInvoiceEmail",
            "POST",
            isolatedHandle,
            paymentLinkId,
            recipientType
        );
    }

    /**
     * Download invoice or receipt PDF for a completed payment (customer-facing)
     * @param paymentLinkId The UUID of the payment link
     * @param documentType "INVOICE" or "RECEIPT" - type of document to download
     * @returns Object containing downloadUrl (preferred) or pdfBase64 (fallback), filename, and message
     */
    public async downloadInvoice(paymentLinkId: string, documentType: "INVOICE" | "RECEIPT" = "INVOICE"): Promise<{ downloadUrl?: string; pdfBase64?: string; filename: string; message: string; compressed?: boolean }> {
        const { DownloadInvoiceRequest } = await import("../ajax/Requests/DownloadInvoiceRequest");
        const { DownloadInvoiceResponse } = await import("../ajax/Responses/DownloadInvoiceResponse");
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ downloadUrl?: string; pdfBase64?: string; filename: string; message: string; compressed?: boolean }, typeof DownloadInvoiceRequest.prototype, typeof DownloadInvoiceResponse.prototype>(
            DownloadInvoiceRequest,
            DownloadInvoiceResponse,
            "downloadInvoiceSensitiveData",
            "POST",
            isolatedHandle,
            paymentLinkId,
            documentType
        );
    }

    /**
     * Download a document for a payment link or transaction from the merchant portal.
     *
     * @param documentType One of:
     *   "INVOICE" | "RECEIPT" | "REFUND" — the customer-facing documents.
     *   "EVIDENCE" — the sealed chargeback evidence record PDF (requires transactionId).
     *   "EVIDENCE_JSON" — its machine-readable sidecar, the canonical record.
     *   "ADDENDUM:<id>" — one later event appended to that record (requires transactionId
     *   as well, which scopes the lookup).
     *   Evidence downloads return a 404-class message while a record is still being
     *   prepared: a sealed record is never re-rendered on demand, so there is no
     *   inline-generation fallback for them. They are also REFUSED (403) while a
     *   partner is viewing another merchant's account — the packet carries the
     *   cardholder's IP, device fingerprint, full addresses and consent text, and a
     *   partner holds it only by an explicit per-merchant grant, never by default.
     * @param paymentLinkNumericId Optional: The numeric ID of the payment link
     * @param transactionId Optional: The numeric ID of the transaction
     * @returns Object containing downloadUrl (preferred) or pdfBase64 (fallback), filename, and message
     */
    public async downloadInvoiceWeb(documentType: DownloadDocumentType = "INVOICE", paymentLinkNumericId?: number, transactionId?: number): Promise<{ downloadUrl?: string; pdfBase64?: string; filename: string; message: string; compressed?: boolean }> {
        const { DownloadInvoiceWebRequest } = await import("../ajax/Requests/DownloadInvoiceWebRequest");
        const { DownloadInvoiceResponse } = await import("../ajax/Responses/DownloadInvoiceResponse");
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ downloadUrl?: string; pdfBase64?: string; filename: string; message: string; compressed?: boolean }, typeof DownloadInvoiceWebRequest.prototype, typeof DownloadInvoiceResponse.prototype>(
            DownloadInvoiceWebRequest,
            DownloadInvoiceResponse,
            "downloadInvoice",
            "POST",
            isolatedHandle,
            documentType,
            paymentLinkNumericId,
            transactionId
        );
    }

    /**
     * Mark an invoice/payment link as paid with an external payment method
     * @param params Object containing paymentLinkId, paymentMethod, and optional referenceNumber and notes
     * @returns Object containing the created transaction and a success message
     */
    public async markInvoiceAsPaidWeb(params: {
        paymentLinkId: number;
        paymentMethod: "WIRE" | "VENMO" | "ZELLE" | "PAYPAL" | "CHECK" | "CASH" | "OTHER";
        referenceNumber?: string;
        notes?: string;
    }): Promise<{ transaction: any; message: string }> {
        const { MarkInvoiceAsPaidRequest } = await import("../ajax/Requests/MarkInvoiceAsPaidRequest");
        const { MarkInvoiceAsPaidResponse } = await import("../ajax/Responses/MarkInvoiceAsPaidResponse");
        
        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ transaction: any; message: string }, typeof MarkInvoiceAsPaidRequest.prototype, typeof MarkInvoiceAsPaidResponse.prototype>(
            MarkInvoiceAsPaidRequest,
            MarkInvoiceAsPaidResponse,
            "markInvoiceAsPaid",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * Save the merchant's own fulfillment assertions (and, on a refund row, the
     * refund reason) against one transaction — carrier, tracking number, ship
     * date, delivery date. These are the ONLY merchant-writable chargeback
     * evidence fields (docs/chargeback-evidence/DESIGN.md 6.2 / 6.8); every
     * other evidence field is server-written.
     *
     * This is a dedicated endpoint rather than a transaction update because
     * there IS no client-reachable transaction update — the rest of the evidence
     * columns must not be client-writable. Omit a field to leave it alone; pass
     * "" to clear it.
     *
     * Endpoint string carries no "Web" suffix: CMMT appends it in the browser.
     */
    public async updateTransactionFulfillment(params: {
        transactionId: number;
        fulfillmentCarrier?: string;
        fulfillmentTracking?: string;
        shippedAt?: string;
        deliveredAt?: string;
        refundReason?: string;
    }): Promise<{ transaction: any; message: string; changedFields: string[] }> {
        const { UpdateTransactionFulfillmentRequest } = await import("../ajax/Requests/UpdateTransactionFulfillmentRequest");
        const { UpdateTransactionFulfillmentResponse } = await import("../ajax/Responses/UpdateTransactionFulfillmentResponse");

        // Clone security handle for request isolation
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ transaction: any; message: string; changedFields: string[] }, typeof UpdateTransactionFulfillmentRequest.prototype, typeof UpdateTransactionFulfillmentResponse.prototype>(
            UpdateTransactionFulfillmentRequest,
            UpdateTransactionFulfillmentResponse,
            "updateTransactionFulfillment",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * Write the merchant's rebuttal on a dispute, and optionally mark the case
     * responded (docs/chargeback-evidence/DESIGN.md 2.4, 7.3).
     *
     * The rebuttal is MANDATORY network content for Visa 13.3 — an argument
     * answering the cardholder's specific claim, alongside the
     * matching-description evidence. Before this endpoint the platform had no
     * free-text dispute response field at all.
     *
     * Omit `rebuttalText` to leave it alone, send "" to clear it. `markResponded`
     * sets RESPONDED and stamps the time; it can never set an OUTCOME — WON /
     * LOST / EXPIRED come only from the processor's own chargeback report.
     *
     * Endpoint string carries no "Web" suffix: CMMT appends it in the browser.
     */
    public async respondToDispute(params: {
        disputeId: number;
        rebuttalText?: string;
        markResponded?: boolean;
    }): Promise<{ dispute: any; message: string; changedFields: string[] }> {
        const { RespondToDisputeRequest } = await import("../ajax/Requests/RespondToDisputeRequest");
        const { RespondToDisputeResponse } = await import("../ajax/Responses/RespondToDisputeResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ dispute: any; message: string; changedFields: string[] }, typeof RespondToDisputeRequest.prototype, typeof RespondToDisputeResponse.prototype>(
            RespondToDisputeRequest,
            RespondToDisputeResponse,
            "respondToDispute",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * STEP 1 of an evidence upload: ask for a short-lived presigned PUT URL
     * (DESIGN 7.4.1).
     *
     * Two steps because these files are forwarded to an acquirer, which makes them
     * the one part of the evidence packet that leaves the platform as arbitrary
     * merchant-supplied bytes. The platform's usual one-step upload validates the
     * file EXTENSION and never looks at the bytes.
     *
     * `sizeBytes` is your claim and is not trusted — it only lets an oversized
     * file be refused before it is uploaded. The real size and the real type are
     * enforced in {@link confirmEvidenceAttachment}.
     */
    public async uploadEvidenceAttachment(params: {
        transactionId: number;
        fileName: string;
        label?: string;
        sizeBytes?: number;
        disputeId?: number;
    }): Promise<{ uploadUrl?: string; uploadKey?: string; attachment?: any; message: string }> {
        return this.evidenceAttachmentCall({ ...params, action: "presign" });
    }

    /**
     * STEP 2 of an evidence upload: confirm the bytes that landed.
     *
     * The server reads the object, SNIFFS its real type from the magic bytes,
     * enforces the real size, takes the SHA-256, and copies it into the evidence
     * store. A file whose contents disagree with its extension is REJECTED, not
     * corrected.
     *
     * The server cannot read a file until the virus scan has tagged it, seconds after the
     * upload, and answers `scanning: true` until then. This waits it out, up to 90 seconds.
     */
    public async confirmEvidenceAttachment(params: {
        transactionId: number;
        fileName: string;
        uploadKey: string;
        label?: string;
        disputeId?: number;
    }): Promise<{ uploadUrl?: string; uploadKey?: string; attachment?: any; message: string }> {
        const deadline = Date.now() + 90000;
        for (;;) {
            const r = await this.evidenceAttachmentCall({ ...params, action: "confirm" });
            if (!r.scanning) return r;
            if (Date.now() >= deadline) {
                throw new Error("We could not confirm this file yet. It may still be in the virus check, so try attaching it again in a minute.");
            }
            await new Promise(res => setTimeout(res, Math.max(1000, r.retryAfterMs || 2000)));
        }
    }

    private async evidenceAttachmentCall(params: any): Promise<{ uploadUrl?: string; uploadKey?: string; attachment?: any; message: string; scanning?: boolean; retryAfterMs?: number }> {
        const { EvidenceAttachmentRequest } = await import("../ajax/Requests/EvidenceAttachmentRequest");
        const { EvidenceAttachmentResponse } = await import("../ajax/Responses/EvidenceAttachmentResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ uploadUrl?: string; uploadKey?: string; attachment?: any; message: string; scanning?: boolean; retryAfterMs?: number }, typeof EvidenceAttachmentRequest.prototype, typeof EvidenceAttachmentResponse.prototype>(
            EvidenceAttachmentRequest,
            EvidenceAttachmentResponse,
            "uploadEvidenceAttachment",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * Detach one evidence file (DESIGN 7.4).
     *
     * A REMOVAL, not a deletion: the file drops out of the response bundle, while
     * the row, the stored object and the custody entry for the original upload all
     * remain. An evidence set files can silently disappear from is not a chain of
     * custody.
     */
    public async removeEvidenceAttachment(params: {
        attachmentId: number;
        reason?: string;
    }): Promise<{ attachment: any; message: string }> {
        const { RemoveEvidenceAttachmentRequest } = await import("../ajax/Requests/RemoveEvidenceAttachmentRequest");
        const { RemoveEvidenceAttachmentResponse } = await import("../ajax/Responses/RemoveEvidenceAttachmentResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ attachment: any; message: string }, typeof RemoveEvidenceAttachmentRequest.prototype, typeof RemoveEvidenceAttachmentResponse.prototype>(
            RemoveEvidenceAttachmentRequest,
            RemoveEvidenceAttachmentResponse,
            "removeEvidenceAttachment",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * Assemble and download the Dispute Response Bundle — the single PDF a human
     * forwards to their acquirer (DESIGN 3.2).
     *
     * Built on demand, so it always reflects the evidence uploaded so far. Returns
     * a short-lived signed `downloadUrl` where the evidence store can be signed,
     * and `pdfBase64` otherwise. `sha256` is the hash of exactly the bytes handed
     * over, and `manifest` names every source that went in — including anything
     * that could not be embedded and has to be supplied separately.
     *
     * It has its OWN permission (DISPUTE:READ) rather than riding
     * downloadInvoiceWeb's INVOICE:READ: the bundle carries the cardholder IP, the
     * submitted billing address and the card fragment, which is not the same
     * sensitivity class as an invoice (DESIGN 7.2.1).
     */
    public async getDisputeBundle(disputeId: number): Promise<{ downloadUrl?: string; pdfBase64?: string; filename: string; sha256?: string; sizeBytes?: number; manifest: string[]; message: string }> {
        const { GetDisputeBundleRequest } = await import("../ajax/Requests/GetDisputeBundleRequest");
        const { GetDisputeBundleResponse } = await import("../ajax/Responses/GetDisputeBundleResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ downloadUrl?: string; pdfBase64?: string; filename: string; sha256?: string; sizeBytes?: number; manifest: string[]; message: string }, typeof GetDisputeBundleRequest.prototype, typeof GetDisputeBundleResponse.prototype>(
            GetDisputeBundleRequest,
            GetDisputeBundleResponse,
            "getDisputeBundle",
            "POST",
            isolatedHandle,
            { disputeId }
        );
    }

    /**
     * Lookup a customer by email in CustomerAccountData (KeyDB).
     * Used during account creation to check if the customer already exists.
     */
    public async lookupCustomerByEmail(email: string): Promise<{ found: boolean; firstName?: string; lastName?: string; phoneNumber?: string }> {
        const { LookupCustomerByEmailRequest } = await import("../ajax/Requests/LookupCustomerByEmailRequest");
        const { LookupCustomerByEmailResponse } = await import("../ajax/Responses/LookupCustomerByEmailResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ found: boolean; firstName?: string; lastName?: string; phoneNumber?: string }, typeof LookupCustomerByEmailRequest.prototype, typeof LookupCustomerByEmailResponse.prototype>(
            LookupCustomerByEmailRequest,
            LookupCustomerByEmailResponse,
            "lookupCustomerByEmail",
            "POST",
            isolatedHandle,
            { email }
        );
    }

    /**
     * Generate invoice HTML preview for display in the merchant website
     * @param params Object containing preview data (products, customer info, fees, etc.)
     * @returns Object containing the HTML string
     */
    /**
     * Aggregate stats for one Business: attached customers, invoices billed to
     * it, and finalized transaction count/volume across its payment links.
     */
    public async getBusinessStats(businessId: number): Promise<{
        customerCount: number;
        invoiceCount: number;
        transactionCount: number;
        transactionVolume: number;
    }> {
        const { BusinessStatsRequest } = await import("../ajax/Requests/BusinessStatsRequest");
        const { BusinessStatsResponse } = await import("../ajax/Responses/BusinessStatsResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ customerCount: number; invoiceCount: number; transactionCount: number; transactionVolume: number },
            typeof BusinessStatsRequest.prototype, typeof BusinessStatsResponse.prototype>(
            BusinessStatsRequest,
            BusinessStatsResponse,
            "getBusinessStats",
            "POST",
            isolatedHandle,
            businessId
        );
    }

    /**
     * Clarify-wizard prune-as-you-go: given the merchant's answers so far,
     * which of the remaining wizard questions are already answered? Fail-open —
     * errors return an empty list and the wizard just keeps asking.
     */
    public async pruneClarify(params: {
        originalRequest?: string;
        answersText: string;
        questions: { index: number; text: string; options?: string[] }[];
    }): Promise<{ answered: { index: number; value: string }[] }> {
        const { PruneClarifyRequest } = await import("../ajax/Requests/PruneClarifyRequest");
        const { PruneClarifyResponse } = await import("../ajax/Responses/PruneClarifyResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ answered: { index: number; value: string }[] },
            typeof PruneClarifyRequest.prototype, typeof PruneClarifyResponse.prototype>(
            PruneClarifyRequest,
            PruneClarifyResponse,
            "pruneClarify",
            "POST",
            isolatedHandle,
            params
        );
    }

    public async getInvoicePreviewHtml(params: {
        /** The saved link this is a preview of: its card price is that link's own (change ticket #371). Leave it out for one that is about to be made. */
        paymentLinkId?: number;
        paymentLinkName?: string;
        customerName?: string;
        customerEmail?: string;
        customerPhone?: string;
        dueDate?: string;
        memo?: string;
        products?: Array<{ id?: number; name?: string; description?: string; price?: number; orderQuantity?: number; memo?: string; discountId?: number; taxRatesId?: number; fixedTaxAmount?: number; taxRate?: number }>;
        taxRate?: number;
        /** A fixed tax amount for the whole invoice instead of a rate. */
        fixedTaxAmount?: number;
        serviceFeeRate?: number;
        /** Platform fee rate, PERCENT — previewed exactly like serviceFeeRate. */
        platformFeeRate?: number;
        shippingFee?: number;
        discountId?: number;
        businessId?: number;
        // Inline (not-yet-persisted) global discount — AI proposal previews
        // where a sibling action creates the discount at approval time.
        inlineDiscountType?: string;
        inlineDiscountAmount?: number;
        inlineDiscountName?: string;
        // Business the invoice bills to — server renders it in the BILL TO block.
        businessName?: string;
    }): Promise<{ html: string }> {
        const { InvoicePreviewRequest } = await import("../ajax/Requests/InvoicePreviewRequest");
        const { InvoicePreviewResponse } = await import("../ajax/Responses/InvoicePreviewResponse");
        
        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;
        
        return CMMT.fetch<{ html: string }, typeof InvoicePreviewRequest.prototype, typeof InvoicePreviewResponse.prototype>(
            InvoicePreviewRequest,
            InvoicePreviewResponse,
            "invoicePreview",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * Approve (execute) or reject (dismiss) an AI chat action proposal.
     * messageId = the proposal Message id delivered on the chat stream.
     * Endpoint string has no "Web" suffix — CMMT appends it in the browser
     * (backend service is approveChatActionsWeb).
     */
    public async approveChatActions(messageId: number, approved: boolean = true): Promise<{
        messageId: number; todoList: string; createdObjects: string; completionMessage: string;
    }> {
        const { ApproveChatActionsRequest } = await import("../ajax/Requests/ApproveChatActionsRequest");
        const { ApproveChatActionsResponse } = await import("../ajax/Responses/ApproveChatActionsResponse");

        const isolatedHandle = (this._securityHandle as any).clone ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<{ messageId: number; todoList: string; createdObjects: string; completionMessage: string },
                typeof ApproveChatActionsRequest.prototype, typeof ApproveChatActionsResponse.prototype>(
            ApproveChatActionsRequest,
            ApproveChatActionsResponse,
            "approveChatActions",
            "POST",
            isolatedHandle,
            { messageId, approved }
        );
    }

    /** Convenience wrapper: dismiss an AI chat action proposal without executing it. */
    public async rejectChatActions(messageId: number): Promise<{
        messageId: number; todoList: string; createdObjects: string; completionMessage: string;
    }> {
        return this.approveChatActions(messageId, false);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // EMBEDDED CARD CAPTURE — save a card on file, without charging it, from a
    // merchant's OWN site. The embedded equivalent of a Card Capture Form.
    //
    // FOUR CALLS, and only the first needs merchant credentials:
    //
    //   1. MERCHANT SERVER  flux.createCardCaptureForm({ accountEmail, ... })
    //                       -> { paymentLink }                       [API keys]
    //   2. BROWSER          FluxComms.getCardCaptureForm(paymentLink)
    //                       -> { termsText, customerEmail, ... }     [no keys]
    //   3. BROWSER          FluxHostedFields.forPaymentLink(paymentLink)
    //                       ... mount fields ... createToken()
    //                       -> { token }                             [no keys]
    //   4. BROWSER          FluxComms.capturePaymentMethod({ paymentLink,
    //                          cardToken, termsAccepted: true })     [no keys]
    //
    // Steps 2-4 are authenticated by the LINK STRING alone, which is why they are
    // STATIC: they need no authenticated Flux instance, and a merchant's API keys
    // must never reach a browser. Exactly the shape `exchangeOTPLForSession` and
    // `getMerchantPublicKeyFromOTPL` already use.
    //
    // NO SERVER-SIDE SIBLING EXISTS for steps 2-4 — only the `...Web` registrations
    // do, and CMMT appends that suffix in the browser. Calling them from Node
    // resolves to endpoints that do not exist. That is deliberate: see
    // CapturePaymentMethodRequest for why the consent record needs the browser.
    //
    // EXACTLY ONE $0 HOLD, and it is $0: minting the auth token for a card-capture
    // link tags it `skipCardAuth`, so tokenization skips its own verification and
    // the capture in step 4 runs the single authoritative establishment auth.
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * STEP 1 — the merchant's SERVER mints a card capture form.
     *
     * Reuses the existing `createPaymentLink` API-key registration; card-capture
     * validation lives in that service keyed on the `isCardCapture` flag, not on which
     * registration was used. Needs PAYMENT_LINK:CREATE on the key.
     *
     * Endpoint string carries no "Web" suffix — CMMT appends it in the browser, where
     * it correctly resolves to the portal's `createPaymentLinkWeb`.
     *
     * Set `emailNotificationDisabled: true` unless you actually want Flux to email the
     * customer a link to the HOSTED form — which is rarely what an embedded page wants.
     *
     * `customerFirstName` and `customerLastName` are REQUIRED when `accountEmail` is a
     * NEW customer (CreateAccountService rejects a blank name); ignored for an existing
     * customer or an explicit `accountId`. See CreateCardCaptureFormParams.
     */
    public async createCardCaptureForm(
        params: import("../ajax/Requests/CreateCardCaptureFormRequest").CreateCardCaptureFormParams
    ): Promise<import("../ajax/Responses/CreateCardCaptureFormResponse").CreateCardCaptureFormResult> {
        const { CreateCardCaptureFormRequest } = await import("../ajax/Requests/CreateCardCaptureFormRequest");
        const { CreateCardCaptureFormResponse } = await import("../ajax/Responses/CreateCardCaptureFormResponse");

        const isolatedHandle = (this._securityHandle as any).clone
            ? (this._securityHandle as any).clone() : this._securityHandle;

        return CMMT.fetch<import("../ajax/Responses/CreateCardCaptureFormResponse").CreateCardCaptureFormResult,
                typeof CreateCardCaptureFormRequest.prototype, typeof CreateCardCaptureFormResponse.prototype>(
            CreateCardCaptureFormRequest,
            CreateCardCaptureFormResponse,
            "createPaymentLink",
            "POST",
            isolatedHandle,
            params
        );
    }

    /**
     * An OPEN card form (change ticket #79): one link that many people fill in, with no
     * customer on it — `createCardCaptureForm` with `openForm: true`. Each person types
     * their own name, email, phone and card; the card is saved under the business's
     * customer with that email. Locks after more than 100 declined cards until someone
     * unlocks it in the Flux portal. A separate method so a page can tell whether the
     * SDK bundle it runs knows open forms (`typeof f.createOpenCardForm === 'function'`).
     */
    public async createOpenCardForm(
        params: Pick<import("../ajax/Requests/CreateCardCaptureFormRequest").CreateCardCaptureFormParams,
            'name' | 'termsTextOverride' | 'redirectUrl' | 'ccEmails'> = {}
    ): Promise<import("../ajax/Responses/CreateCardCaptureFormResponse").CreateCardCaptureFormResult> {
        return this.createCardCaptureForm({
            name: params.name,
            termsTextOverride: params.termsTextOverride,
            redirectUrl: params.redirectUrl,
            ccEmails: params.ccEmails,
            emailNotificationDisabled: true,
            openForm: true
        });
    }

    /**
     * STEP 2 — BROWSER ONLY. What the embedded form must display, above all the
     * `termsText` to render beside the acceptance checkbox.
     *
     * That text is produced by the same server-side builder that snapshots the
     * authorization onto the saved card in step 4, so displayed and recorded cannot
     * drift. Render it; do not compose your own.
     */
    public static async getCardCaptureForm(
        paymentLink: string
    ): Promise<import("../ajax/Responses/GetCardCaptureFormResponse").GetCardCaptureFormResult> {
        const { GetCardCaptureFormRequest } = await import("../ajax/Requests/GetCardCaptureFormRequest");
        const { GetCardCaptureFormResponse } = await import("../ajax/Responses/GetCardCaptureFormResponse");

        return CMMT.fetch<import("../ajax/Responses/GetCardCaptureFormResponse").GetCardCaptureFormResult,
                typeof GetCardCaptureFormRequest.prototype, typeof GetCardCaptureFormResponse.prototype>(
            GetCardCaptureFormRequest,
            GetCardCaptureFormResponse,
            "getCardCaptureForm",
            "POST",
            new GenAuthDataSecurityHandle(),
            paymentLink
        );
    }

    /**
     * STEP 4 — BROWSER ONLY. Save the card on file against the recorded consent.
     *
     * `termsAccepted` must be a checkbox the customer actually ticked next to the
     * `termsText` from step 2. The server refuses anything else — a saved card with no
     * recorded consent is the one outcome a card capture form exists to prevent.
     *
     * Check `authRejected` on the result: with `autoReauthEnabled` on the form, a
     * declined $0 verification still SAVES the card and returns 200, and the customer
     * should see a success screen carrying `authRejectionReason`.
     */
    public static async capturePaymentMethod(
        params: import("../ajax/Requests/CapturePaymentMethodRequest").CapturePaymentMethodParams
    ): Promise<import("../ajax/Responses/CapturePaymentMethodResponse").CapturePaymentMethodResult> {
        const { CapturePaymentMethodRequest } = await import("../ajax/Requests/CapturePaymentMethodRequest");
        const { CapturePaymentMethodResponse } = await import("../ajax/Responses/CapturePaymentMethodResponse");

        return CMMT.fetch<import("../ajax/Responses/CapturePaymentMethodResponse").CapturePaymentMethodResult,
                typeof CapturePaymentMethodRequest.prototype, typeof CapturePaymentMethodResponse.prototype>(
            CapturePaymentMethodRequest,
            CapturePaymentMethodResponse,
            "capturePaymentMethod",
            "POST",
            new GenAuthDataSecurityHandle(),
            params
        );
    }
}

