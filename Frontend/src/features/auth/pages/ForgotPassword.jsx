import { useState } from "react"
import { Link } from "react-router"
import { requestPasswordReset, resetPassword } from "../services/auth.api"
import "../auth.form.scss"

export default function ForgotPassword() {
    const [email, setEmail] = useState("")
    const [code, setCode] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [codeSent, setCodeSent] = useState(false)
    const [completed, setCompleted] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")

    const handleRequestCode = async () => {
        const result = await requestPasswordReset({ email: email.trim() })
        setCodeSent(true)
        setNotice(result.message)
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError("")
        setNotice("")

        if (completed) return
        if (codeSent && password !== confirmPassword) {
            setError("The passwords do not match.")
            return
        }

        setLoading(true)
        try {
            if (!codeSent) {
                await handleRequestCode()
            } else {
                const result = await resetPassword({ email: email.trim(), code: code.trim(), password })
                setNotice(result.message)
                setCompleted(true)
            }
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to process your request. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    const handleResendCode = async () => {
        setError("")
        setNotice("")
        setLoading(true)
        try {
            await handleRequestCode()
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to resend the code. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-story">
                <Link className="auth-brand" to="/" aria-label="Prepwise home">
                    <span className="auth-brand-mark">P</span> prepwise<span>.</span>
                </Link>
                <div className="auth-story-content">
                    <span className="auth-kicker"><span /> ACCOUNT RECOVERY</span>
                    <h1>A fresh start, <em>securely.</em></h1>
                    <p>Verify your email address and choose a new password to get back to your interview preparation.</p>
                    <div className="auth-story-note">
                        <span className="auth-note-icon">✳</span>
                        <div><strong>Your account stays yours.</strong><small>Reset codes expire after five minutes.</small></div>
                    </div>
                </div>
                <span className="auth-story-footer">Make your next move with confidence.</span>
                <div className="auth-decor auth-decor-one" />
                <div className="auth-decor auth-decor-two" />
            </section>

            <section className="auth-form-side">
                <div className="auth-mobile-brand"><span className="auth-brand-mark">P</span> prepwise<span>.</span></div>
                <div className="auth-card">
                    <span className="auth-kicker">PASSWORD RESET</span>
                    <h2>{completed ? "Password updated" : "Forgot your password?"}</h2>
                    <p className="auth-subtitle">
                        {completed
                            ? "Your password has been changed. You can sign in with your new password."
                            : codeSent
                                ? `If an account exists, a 6-digit code was sent to ${email}. It expires in 5 minutes.`
                                : "Enter your account email and we'll send a reset code if it matches an account."}
                    </p>

                    {!completed && (
                        <form onSubmit={handleSubmit}>
                            {!codeSent ? (
                                <div className="auth-field">
                                    <label htmlFor="reset-email">Email address</label>
                                    <input
                                        autoComplete="email"
                                        id="reset-email"
                                        name="email"
                                        onChange={(event) => setEmail(event.target.value)}
                                        placeholder="you@example.com"
                                        required
                                        type="email"
                                        value={email}
                                    />
                                </div>
                            ) : (
                                <>
                                    <div className="auth-field">
                                        <label htmlFor="reset-code">Password reset code</label>
                                        <input
                                            autoComplete="one-time-code"
                                            id="reset-code"
                                            inputMode="numeric"
                                            maxLength={6}
                                            name="code"
                                            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                            pattern="[0-9]{6}"
                                            placeholder="000000"
                                            required
                                            type="text"
                                            value={code}
                                        />
                                    </div>
                                    <div className="auth-field">
                                        <label htmlFor="new-password">New password</label>
                                        <input
                                            autoComplete="new-password"
                                            id="new-password"
                                            maxLength={72}
                                            minLength={8}
                                            name="new-password"
                                            onChange={(event) => setPassword(event.target.value)}
                                            placeholder="At least 8 characters"
                                            required
                                            type="password"
                                            value={password}
                                        />
                                    </div>
                                    <div className="auth-field">
                                        <label htmlFor="confirm-password">Confirm new password</label>
                                        <input
                                            autoComplete="new-password"
                                            id="confirm-password"
                                            maxLength={72}
                                            minLength={8}
                                            name="confirm-password"
                                            onChange={(event) => setConfirmPassword(event.target.value)}
                                            placeholder="Enter the new password again"
                                            required
                                            type="password"
                                            value={confirmPassword}
                                        />
                                    </div>
                                </>
                            )}
                            {error && <p className="auth-error" role="alert">{error}</p>}
                            {notice && <p className="auth-form-note" role="status">{notice}</p>}
                            <button className="button auth-submit" disabled={loading} type="submit">
                                {loading
                                    ? (codeSent ? "Updating password…" : "Sending reset code…")
                                    : (codeSent ? "Reset password" : "Send reset code")}
                                <span aria-hidden="true">↗</span>
                            </button>
                        </form>
                    )}

                    {completed && notice && <p className="auth-form-note" role="status">{notice}</p>}
                    {codeSent && !completed && (
                        <div className="auth-code-actions">
                            <button className="auth-text-button" disabled={loading} onClick={handleResendCode} type="button">
                                Resend reset code
                            </button>
                        </div>
                    )}
                    <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
                    <p className="auth-privacy">Reset codes expire after 5 minutes.</p>
                </div>
            </section>
        </main>
    )
}
