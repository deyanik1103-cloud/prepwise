import api from "../../../services/api"

export async function generateInterviewReport(formData) {
    const response = await api.post("/api/interview", formData, { timeout: 120000 })
    return response.data.interviewReport || response.data
}

export async function generateTargetedResume(formData) {
    const response = await api.post("/api/interview/targeted-resume", formData, {
        responseType: "blob",
        timeout: 120000
    })
    return response.data
}
