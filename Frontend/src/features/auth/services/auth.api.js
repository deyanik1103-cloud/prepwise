import api from "../../../services/api"

export async function register({username, email, password}) {
    const response = await api.post("/api/auth/register", {
        username, email, password
    })

    return response.data
}

export async function verifyRegistration({email, code}) {
    const response = await api.post("/api/auth/verify-registration", { email, code })
    return response.data
}

export async function resendVerificationCode({email}) {
    const response = await api.post("/api/auth/resend-verification", { email })
    return response.data
}

export async function requestPasswordReset({email}) {
    const response = await api.post("/api/auth/forgot-password", { email })
    return response.data
}

export async function resetPassword({email, code, password}) {
    const response = await api.post("/api/auth/reset-password", { email, code, password })
    return response.data
}

export async function login({email, password}) {
    const response = await api.post("/api/auth/login",{
        email, password
    })

    return response.data
}

export async function logout(){
    const response = await api.get("/api/auth/logout")
    return response.data
}

export async function getMe(){
    const response = await api.get("/api/auth/get-me")

    return response.data
}