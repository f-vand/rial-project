export default function CheckoutReturn() {
    return (
        <div className="mx-auto max-w-xl bg-white border rounded-xl p-6">
            <h1 className="text-lg font-semibold">Thanks!</h1>
            <p className="text-slate-700 mt-2">
                If you completed payment, your subscription will activate shortly after we receive the provider webhook.
                You can close this window.
            </p>
        </div>
    );
}
