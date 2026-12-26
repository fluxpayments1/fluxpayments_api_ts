import { FluxComms } from "./Flux";
import { SecurityHandlerBase } from "../ajax/security/SecurityHandlerBase"
import { GenAuthRes } from "../ajax/Responses/GenAuthRes"
import { CMMT } from "../ajax/lib/CMMT"
import { GenAuthDataSecurityHandle } from "../ajax/security/GenAuthDataSecurityHandle"
import { GeneralSecurityHandle } from "../ajax/security/GeneralSecurityHandle"
import { IdentificationDocumentRequest } from "../ajax/Requests/IdentificationDocumentRequst";
import { MerchantAccessCredentialsQuery } from "../flux_types/MerchantAccessCredentialsQuery";
import { MerchantAccessCredentials } from "../flux_types/MerchantAccessCredentials";
import { GetMacRequest } from "../ajax/Requests/GetMacRequest";
import { GenericGetterResponse } from '../ajax/Responses/GenericGetterResponse'
import { GenAuthReq } from "../ajax/Requests/GenAuthReq";
import { WebAuthnRequest } from "../ajax/Requests/WebAuthnRequest";
import { WebAuthnResponse } from "../ajax/Responses/WebAuthnResponse";
import { SignInOffer, SignInOfferResponse, SignInResult, SignInResultResponse } from "../ajax/Responses/SignInResponses";
import { SendConfirmationEmailRequest } from "../../src/ajax/Requests/SendConfirmationEmailRequest";
import { CancelSubscriptionRequest, ConfirmEmailCodeRequest, RemovePaymentMethodRequest, UpdatePaymentMethodSubscriptionRequest } from "../../src/ajax/Requests";
import { CancelSubscriptionResponse, ConfirmEmailCodeResponse, RemovePaymentMethodResponse, UpdatePaymentMethodSubscriptionResponse } from "../../src/ajax/Responses";

export class FluxTokenBackend<T extends SecurityHandlerBase> extends FluxComms<T> {

    protected fb: T;



    public sendConfirmationEmail(email: string, token: string): Promise<void> {
        return CMMT.fetch<void, SendConfirmationEmailRequest, GenAuthRes>(
            SendConfirmationEmailRequest,
            GenAuthRes,
            "sendConfirmationEmail",
            "POST",
            this._securityHandle,
            email,
            token
        );
    }

    public confirmEmailCode(email: string, code: string, token: string): Promise<void> {
        return CMMT.fetch<void, ConfirmEmailCodeRequest, ConfirmEmailCodeResponse>(
            ConfirmEmailCodeRequest,
            ConfirmEmailCodeResponse,
            "confirmEmailCode",
            "POST",
            this._securityHandle,
            email,
            code, 
            token
        );
    }


    updatePaymentMethodSubscription(subscriptionId: number, paymentMethodId: number): Promise<void> {
        return CMMT.fetch<void, UpdatePaymentMethodSubscriptionRequest, UpdatePaymentMethodSubscriptionResponse>(
            UpdatePaymentMethodSubscriptionRequest,
            UpdatePaymentMethodSubscriptionResponse,
            "updatePaymentMethodSubscription",
            "POST",
            this._securityHandle,
            subscriptionId, 
            paymentMethodId
        );
    }
    
    cancelSubscription(subscriptionId: number): Promise<void> {
        return CMMT.fetch<void, CancelSubscriptionRequest, CancelSubscriptionResponse>(
            CancelSubscriptionRequest,
            CancelSubscriptionResponse,
            "cancelSubscription",
            "POST",
            this._securityHandle, subscriptionId
        );
    }


    removePaymentMethod(paymentMethodId: string): Promise<void> {
        return CMMT.fetch<void, RemovePaymentMethodRequest, RemovePaymentMethodResponse>(
            RemovePaymentMethodRequest,
            RemovePaymentMethodResponse,
            "removePaymentMethod",
            "POST",
            this._securityHandle, paymentMethodId
        );
    }   



    public getWebsitePublicKey(email): Promise<string> {
        return CMMT.fetch<string, GenAuthReq, GenAuthRes>(
            GenAuthReq,
            GenAuthRes,
            "getPublicKeyFromEmail",
            "POST",
            new GenAuthDataSecurityHandle(),
            email
        );
    }

    /**
     * The same lookup with everything a sign-in starts from: the address's public key and what a
     * passkey has to sign (change ticket fluxpayments1/flux_container#359).
     */
    public getSignInOffer(email: string): Promise<SignInOffer> {
        return CMMT.fetch<SignInOffer, GenAuthReq, SignInOfferResponse>(
            GenAuthReq,
            SignInOfferResponse,
            "getPublicKeyFromEmail",
            "POST",
            new GenAuthDataSecurityHandle(),
            email
        );
    }

    /**
     * "I lost my passkey" from the sign-in page. Resolves for every address; rejects only when
     * reCAPTCHA refused the form or it did not get through.
     */
    public askPasskeyHelp(form: { email: string; name?: string; phone?: string; message?: string; passwordToo?: boolean; captchaToken: string }): Promise<void> {
        return CMMT.fetch<any, WebAuthnRequest, WebAuthnResponse>(
            WebAuthnRequest,
            WebAuthnResponse,
            "requestPasskeyHelp",
            "POST",
            new GenAuthDataSecurityHandle(),
            form
        );
    }

    public async getMacs(query: MerchantAccessCredentialsQuery): Promise<MerchantAccessCredentials[]> {
        return CMMT.fetchGeneric<GetMacRequest, GenericGetterResponse<MerchantAccessCredentials>, MerchantAccessCredentials>(
            GetMacRequest,
            GenericGetterResponse<MerchantAccessCredentials>,
            MerchantAccessCredentials,
            "getMerchantAccessCredentials",
            "POST",
            this._securityHandle,
            query
        );
    }



    public submitIdentityDocument(pubK, password, fileNonce, document): Promise<void> {
        return CMMT.fetch<void, IdentificationDocumentRequest, GenAuthRes>(
            IdentificationDocumentRequest,
            GenAuthRes,
            "signUpDocument",
            "POST",
            new GeneralSecurityHandle(pubK),
            pubK,
            password,
            fileNonce,
            document
        );
    }

    /** What the server said when this session was last checked. */
    public signIn: SignInResult = { signedIn: false, passkeySetUpNeeded: false };

    public async authorizeWebsiteUser(): Promise<SignInResult> {
        this.signIn = await CMMT.fetch<SignInResult, GenAuthReq, SignInResultResponse>(
            GenAuthReq,
            SignInResultResponse,
            "authorizeWebsiteUser",
            "POST",
            this._securityHandle
        );
        return this.signIn;
    }

    public signUp(): Promise<void> {
        return CMMT.fetch<void, GenAuthReq, GenAuthRes>(
            GenAuthReq,
            GenAuthRes,
            "signUp",
            "POST",
            this._securityHandle
        );
    }

    public async updateAuthorizedUsersEncKeys(): Promise<void> {
        //Check whether or not the cookie can be reauthed
        await CMMT.fetch<void, GenAuthReq, GenAuthRes>(
            GenAuthReq,
            GenAuthRes,
            "updateAuthorizedUsersEncKeys",
            "POST",
            this._securityHandle
        );
    }


    public static getFluxTokebBackendInstance <T extends SecurityHandlerBase>() : FluxTokenBackend<T> {
        if (FluxTokenBackend.fb) return FluxTokenBackend.fb as FluxTokenBackend<T>;

        FluxTokenBackend.fb = new FluxTokenBackend();
        return FluxTokenBackend.fb as FluxTokenBackend<T>
    }

    get isAuthenticated(): boolean {
        return this._isAuthenticated;
    }

    set isAuthenticated(b: boolean) {
        this._isAuthenticated = b;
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

}